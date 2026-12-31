import { openDatabase } from '../../db'
import type { AssignmentFile, AssignmentItem, TaskProgress, TaskStatus } from '../types/models'
import { localDateOf, todayDate } from '../utils/datetime'
import { isCustomTask } from '../utils/ids'
import { resolveTaskPoints } from '../utils/points'
import { listCustomTasks, mergeCustomTasks } from './customTaskService'
import { fetchAssignment } from './dataClient'
import { getCachedAssignment, getProgressMap } from './learningService'
import { getPointsSummary } from './pointsService'
import { loadChildSettings } from './settingsService'
import { defaultPointsRules } from '../utils/validate'

export interface TodaySummaryItem {
  id: string
  title: string
  subject: string
  estimated_minutes: number
  points: number
  status: TaskStatus
  duration_seconds: number
  points_awarded: number
  priority: AssignmentItem['priority']
  custom: boolean
}

export interface LocalTodaySummary {
  date: string
  nickname: string
  totalTasks: number
  completedCount: number
  remainingMinutes: number
  todaySeconds: number
  todayEarned: number
  todayPenalized: number
  hasLocalData: boolean
  items: TodaySummaryItem[]
}

function statusOf(progress: TaskProgress | undefined): TaskStatus {
  return progress?.status || 'pending'
}

async function loadTodayAssignment(date: string): Promise<AssignmentFile | null> {
  const cached = await getCachedAssignment(date)
  if (cached) return cached
  try {
    return await fetchAssignment(date)
  } catch {
    return null
  }
}

export async function getLocalTodaySummary(date = todayDate()): Promise<LocalTodaySummary> {
  await openDatabase()
  const [settings, published, progressMap, points, custom] = await Promise.all([
    loadChildSettings(),
    loadTodayAssignment(date),
    getProgressMap(date),
    getPointsSummary(),
    listCustomTasks(date),
  ])
  const assignment = mergeCustomTasks(date, published, custom)
  const rules = defaultPointsRules()
  const tasks = (assignment?.items || []).slice().sort((a, b) => a.sort_order - b.sort_order)
  const items: TodaySummaryItem[] = tasks.map((task) => {
    const progress = progressMap[task.id]
    return {
      id: task.id,
      title: task.title,
      subject: task.subject,
      estimated_minutes: task.estimated_minutes,
      points: resolveTaskPoints(task, rules),
      status: statusOf(progress),
      duration_seconds: progress?.total_duration_seconds || 0,
      points_awarded: progress?.points_awarded || 0,
      priority: task.priority,
      custom: isCustomTask(task.id),
    }
  })
  const completed = items.filter((item) => item.status === 'completed')
  const remainingMinutes = items
    .filter((item) => item.status !== 'completed')
    .reduce((sum, item) => sum + item.estimated_minutes, 0)
  const todaySeconds = items.reduce((sum, item) => sum + item.duration_seconds, 0)
  const todayEarned = points.ledger
    .filter((entry) => entry.type === 'earn' && entry.created_at.slice(0, 10) === date)
    .reduce((sum, entry) => sum + Math.abs(entry.points), 0)
  const todayPenalized = points.penalties
    .filter((item) => !item.revoked && localDateOf(item.created_at) === date)
    .reduce((sum, item) => sum + item.points, 0)
  const hasProgress = Object.keys(progressMap).length > 0 || points.ledger.some((entry) => entry.created_at.slice(0, 10) === date)

  return {
    date,
    nickname: settings.nickname,
    totalTasks: items.length,
    completedCount: completed.length,
    remainingMinutes,
    todaySeconds,
    todayEarned,
    todayPenalized,
    hasLocalData: Boolean(assignment) || hasProgress,
    items,
  }
}
