import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../src/db'
import { cacheAssignment, syncAssignmentProgress, completeTask } from '../src/shared/services/learningService'
import { getLocalTodaySummary } from '../src/shared/services/todaySummaryService'
import { todayDate } from '../src/shared/utils/datetime'
import type { AssignmentFile, PointsRulesFile } from '../src/shared/types/models'

const rules: PointsRulesFile = {
  schema_version: 1,
  updated_at: '2026-12-30T08:00:00+08:00',
  normal_task_points: 10,
  priority_task_points: 20,
  daily_all_complete_points: 20,
  focus_reward_points: 5,
  focus_minutes: 25,
}

function makeAssignment(): AssignmentFile {
  const date = todayDate()
  return {
    schema_version: 1,
    date,
    updated_at: `${date}T08:00:00.000Z`,
    items: [
      {
        id: 'task-a',
        title: '口算',
        subject: 'math',
        description: '',
        estimated_minutes: 10,
        points: 5,
        priority: 'normal',
        sort_order: 1,
        enabled: true,
      },
      {
        id: 'task-b',
        title: '阅读',
        subject: 'reading',
        description: '',
        estimated_minutes: 20,
        points: 10,
        priority: 'normal',
        sort_order: 2,
        enabled: true,
      },
    ],
  }
}

let assignment: AssignmentFile

beforeEach(async () => {
  await db.delete()
  await db.open()
  assignment = makeAssignment()
  await cacheAssignment(assignment)
  await syncAssignmentProgress(assignment)
})

describe('local today summary', () => {
  it('reports remaining estimated minutes for unfinished tasks', async () => {
    const summary = await getLocalTodaySummary(assignment.date)
    expect(summary.totalTasks).toBe(2)
    expect(summary.completedCount).toBe(0)
    expect(summary.remainingMinutes).toBe(30)
  })

  it('counts completed items after finishing a task', async () => {
    await completeTask({
      date: assignment.date,
      task: assignment.items[0],
      assignment,
      rules,
    })
    const summary = await getLocalTodaySummary(assignment.date)
    expect(summary.completedCount).toBe(1)
    expect(summary.remainingMinutes).toBe(20)
    expect(summary.items[0].status).toBe('completed')
    expect(summary.items[0].points_awarded).toBeGreaterThan(0)
    expect(summary.todayEarned).toBeGreaterThan(0)
  })
})
