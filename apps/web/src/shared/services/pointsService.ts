import { db } from '../../db'
import type { AssignmentFile, AssignmentItem, PointsLedgerEntry, PointsRulesFile, RewardItem } from '../types/models'
import { nowIso } from '../utils/datetime'
import { MAX_PENALTY_POINTS, MAX_PENALTY_REASON } from '../data/penalties'
import {
  createId,
  dailyCompletionSource,
  focusRewardSource,
  isCustomTask,
  penaltyRevokeSource,
  penaltySource,
  redemptionSource,
  taskCompletionSource,
} from '../utils/ids'
import {
  computeBalance,
  hasSource,
  isPenaltyEntry,
  listPenalties,
  PENALTY_PREFIX,
  PENALTY_REVOKE_SOURCE,
  PENALTY_SOURCE,
  resolveTaskPoints,
  totalPenalized,
} from '../utils/points'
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
  const adjustment = ledger
    .filter((item) => item.type === 'adjustment' && !isPenaltyEntry(item))
    .reduce((sum, item) => sum + item.points, 0)
  const newestFirst = ledger.slice().reverse()
  return {
    balance: computeBalance(ledger),
    earned: earned + Math.max(0, adjustment),
    spent: spent + Math.max(0, -adjustment),
    penalized: totalPenalized(ledger),
    penalties: listPenalties(newestFirst),
    ledger: newestFirst,
  }
}

let penaltyLock = false

export async function applyPenalty(options: { presetId: string; reason: string; points: number }): Promise<string> {
  const reason = options.reason.trim()
  const points = options.points
  if (!reason) throw new PointsError('请填写扣分原因')
  if (reason.length > MAX_PENALTY_REASON) throw new PointsError(`扣分原因最多 ${MAX_PENALTY_REASON} 个字`)
  if (!Number.isInteger(points) || points < 1 || points > MAX_PENALTY_POINTS) {
    throw new PointsError(`扣分请填写 1 到 ${MAX_PENALTY_POINTS} 之间的整数`)
  }
  if (penaltyLock) throw new PointsError('正在记录扣分，请稍候')
  penaltyLock = true
  try {
    const id = createId('ledger')
    await db.pointsLedger.add({
      id,
      type: 'adjustment',
      source_type: PENALTY_SOURCE,
      source_id: penaltySource(options.presetId, createId('penalty')),
      points: -points,
      description: `${PENALTY_PREFIX}${reason}`,
      created_at: nowIso(),
    })
    return id
  } finally {
    penaltyLock = false
  }
}

export async function revokePenalty(ledgerId: string): Promise<void> {
  await db.transaction('rw', db.pointsLedger, async () => {
    const record = listPenalties(await db.pointsLedger.toArray()).find((item) => item.id === ledgerId)
    if (!record) throw new PointsError('找不到这条扣分记录')
    if (record.revoked) throw new PointsError('这条扣分已经撤销过了')
    await db.pointsLedger.add({
      id: createId('ledger'),
      type: 'adjustment',
      source_type: PENALTY_REVOKE_SOURCE,
      source_id: penaltyRevokeSource(ledgerId),
      points: record.points,
      description: `撤销扣分：${record.reason}`,
      created_at: nowIso(),
    })
  })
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
  // The all-done bonus only counts homework published by a parent.
  const items = options.assignment.items.filter((item) => !isCustomTask(item.id))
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

export const CUSTOM_REWARD_ID = 'reward-custom'
export const MAX_CUSTOM_REWARD_NAME = 30
export const MAX_CUSTOM_REWARD_POINTS = 9999

export async function redeemCustomReward(options: { name: string; points: number }): Promise<string> {
  const name = options.name.trim()
  const { points } = options
  if (!name) throw new PointsError('请填写想兑换的内容')
  if (name.length > MAX_CUSTOM_REWARD_NAME) throw new PointsError(`兑换内容最多 ${MAX_CUSTOM_REWARD_NAME} 个字`)
  if (!Number.isInteger(points) || points < 1 || points > MAX_CUSTOM_REWARD_POINTS) {
    throw new PointsError(`积分请填写 1 到 ${MAX_CUSTOM_REWARD_POINTS} 之间的整数`)
  }
  return redeemReward({
    id: CUSTOM_REWARD_ID,
    name,
    description: '',
    category: 'custom',
    points,
    enabled: true,
    sort_order: 0,
  })
}
