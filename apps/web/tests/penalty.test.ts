import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../src/db'
import { MAX_PENALTY_POINTS, MAX_PENALTY_REASON, penaltyGroups } from '../src/shared/data/penalties'
import { exportBackup, importBackup } from '../src/shared/services/backupService'
import { applyPenalty, getPointsSummary, redeemReward, revokePenalty } from '../src/shared/services/pointsService'
import { getLocalTodaySummary } from '../src/shared/services/todaySummaryService'
import { cacheAssignment } from '../src/shared/services/learningService'
import { todayDate } from '../src/shared/utils/datetime'

async function earn(points: number) {
  await db.pointsLedger.add({
    id: 'earn-1',
    type: 'earn',
    source_type: 'task-completion',
    source_id: 'task-completion:x',
    points,
    description: '完成任务',
    created_at: '2026-01-01T00:00:00.000Z',
  })
}

beforeEach(async () => {
  await db.delete()
  await db.open()
})

describe('penalties', () => {
  it('ships valid presets with unique ids', () => {
    const items = penaltyGroups.flatMap((group) => group.items)
    expect(new Set(items.map((item) => item.id)).size).toBe(items.length)
    expect(items.map((item) => item.name)).toEqual(
      expect.arrayContaining(['作业超过 20:00 未完成', '说脏话', '乱扔垃圾', '超过 22:15 未上床']),
    )
    for (const item of items) {
      expect(item.id).not.toContain(':')
      expect(item.name.length).toBeLessThanOrEqual(MAX_PENALTY_REASON)
      expect(item.points).toBeLessThanOrEqual(MAX_PENALTY_POINTS)
    }
  })

  it('deducts from balance without touching earned or spent', async () => {
    await earn(30)
    await applyPenalty({ presetId: 'swearing', reason: '说脏话', points: 10 })
    await applyPenalty({ presetId: 'swearing', reason: '说脏话', points: 5 })
    const summary = await getPointsSummary()
    expect(summary).toMatchObject({ balance: 15, earned: 30, spent: 0, penalized: 15 })
    expect(summary.penalties).toHaveLength(2)
    expect(summary.penalties[0]).toMatchObject({ presetId: 'swearing', reason: '说脏话', revoked: false })
  })

  it('revokes a penalty once', async () => {
    await earn(30)
    const id = await applyPenalty({ presetId: 'littering', reason: '乱扔垃圾', points: 5 })
    await revokePenalty(id)
    await expect(revokePenalty(id)).rejects.toThrow(/撤销过/)
    const summary = await getPointsSummary()
    expect(summary).toMatchObject({ balance: 30, earned: 30, spent: 0, penalized: 0 })
    expect(summary.penalties[0].revoked).toBe(true)
  })

  it('rejects invalid input', async () => {
    await expect(applyPenalty({ presetId: 'custom', reason: ' ', points: 5 })).rejects.toThrow(/原因/)
    for (const points of [0, -5, 2.5, MAX_PENALTY_POINTS + 1, Number.NaN]) {
      await expect(applyPenalty({ presetId: 'custom', reason: '测试', points })).rejects.toThrow(/整数/)
    }
    expect(await db.pointsLedger.count()).toBe(0)
  })

  it('allows a negative balance, blocks redemption and survives backup', async () => {
    await applyPenalty({ presetId: 'bedtime-late', reason: '超过 22:15 未上床', points: 10 })
    const reward = { id: 'r1', name: '电影', description: '', category: 'family', points: 5, enabled: true, sort_order: 1 }
    await expect(redeemReward(reward)).rejects.toThrow(/积分不足/)

    const backup = await exportBackup()
    await importBackup(backup, 'replace')
    await importBackup(backup, 'merge')
    expect((await getPointsSummary()).balance).toBe(-10)

    const date = todayDate()
    await cacheAssignment({ schema_version: 1, date, updated_at: '', items: [] })
    expect((await getLocalTodaySummary(date)).todayPenalized).toBe(10)
  })
})
