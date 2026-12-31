import { db } from '../../db'
import type { AssignmentFile, CustomTask } from '../types/models'
import { nowIso } from '../utils/datetime'
import { createCustomTaskId, progressId } from '../utils/ids'
import { getTaskSessions, LearningError, syncAssignmentProgress } from './learningService'

export const CUSTOM_TASK_MINUTES = [10, 15, 20, 30]
export const CUSTOM_TASK_POINTS = [0, 5, 10]
export const MAX_CUSTOM_TASK_TITLE = 30
export const MAX_CUSTOM_TASK_NOTE = 100
export const MAX_CUSTOM_TASK_MINUTES = 180

export interface CustomTaskInput {
  title: string
  subject: string
  description: string
  estimated_minutes: number
  points: number
}

function normalize(input: CustomTaskInput): CustomTaskInput {
  const title = input.title.trim()
  const description = input.description.trim()
  const minutes = input.estimated_minutes
  if (!title) throw new LearningError('请填写作业内容')
  if (title.length > MAX_CUSTOM_TASK_TITLE) throw new LearningError(`作业内容最多 ${MAX_CUSTOM_TASK_TITLE} 个字`)
  if (description.length > MAX_CUSTOM_TASK_NOTE) throw new LearningError(`备注最多 ${MAX_CUSTOM_TASK_NOTE} 个字`)
  if (!input.subject) throw new LearningError('请选择学科')
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > MAX_CUSTOM_TASK_MINUTES) {
    throw new LearningError(`预计时长请填写 1 到 ${MAX_CUSTOM_TASK_MINUTES} 之间的整数`)
  }
  if (!CUSTOM_TASK_POINTS.includes(input.points)) throw new LearningError('请选择积分')
  return { title, subject: input.subject, description, estimated_minutes: minutes, points: input.points }
}

export async function listCustomTasks(date: string): Promise<CustomTask[]> {
  const rows = await db.customTasks.where('date').equals(date).toArray()
  return rows.sort((a, b) => a.sort_order - b.sort_order)
}

export function mergeCustomTasks(date: string, published: AssignmentFile | null, custom: CustomTask[]): AssignmentFile | null {
  if (!custom.length) return published
  const base = published?.items || []
  const offset = Math.max(0, ...base.map((item) => item.sort_order))
  return {
    schema_version: 1,
    date,
    updated_at: published?.updated_at || custom[custom.length - 1].created_at,
    items: [...base, ...custom.map((task, index) => ({ ...task, sort_order: offset + index + 1 }))],
  }
}

export async function addCustomTask(date: string, input: CustomTaskInput): Promise<CustomTask> {
  const fields = normalize(input)
  return db.transaction('rw', db.customTasks, db.taskProgress, async () => {
    const existing = await listCustomTasks(date)
    const task: CustomTask = {
      ...fields,
      id: createCustomTaskId(),
      date,
      priority: 'normal',
      sort_order: (existing[existing.length - 1]?.sort_order || 0) + 1,
      enabled: true,
      created_at: nowIso(),
    }
    await db.customTasks.add(task)
    await syncAssignmentProgress({ schema_version: 1, date, updated_at: task.created_at, items: [task] })
    return task
  })
}

async function editableTask(id: string): Promise<CustomTask> {
  const task = await db.customTasks.get(id)
  if (!task) throw new LearningError('找不到这项临时作业')
  const progress = await db.taskProgress.get(progressId(task.date, id))
  if (progress?.status === 'completed') throw new LearningError('已完成的临时作业不能修改或删除')
  return task
}

export async function updateCustomTask(id: string, input: CustomTaskInput): Promise<CustomTask> {
  const fields = normalize(input)
  return db.transaction('rw', db.customTasks, db.taskProgress, async () => {
    const task = { ...(await editableTask(id)), ...fields }
    await db.customTasks.put(task)
    return task
  })
}

export async function deleteCustomTask(id: string): Promise<void> {
  await db.transaction('rw', db.customTasks, db.taskProgress, db.learningSessions, async () => {
    const task = await editableTask(id)
    const sessions = await getTaskSessions(task.date, id)
    if (sessions.some((session) => session.status !== 'ended')) {
      throw new LearningError('请先结束计时，再删除这项作业')
    }
    await db.learningSessions.bulkDelete(sessions.map((session) => session.id))
    await db.taskProgress.delete(progressId(task.date, id))
    await db.customTasks.delete(id)
  })
}
