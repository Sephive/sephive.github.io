import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../src/db'
import { exportBackup, importBackup } from '../src/shared/services/backupService'
import {
  addCustomTask,
  deleteCustomTask,
  listCustomTasks,
  mergeCustomTasks,
  updateCustomTask,
} from '../src/shared/services/customTaskService'
import { cacheAssignment, completeTask, getStudyStats, startLearning, stopLearning, syncAssignmentProgress } from '../src/shared/services/learningService'
import { getLocalTodaySummary } from '../src/shared/services/todaySummaryService'
import type { AssignmentFile } from '../src/shared/types/models'
import { isCustomTask } from '../src/shared/utils/ids'
import { defaultPointsRules } from '../src/shared/utils/validate'

const date = '2026-12-31'
const rules = defaultPointsRules()
const input = { title: ' 订正错题 ', subject: 'math', description: '', estimated_minutes: 15, points: 5 }
const published: AssignmentFile = {
  schema_version: 1,
  date,
  updated_at: '',
  items: [{ id: 'task-1', title: '口算', subject: 'math', description: '', estimated_minutes: 10, points: 10, priority: 'normal', sort_order: 50, enabled: true }],
}

beforeEach(async () => {
  await db.delete()
  await db.open()
})

describe('custom tasks', () => {
  it('adds, edits and deletes a task for one day', async () => {
    const task = await addCustomTask(date, input)
    expect(isCustomTask(task.id)).toBe(true)
    expect(task.title).toBe('订正错题')
    expect(await listCustomTasks('2027-01-01')).toHaveLength(0)

    await updateCustomTask(task.id, { ...input, title: '背单词', subject: 'english' })
    const merged = mergeCustomTasks(date, published, await listCustomTasks(date))!
    expect(merged.items.map((item) => item.title)).toEqual(['口算', '背单词'])
    expect(merged.items[1].sort_order).toBeGreaterThan(50)

    await deleteCustomTask(task.id)
    expect(await db.customTasks.count()).toBe(0)
    expect(await db.taskProgress.count()).toBe(0)
    expect(mergeCustomTasks(date, null, [])).toBeNull()
  })

  it('rejects invalid input', async () => {
    await expect(addCustomTask(date, { ...input, title: ' ' })).rejects.toThrow(/作业内容/)
    await expect(addCustomTask(date, { ...input, estimated_minutes: 0 })).rejects.toThrow(/时长/)
    await expect(addCustomTask(date, { ...input, points: 100 })).rejects.toThrow(/积分/)
  })

  it('awards task points but no all-done bonus on its own', async () => {
    const task = await addCustomTask(date, input)
    const assignment = mergeCustomTasks(date, null, [task])!
    await startLearning({ date, task, focusMode: false })
    await expect(deleteCustomTask(task.id)).rejects.toThrow(/结束计时/)
    await stopLearning(rules)
    const result = await completeTask({ date, task, assignment, rules })
    expect(result).toMatchObject({ taskPoints: 5, dailyPoints: 0 })
    await expect(updateCustomTask(task.id, input)).rejects.toThrow(/已完成/)
    await expect(deleteCustomTask(task.id)).rejects.toThrow(/已完成/)
    expect(Object.keys((await getStudyStats(date)).subjectSeconds)).toEqual(['math'])
  })

  it('keeps the all-done bonus tied to published homework', async () => {
    await syncAssignmentProgress(published)
    const task = await addCustomTask(date, input)
    const assignment = mergeCustomTasks(date, published, [task])!
    const result = await completeTask({ date, task: published.items[0], assignment, rules })
    expect(result.dailyPoints).toBe(rules.daily_all_complete_points)
  })

  it('shows in the parent summary and survives backup', async () => {
    await cacheAssignment(published)
    await addCustomTask(date, input)
    const summary = await getLocalTodaySummary(date)
    expect(summary.items.map((item) => item.custom)).toEqual([false, true])

    const backup = await exportBackup()
    await importBackup(backup, 'replace')
    await importBackup(backup, 'merge')
    expect(await listCustomTasks(date)).toHaveLength(1)
    await importBackup({ ...backup, customTasks: undefined }, 'replace')
    expect(await listCustomTasks(date)).toHaveLength(0)
  })
})
