import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../src/db'
import { exportBackup, importBackup } from '../src/shared/services/backupService'
import { awardTaskCompletion, getPointsSummary } from '../src/shared/services/pointsService'
import { syncAssignmentProgress } from '../src/shared/services/learningService'
import type { AssignmentFile, PointsRulesFile } from '../src/shared/types/models'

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
  date: '2026-12-29',
  updated_at: '',
  items: [
    { id: 'task-a', title: 'A', subject: 'math', description: '', estimated_minutes: 10, points: 10, priority: 'normal', sort_order: 1, enabled: true },
  ],
}

beforeEach(async () => {
  await db.delete()
  await db.open()
  await syncAssignmentProgress(assignment)
  await awardTaskCompletion({ date: assignment.date, task: assignment.items[0], rules })
})

describe('backup import/export', () => {
  it('exports local learning data without secrets', async () => {
    const backup = await exportBackup()
    expect(backup.schema_version).toBe(1)
    expect(backup.pointsLedger).toHaveLength(1)
    expect(JSON.stringify(backup)).not.toMatch(/token|secret|password/i)
  })

  it('merge import does not duplicate points', async () => {
    const backup = await exportBackup()
    const result = await importBackup(backup, 'merge')
    expect(result.skipped).toBeGreaterThan(0)
    expect((await getPointsSummary()).balance).toBe(10)
    expect(await db.pointsLedger.count()).toBe(1)
  })

  it('failed import does not destroy existing data', async () => {
    await expect(importBackup({ schema_version: 1 }, 'replace')).rejects.toThrow()
    expect((await getPointsSummary()).balance).toBe(10)
  })
})
