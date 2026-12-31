import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../src/db'
import { CASUAL_GAME_REWARD_ID, CASUAL_PLAY_SECONDS, casualGames, casualGameUrl, isExternalGame } from '../src/child/data/casualGames'
import { awardTaskCompletion, getPointsSummary, redeemReward } from '../src/shared/services/pointsService'
import {
  endPlaySession,
  getOpenPlaySession,
  remainingPlaySeconds,
  startPlaySession,
} from '../src/shared/services/playSessionService'
import { exportBackup, importBackup } from '../src/shared/services/backupService'
import { syncAssignmentProgress } from '../src/shared/services/learningService'
import type { AssignmentFile, PointsRulesFile, RewardItem } from '../src/shared/types/models'

const rules: PointsRulesFile = {
  schema_version: 1,
  updated_at: '',
  normal_task_points: 10,
  priority_task_points: 20,
  daily_all_complete_points: 20,
  focus_reward_points: 5,
  focus_minutes: 25,
}

const assignment: AssignmentFile = {
  schema_version: 1,
  date: '2026-12-30',
  updated_at: '',
  items: [
    {
      id: 'task-play',
      title: '兑换准备',
      subject: 'math',
      description: '',
      estimated_minutes: 10,
      points: 10,
      priority: 'normal',
      sort_order: 1,
      enabled: true,
    },
  ],
}

const casualReward: RewardItem = {
  id: CASUAL_GAME_REWARD_ID,
  name: '5 分钟休闲游戏',
  description: '',
  category: 'play',
  points: 10,
  enabled: true,
  sort_order: 3,
}

beforeEach(async () => {
  await db.delete()
  await db.open()
  await syncAssignmentProgress(assignment)
})

describe('casual games', () => {
  it('includes pohe and detective memory cards', () => {
    expect(casualGames.map((item) => item.name)).toEqual(['破核', '小侦探记忆卡', 'Plop 解压小玩具'])
    expect(casualGames.map((item) => casualGameUrl(item, '/'))).toEqual([
      '/games/pohe/index.html',
      '/games/detective/index.html',
      'https://plop.toys/',
    ])
    expect(casualGames.filter(isExternalGame).map((item) => item.id)).toEqual(['plop'])
  })
})

describe('play sessions', () => {
  it('creates a 5-minute pass after redeeming the casual game reward', async () => {
    await awardTaskCompletion({ date: assignment.date, task: assignment.items[0], rules })
    await redeemReward(casualReward)
    const session = await getOpenPlaySession()
    expect(session?.status).toBe('ready')
    expect(session?.duration_seconds).toBe(CASUAL_PLAY_SECONDS)
    expect((await getPointsSummary()).balance).toBe(0)
  })

  it('starts the timer when a game is opened and blocks play after time is up', async () => {
    await awardTaskCompletion({ date: assignment.date, task: assignment.items[0], rules })
    await redeemReward(casualReward)
    const startedAt = Date.parse('2026-12-30T06:00:00.000Z')
    const started = await startPlaySession('pohe', startedAt)
    expect(started.status).toBe('playing')
    expect(remainingPlaySeconds(started, startedAt + 90_000)).toBe(210)
    expect(await getOpenPlaySession(startedAt + 5 * 60_000)).toBeNull()
    await expect(startPlaySession('detective', startedAt + 5 * 60_000)).rejects.toThrow(/兑换/)
  })

  it('does not allow another casual redeem while a pass is still open', async () => {
    await awardTaskCompletion({ date: assignment.date, task: assignment.items[0], rules })
    await db.pointsLedger.add({
      id: 'ledger-extra',
      type: 'earn',
      source_type: 'adjustment',
      source_id: 'adjust-extra',
      points: 10,
      description: '补积分',
      created_at: '2026-12-30T06:00:00.000Z',
    })
    await redeemReward(casualReward)
    await expect(redeemReward(casualReward)).rejects.toThrow(/没结束/)
  })

  it('requires a new redemption after the previous pass ends', async () => {
    await awardTaskCompletion({ date: assignment.date, task: assignment.items[0], rules })
    await redeemReward(casualReward)
    await startPlaySession('detective')
    await endPlaySession()
    await expect(startPlaySession('pohe')).rejects.toThrow(/兑换/)
  })

  it('keeps play sessions in backup and accepts old backups without them', async () => {
    await awardTaskCompletion({ date: assignment.date, task: assignment.items[0], rules })
    await redeemReward(casualReward)
    const backup = await exportBackup()
    expect(backup.playSessions).toHaveLength(1)
    await db.playSessions.clear()
    await importBackup(backup, 'replace')
    expect(await db.playSessions.count()).toBe(1)

    const legacy = { ...backup, playSessions: undefined }
    await importBackup(legacy, 'replace')
    expect(await db.playSessions.count()).toBe(0)
  })
})
