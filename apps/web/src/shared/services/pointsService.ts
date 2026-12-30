import { db } from '../../db'
import type { AssignmentFile, AssignmentItem, PointsLedgerEntry, PointsRulesFile, RewardItem } from '../types/models'
import { nowIso } from '../utils/datetime'
import { createId, dailyCompletionSource, focusRewardSource, redemptionSource, taskCompletionSource } from '../utils/ids'
import { computeBalance, hasSource, resolveTaskPoints } from '../utils/points'
import { createPlaySession, getOpenPlaySession, isCasualGameReward, PlaySessionError } from './playSessionService'

export class PointsError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'PointsError'
  }
}

async function readLedger(): Promise<PointsLedgerEntry[]> {
  return db.pointsLedger.orderBy('created_at').toArray()
}

export async function getPointsSummary() {
  const ledger = await readLedger()
  const earned = ledger.filter((item) => item.type === 'earn').reduce((sum, item) => sum + Math.abs(item.points), 0)
  const spent = ledger.filter((item) => item.type === 'spend').reduce((sum, item) => sum + Math.abs(item.points), 0)
  const adjustment = ledger.filter((item) => item.type === 'adjustment').reduce((sum, item) => sum + item.points, 0)
  return {
    balance: computeBalance(ledger),
    earned: earned + Math.max(0, adjustment),
    spent: spent + Math.max(0, -adjustment),
    ledger: ledger.slice().reverse(),
  }
}

export async function awardTaskCompletion(options: {
  date: string
  task: AssignmentItem
  rules: PointsRulesFile
}): Promise<{ awarded: boolean; points: number }> {
  const sourceId = taskCompletionSource(options.date, options.task.id)
  const points = resolveTaskPoints(options.task, options.rules)
  return db.transaction('rw', db.pointsLedger, db.taskProgress, async () => {
    const ledger = await db.pointsLedger.toArray()
    if (hasSource(ledger, sourceId)) {
      return { awarded: false, points: 0 }
    }
    await db.pointsLedger.add({
      id: createId('ledger'),
      type: 'earn',
      source_type: 'task-completion',
      source_id: sourceId,
      points,
      description: `完成任务：${options.task.title}`,
      created_at: nowIso(),
    })
    return { awarded: true, points }
  })
}

export async function awardDailyCompletion(options: {
  date: string
  assignment: AssignmentFile
  rules: PointsRulesFile
}): Promise<{ awarded: boolean; points: number }> {
  const items = options.assignment.items
  if (items.length === 0) return { awarded: false, points: 0 }
  const progresses = await db.taskProgress.where('assignment_date').equals(options.date).toArray()
  const completedIds = new Set(progresses.filter((item) => item.status === 'completed').map((item) => item.task_id))
  const allDone = items.every((item) => completedIds.has(item.id))
  if (!allDone) return { awarded: false, points: 0 }

  const sourceId = dailyCompletionSource(options.date)
  return db.transaction('rw', db.pointsLedger, async () => {
    const ledger = await db.pointsLedger.toArray()
    if (hasSource(ledger, sourceId)) return { awarded: false, points: 0 }
    const points = options.rules.daily_all_complete_points
    await db.pointsLedger.add({
      id: createId('ledger'),
      type: 'earn',
      source_type: 'daily-completion',
      source_id: sourceId,
      points,
      description: `${options.date} 全部任务完成奖励`,
      created_at: nowIso(),
    })
    return { awarded: true, points }
  })
}

export async function awardFocusReward(options: {
  sessionId: string
  elapsedSeconds: number
  rules: PointsRulesFile
}): Promise<{ awarded: boolean; points: number }> {
  if (options.elapsedSeconds < options.rules.focus_minutes * 60) {
    return { awarded: false, points: 0 }
  }
  const sourceId = focusRewardSource(options.sessionId)
  return db.transaction('rw', db.pointsLedger, async () => {
    const ledger = await db.pointsLedger.toArray()
    if (hasSource(ledger, sourceId)) return { awarded: false, points: 0 }
    await db.pointsLedger.add({
      id: createId('ledger'),
      type: 'earn',
      source_type: 'focus-reward',
      source_id: sourceId,
      points: options.rules.focus_reward_points,
      description: `连续专注 ${options.rules.focus_minutes} 分钟`,
      created_at: nowIso(),
    })
    return { awarded: true, points: options.rules.focus_reward_points }
  })
}

let redeemLock = false

export async function redeemReward(reward: RewardItem): Promise<string> {
  if (redeemLock) throw new PointsError('正在处理兑换，请稍候')
  redeemLock = true
  try {
    if (isCasualGameReward(reward.id) && (await getOpenPlaySession())) {
      throw new PointsError('还有一次休闲游戏没结束，先玩完再兑换')
    }
    let redemptionId = ''
    await db.transaction('rw', db.pointsLedger, db.rewardsRedemptions, db.playSessions, async () => {
      const ledger = await db.pointsLedger.toArray()
      const balance = computeBalance(ledger)
      if (balance < reward.points) {
        throw new PointsError('积分不足，暂时不能兑换这个奖励')
      }
      redemptionId = createId('redeem')
      const sourceId = redemptionSource(redemptionId)
      if (hasSource(ledger, sourceId)) {
        throw new PointsError('请勿重复提交兑换')
      }
      const nextBalance = balance - reward.points
      if (nextBalance < 0) {
        throw new PointsError('积分不足，余额不能为负数')
      }
      await db.pointsLedger.add({
        id: createId('ledger'),
        type: 'spend',
        source_type: 'reward-redemption',
        source_id: sourceId,
        points: reward.points,
        description: `兑换奖励：${reward.name}`,
        created_at: nowIso(),
      })
      await db.rewardsRedemptions.add({
        id: redemptionId,
        reward_id: reward.id,
        reward_name: reward.name,
        points_spent: reward.points,
        redeemed_at: nowIso(),
        status: 'completed',
      })
      if (isCasualGameReward(reward.id)) {
        try {
          await createPlaySession(redemptionId)
        } catch (error) {
          if (error instanceof PlaySessionError) throw new PointsError(error.message)
          throw error
        }
      }
    })
    return redemptionId
  } finally {
    redeemLock = false
  }
}
