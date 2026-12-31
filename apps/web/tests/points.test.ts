import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../src/db'
import { awardDailyCompletion, awardFocusReward, awardTaskCompletion, getPointsSummary, redeemCustomReward, redeemReward } from '../src/shared/services/pointsService'
import { completeTask, startLearning, syncAssignmentProgress } from '../src/shared/services/learningService'
import type { AssignmentFile, PointsRulesFile, RewardItem } from '../src/shared/types/models'

const rules: PointsRulesFile = {
  schema_version: 1,
  updated_at: '2026-12-29T08:00:00+08:00',
  normal_task_points: 10,
  priority_task_points: 20,
  daily_all_complete_points: 20,
  focus_reward_points: 5,
  focus_minutes: 25,
}

const assignment: AssignmentFile = {
  schema_version: 1,
  date: '2026-12-29',
  updated_at: '2026-12-29T08:00:00+08:00',
  items: [
    {
      id: 'task-1',
      title: '普通任务',
      subject: 'math',
      description: '',
      estimated_minutes: 20,
      priority: 'normal',
      sort_order: 1,
      enabled: true,
    },
    {
      id: 'task-2',
      title: '重点任务',
      subject: 'english',
      description: '',
      estimated_minutes: 20,
      points: 20,
      priority: 'high',
      sort_order: 2,
      enabled: true,
    },
  ],
}

beforeEach(async () => {
  await db.delete()
  await db.open()
  await syncAssignmentProgress(assignment)
})

describe('points ledger', () => {
  it('awards normal and priority task points once', async () => {
    const first = await awardTaskCompletion({ date: assignment.date, task: assignment.items[0], rules })
    const repeat = await awardTaskCompletion({ date: assignment.date, task: assignment.items[0], rules })
    const high = await awardTaskCompletion({ date: assignment.date, task: assignment.items[1], rules })
    expect(first).toEqual({ awarded: true, points: 10 })
    expect(repeat.awarded).toBe(false)
    expect(high.points).toBe(20)
    expect((await getPointsSummary()).balance).toBe(30)
  })

  it('does not award completion twice when finishing a task again', async () => {
    await completeTask({ date: assignment.date, task: assignment.items[0], assignment, rules })
    const again = await completeTask({ date: assignment.date, task: assignment.items[0], assignment, rules })
    expect(again.alreadyCompleted).toBe(true)
    expect((await getPointsSummary()).balance).toBe(10)
  })

  it('awards daily completion only once', async () => {
    await completeTask({ date: assignment.date, task: assignment.items[0], assignment, rules })
    const last = await completeTask({ date: assignment.date, task: assignment.items[1], assignment, rules })
    const again = await awardDailyCompletion({ date: assignment.date, assignment, rules })
    expect(last.dailyPoints).toBe(20)
    expect(again.awarded).toBe(false)
    expect((await getPointsSummary()).balance).toBe(50)
  })

  it('awards focus reward by unique session id', async () => {
    const first = await awardFocusReward({ sessionId: 'session-1', elapsedSeconds: 25 * 60, rules })
    const second = await awardFocusReward({ sessionId: 'session-1', elapsedSeconds: 40 * 60, rules })
    expect(first.awarded).toBe(true)
    expect(second.awarded).toBe(false)
  })

  it('rejects redemption when balance is insufficient and never goes negative', async () => {
    const reward: RewardItem = {
      id: 'r1',
      name: '电影',
      description: '',
      category: 'family',
      points: 80,
      enabled: true,
      sort_order: 1,
    }
    await expect(redeemReward(reward)).rejects.toThrow(/积分不足/)
    expect((await getPointsSummary()).balance).toBe(0)
  })

  it('spends points through ledger after a successful redemption', async () => {
    await completeTask({ date: assignment.date, task: assignment.items[0], assignment, rules })
    await completeTask({ date: assignment.date, task: assignment.items[1], assignment, rules })
    const reward: RewardItem = {
      id: 'r1',
      name: '电影',
      description: '',
      category: 'family',
      points: 20,
      enabled: true,
      sort_order: 1,
    }
    await redeemReward(reward)
    const summary = await getPointsSummary()
    expect(summary.balance).toBe(30)
    expect(summary.spent).toBe(20)
    expect(summary.ledger.some((item) => item.type === 'spend')).toBe(true)
  })

  it('redeems a custom reward and validates its input', async () => {
    await completeTask({ date: assignment.date, task: assignment.items[1], assignment, rules })
    await expect(redeemCustomReward({ name: '  ', points: 5 })).rejects.toThrow(/兑换的内容/)
    for (const points of [0, -5, 1.5, Number.NaN]) {
      await expect(redeemCustomReward({ name: '冰淇淋', points })).rejects.toThrow(/整数/)
    }
    await expect(redeemCustomReward({ name: '冰淇淋', points: 21 })).rejects.toThrow(/积分不足/)
    await redeemCustomReward({ name: ' 冰淇淋 ', points: 15 })
    const summary = await getPointsSummary()
    expect(summary).toMatchObject({ balance: 5, spent: 15 })
    expect(await db.rewardsRedemptions.toArray()).toMatchObject([
      { reward_id: 'reward-custom', reward_name: '冰淇淋', points_spent: 15 },
    ])
  })
})

describe('learning sessions', () => {
  it('starts and keeps a recoverable session', async () => {
    const session = await startLearning({ date: assignment.date, task: assignment.items[0], focusMode: false })
    expect(session.status).toBe('running')
    const progress = await db.taskProgress.get(`${assignment.date}::task-1`)
    expect(progress?.status).toBe('in_progress')
  })
})
