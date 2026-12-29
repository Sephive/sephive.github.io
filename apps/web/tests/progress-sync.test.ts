import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../src/db'
import { completeTask, syncAssignmentProgress } from '../src/shared/services/learningService'
import { getPointsSummary } from '../src/shared/services/pointsService'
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

const day1: AssignmentFile = {
  schema_version: 1,
  date: '2026-12-29',
  updated_at: '',
  items: [
    { id: 'task-a', title: 'A', subject: 'math', description: '', estimated_minutes: 10, points: 10, priority: 'normal', sort_order: 1, enabled: true },
    { id: 'task-b', title: 'B', subject: 'chinese', description: '', estimated_minutes: 10, points: 10, priority: 'normal', sort_order: 2, enabled: true },
  ],
}

beforeEach(async () => {
  await db.delete()
  await db.open()
})

describe('assignment updates do not wipe local records', () => {
  it('keeps old progress and points when a new day is published', async () => {
    await syncAssignmentProgress(day1)
    await completeTask({ date: day1.date, task: day1.items[0], assignment: day1, rules })
    const day2: AssignmentFile = { ...day1, date: '2026-12-30', items: [{ ...day1.items[0], id: 'task-c' }] }
    await syncAssignmentProgress(day2)
    const old = await db.taskProgress.get('2026-12-29::task-a')
    expect(old?.status).toBe('completed')
    expect((await getPointsSummary()).balance).toBe(10)
  })

  it('keeps completed status when the same task id is edited', async () => {
    await syncAssignmentProgress(day1)
    await completeTask({ date: day1.date, task: day1.items[0], assignment: day1, rules })
    const edited: AssignmentFile = {
      ...day1,
      items: [{ ...day1.items[0], title: 'A 修改后' }, day1.items[1], { ...day1.items[0], id: 'task-new', title: '新任务', sort_order: 3 }],
    }
    await syncAssignmentProgress(edited)
    const old = await db.taskProgress.get('2026-12-29::task-a')
    const created = await db.taskProgress.get('2026-12-29::task-new')
    expect(old?.status).toBe('completed')
    expect(created?.status).toBe('pending')
    await completeTask({ date: day1.date, task: edited.items[0], assignment: edited, rules })
    expect((await getPointsSummary()).balance).toBe(10)
  })
})
