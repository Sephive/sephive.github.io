import { db } from '../../db'
import type {
  AssignmentFile,
  AssignmentItem,
  LearningSession,
  PointsRulesFile,
  TaskProgress,
  TaskStatus,
} from '../types/models'
import { nowIso, todayDate } from '../utils/datetime'
import { createId, isCustomTask, progressId } from '../utils/ids'
import { endSession, pauseSession, resumeSession, sessionElapsedSeconds } from '../utils/timer'
import { awardDailyCompletion, awardFocusReward, awardTaskCompletion } from './pointsService'

export class LearningError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'LearningError'
  }
}

export async function cacheAssignment(assignment: AssignmentFile): Promise<void> {
  await db.assignmentCache.put({
    date: assignment.date,
    payload: assignment,
    fetched_at: nowIso(),
  })
}

export async function getCachedAssignment(date: string): Promise<AssignmentFile | null> {
  const record = await db.assignmentCache.get(date)
  return record?.payload ?? null
}

export async function syncAssignmentProgress(assignment: AssignmentFile): Promise<TaskProgress[]> {
  const now = nowIso()
  await db.transaction('rw', db.taskProgress, async () => {
    for (const task of assignment.items) {
      const id = progressId(assignment.date, task.id)
      const existing = await db.taskProgress.get(id)
      if (!existing) {
        await db.taskProgress.add({
          id,
          assignment_date: assignment.date,
          task_id: task.id,
          status: 'pending',
          started_at: null,
          completed_at: null,
          total_duration_seconds: 0,
          points_awarded: 0,
          updated_at: now,
        })
      }
    }
  })
  return db.taskProgress.where('assignment_date').equals(assignment.date).toArray()
}

export async function getProgressMap(date: string): Promise<Record<string, TaskProgress>> {
  const rows = await db.taskProgress.where('assignment_date').equals(date).toArray()
  return Object.fromEntries(rows.map((row) => [row.task_id, row]))
}

export async function getActiveSession(): Promise<LearningSession | undefined> {
  const sessions = await db.learningSessions.where('status').anyOf('running', 'paused').toArray()
  return sessions.sort((a, b) => b.created_at.localeCompare(a.created_at))[0]
}

export async function getTaskSessions(date: string, taskId: string): Promise<LearningSession[]> {
  return db.learningSessions.where('assignment_date').equals(date).and((item) => item.task_id === taskId).toArray()
}

async function persistSession(session: LearningSession): Promise<void> {
  await db.learningSessions.put(session)
}

async function refreshTaskDuration(date: string, taskId: string): Promise<number> {
  const sessions = await getTaskSessions(date, taskId)
  const total = sessions.reduce((sum, session) => sum + sessionElapsedSeconds(session), 0)
  const id = progressId(date, taskId)
  const progress = await db.taskProgress.get(id)
  if (progress) {
    await db.taskProgress.update(id, {
      total_duration_seconds: total,
      updated_at: nowIso(),
    })
  }
  return total
}

export async function startLearning(options: {
  date: string
  task: AssignmentItem
  focusMode: boolean
}): Promise<LearningSession> {
  const progress = await db.taskProgress.get(progressId(options.date, options.task.id))
  if (progress?.status === 'completed') {
    throw new LearningError('这项任务已经完成，不能再次开始计时领取积分')
  }
  const active = await getActiveSession()
  if (active && (active.task_id !== options.task.id || active.assignment_date !== options.date)) {
    throw new LearningError('请先结束当前正在进行的学习，再开始新任务')
  }
  if (active?.status === 'running') return active
  if (active?.status === 'paused') {
    const resumed = resumeSession(active)
    await persistSession(resumed)
    await db.taskProgress.update(progressId(options.date, options.task.id), {
      status: 'in_progress',
      started_at: progress?.started_at || nowIso(),
      updated_at: nowIso(),
    })
    return resumed
  }

  const session: LearningSession = {
    id: createId('session'),
    task_id: options.task.id,
    assignment_date: options.date,
    started_at: nowIso(),
    ended_at: null,
    paused_at: null,
    running_since: nowIso(),
    duration_seconds: 0,
    status: 'running',
    focus_mode: options.focusMode,
    created_at: nowIso(),
  }
  await persistSession(session)
  await db.taskProgress.update(progressId(options.date, options.task.id), {
    status: 'in_progress',
    started_at: progress?.started_at || session.started_at,
    updated_at: nowIso(),
  })
  return session
}

export async function pauseLearning(): Promise<LearningSession> {
  const active = await getActiveSession()
  if (!active) throw new LearningError('当前没有进行中的学习')
  const paused = pauseSession(active)
  await persistSession(paused)
  await db.taskProgress.update(progressId(active.assignment_date, active.task_id), {
    status: 'paused',
    updated_at: nowIso(),
  })
  await refreshTaskDuration(active.assignment_date, active.task_id)
  return paused
}

export async function resumeLearning(): Promise<LearningSession> {
  const active = await getActiveSession()
  if (!active) throw new LearningError('当前没有可继续的学习')
  const resumed = resumeSession(active)
  await persistSession(resumed)
  await db.taskProgress.update(progressId(active.assignment_date, active.task_id), {
    status: 'in_progress',
    updated_at: nowIso(),
  })
  return resumed
}

export async function stopLearning(rules: PointsRulesFile): Promise<{ session: LearningSession; focusAwarded: number }> {
  const active = await getActiveSession()
  if (!active) throw new LearningError('当前没有进行中的学习')
  const ended = endSession(active)
  await persistSession(ended)
  const elapsed = sessionElapsedSeconds(ended)
  const focus = await awardFocusReward({ sessionId: ended.id, elapsedSeconds: elapsed, rules })
  const progress = await db.taskProgress.get(progressId(active.assignment_date, active.task_id))
  if (progress && progress.status !== 'completed') {
    await db.taskProgress.update(progress.id, {
      status: 'paused',
      updated_at: nowIso(),
    })
  }
  await refreshTaskDuration(active.assignment_date, active.task_id)
  return { session: ended, focusAwarded: focus.points }
}

export async function completeTask(options: {
  date: string
  task: AssignmentItem
  assignment: AssignmentFile
  rules: PointsRulesFile
}): Promise<{ alreadyCompleted: boolean; taskPoints: number; dailyPoints: number; focusPoints: number }> {
  const id = progressId(options.date, options.task.id)
  const progress = await db.taskProgress.get(id)
  if (!progress) throw new LearningError('找不到这项任务的本地记录')
  if (progress.status === 'completed') {
    return { alreadyCompleted: true, taskPoints: 0, dailyPoints: 0, focusPoints: 0 }
  }

  let focusPoints = 0
  const active = await getActiveSession()
  if (active && active.task_id === options.task.id && active.assignment_date === options.date) {
    const ended = endSession(active)
    await persistSession(ended)
    const focus = await awardFocusReward({
      sessionId: ended.id,
      elapsedSeconds: sessionElapsedSeconds(ended),
      rules: options.rules,
    })
    focusPoints = focus.points
  }

  const duration = await refreshTaskDuration(options.date, options.task.id)
  const award = await awardTaskCompletion({ date: options.date, task: options.task, rules: options.rules })
  await db.taskProgress.update(id, {
    status: 'completed',
    completed_at: nowIso(),
    total_duration_seconds: duration,
    points_awarded: award.awarded ? award.points : progress.points_awarded,
    updated_at: nowIso(),
  })
  const daily = await awardDailyCompletion({
    date: options.date,
    assignment: options.assignment,
    rules: options.rules,
  })
  return {
    alreadyCompleted: false,
    taskPoints: award.points,
    dailyPoints: daily.points,
    focusPoints,
  }
}

export async function recoverOpenSessions(): Promise<LearningSession | undefined> {
  const active = await getActiveSession()
  if (!active) return undefined
  if (active.status === 'running' && active.running_since) {
    await refreshTaskDuration(active.assignment_date, active.task_id)
  }
  return active
}

export async function listRecentSessions(limit = 20): Promise<LearningSession[]> {
  const rows = await db.learningSessions.orderBy('created_at').reverse().limit(limit).toArray()
  return rows
}

export async function getStudyStats(today = todayDate()) {
  const progresses = await db.taskProgress.toArray()
  const sessions = await db.learningSessions.toArray()
  const todayProgress = progresses.filter((item) => item.assignment_date === today)
  const todaySeconds = todayProgress.reduce((sum, item) => sum + item.total_duration_seconds, 0)
  const weekStart = (() => {
    const [year, month, day] = today.split('-').map(Number)
    const value = new Date(year, month - 1, day)
    const weekday = value.getDay() || 7
    value.setDate(value.getDate() - weekday + 1)
    return todayDate(value)
  })()
  const weekSeconds = progresses
    .filter((item) => item.assignment_date >= weekStart && item.assignment_date <= today)
    .reduce((sum, item) => sum + item.total_duration_seconds, 0)

  const subjectSeconds: Record<string, number> = {}
  const taskTitles: Record<string, string> = {}
  for (const session of sessions) {
    const task = isCustomTask(session.task_id)
      ? await db.customTasks.get(session.task_id)
      : (await db.assignmentCache.get(session.assignment_date))?.payload.items.find((item) => item.id === session.task_id)
    if (task) taskTitles[session.id] = task.title
    const subject = task?.subject || 'other'
    subjectSeconds[subject] = (subjectSeconds[subject] || 0) + sessionElapsedSeconds(session)
  }

  const completedDates = new Set(
    progresses.filter((item) => item.status === 'completed').map((item) => item.assignment_date),
  )
  let streak = 0
  let cursor = completedDates.has(today) ? today : shiftDay(today, -1)
  while (completedDates.has(cursor)) {
    streak += 1
    cursor = shiftDay(cursor, -1)
  }

  return {
    todayCompleted: todayProgress.filter((item) => item.status === 'completed').length,
    todayTotal: todayProgress.length,
    todaySeconds,
    weekSeconds,
    subjectSeconds,
    taskTitles,
    streak,
    recentSessions: sessions.sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 12),
  }
}

function shiftDay(date: string, days: number): string {
  const [year, month, day] = date.split('-').map(Number)
  const value = new Date(year, month - 1, day + days)
  return todayDate(value)
}

export function statusLabel(status: TaskStatus): string {
  return {
    pending: '待完成',
    in_progress: '进行中',
    paused: '已暂停',
    completed: '已完成',
  }[status]
}
