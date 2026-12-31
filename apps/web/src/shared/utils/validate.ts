import { isCustomTask } from './ids'
import type {
  AssignmentFile,
  AssignmentItem,
  BackupFile,
  CustomTask,
  ExamScore,
  PlaySession,
  PointsRulesFile,
  RewardItem,
  RewardsFile,
  SubjectItem,
  SubjectsFile,
} from '../types/models'

export class DataValidationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'DataValidationError'
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function requireString(value: unknown, field: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new DataValidationError(`${field} 必须是非空字符串`)
  }
  return value
}

function requireNumber(value: unknown, field: string): number {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    throw new DataValidationError(`${field} 必须是数字`)
  }
  return value
}

function requireBoolean(value: unknown, field: string): boolean {
  if (typeof value !== 'boolean') {
    throw new DataValidationError(`${field} 必须是布尔值`)
  }
  return value
}

function requireSchema(value: Record<string, unknown>): number {
  const version = requireNumber(value.schema_version, 'schema_version')
  if (version !== 1) {
    throw new DataValidationError(`不支持的 schema_version: ${version}`)
  }
  return version
}

export function validateSubjects(input: unknown): SubjectsFile {
  if (!isRecord(input)) throw new DataValidationError('学科配置必须是对象')
  requireSchema(input)
  if (!Array.isArray(input.items)) throw new DataValidationError('学科配置缺少 items')
  const items: SubjectItem[] = input.items.map((item, index) => {
    if (!isRecord(item)) throw new DataValidationError(`学科 ${index} 格式错误`)
    return {
      id: requireString(item.id, `subjects[${index}].id`),
      name: requireString(item.name, `subjects[${index}].name`),
      icon: typeof item.icon === 'string' ? item.icon : '📘',
      sort_order: requireNumber(item.sort_order, `subjects[${index}].sort_order`),
      enabled: item.enabled === undefined ? true : requireBoolean(item.enabled, `subjects[${index}].enabled`),
    }
  })
  return {
    schema_version: 1,
    updated_at: typeof input.updated_at === 'string' ? input.updated_at : new Date().toISOString(),
    items,
  }
}

export function validateAssignment(input: unknown, expectedDate?: string): AssignmentFile {
  if (!isRecord(input)) throw new DataValidationError('作业文件必须是对象')
  requireSchema(input)
  const date = requireString(input.date, 'date')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new DataValidationError('date 必须是 YYYY-MM-DD')
  if (expectedDate && date !== expectedDate) {
    throw new DataValidationError(`作业日期 ${date} 与请求日期 ${expectedDate} 不一致`)
  }
  if (!Array.isArray(input.items)) throw new DataValidationError('作业文件缺少 items')
  const ids = new Set<string>()
  const items: AssignmentItem[] = input.items.map((item, index) => {
    if (!isRecord(item)) throw new DataValidationError(`任务 ${index} 格式错误`)
    const id = requireString(item.id, `items[${index}].id`)
    if (ids.has(id)) throw new DataValidationError(`任务 ID 重复: ${id}`)
    ids.add(id)
    const priority = item.priority === 'high' ? 'high' : 'normal'
    return {
      id,
      title: requireString(item.title, `items[${index}].title`),
      subject: requireString(item.subject, `items[${index}].subject`),
      description: typeof item.description === 'string' ? item.description : '',
      estimated_minutes: requireNumber(item.estimated_minutes, `items[${index}].estimated_minutes`),
      points: item.points === undefined ? undefined : requireNumber(item.points, `items[${index}].points`),
      priority,
      sort_order: requireNumber(item.sort_order, `items[${index}].sort_order`),
      enabled: item.enabled === undefined ? true : requireBoolean(item.enabled, `items[${index}].enabled`),
    }
  })
  return {
    schema_version: 1,
    date,
    updated_at: typeof input.updated_at === 'string' ? input.updated_at : new Date().toISOString(),
    items,
  }
}

export function validatePointsRules(input: unknown): PointsRulesFile {
  if (!isRecord(input)) throw new DataValidationError('积分规则必须是对象')
  requireSchema(input)
  return {
    schema_version: 1,
    updated_at: typeof input.updated_at === 'string' ? input.updated_at : new Date().toISOString(),
    normal_task_points: requireNumber(input.normal_task_points, 'normal_task_points'),
    priority_task_points: requireNumber(input.priority_task_points, 'priority_task_points'),
    daily_all_complete_points: requireNumber(input.daily_all_complete_points, 'daily_all_complete_points'),
    focus_reward_points: requireNumber(input.focus_reward_points, 'focus_reward_points'),
    focus_minutes: requireNumber(input.focus_minutes, 'focus_minutes'),
  }
}

export function validateRewards(input: unknown): RewardsFile {
  if (!isRecord(input)) throw new DataValidationError('奖励配置必须是对象')
  requireSchema(input)
  if (!Array.isArray(input.items)) throw new DataValidationError('奖励配置缺少 items')
  const ids = new Set<string>()
  const items: RewardItem[] = input.items.map((item, index) => {
    if (!isRecord(item)) throw new DataValidationError(`奖励 ${index} 格式错误`)
    const id = requireString(item.id, `rewards[${index}].id`)
    if (ids.has(id)) throw new DataValidationError(`奖励 ID 重复: ${id}`)
    ids.add(id)
    return {
      id,
      name: requireString(item.name, `rewards[${index}].name`),
      description: typeof item.description === 'string' ? item.description : '',
      category: typeof item.category === 'string' ? item.category : 'other',
      points: requireNumber(item.points, `rewards[${index}].points`),
      enabled: item.enabled === undefined ? true : requireBoolean(item.enabled, `rewards[${index}].enabled`),
      sort_order: requireNumber(item.sort_order, `rewards[${index}].sort_order`),
    }
  })
  return {
    schema_version: 1,
    updated_at: typeof input.updated_at === 'string' ? input.updated_at : new Date().toISOString(),
    items,
  }
}

export function validateExamScore(input: unknown, index = 0): ExamScore {
  if (!isRecord(input)) throw new DataValidationError(`成绩 ${index} 格式错误`)
  const examDate = requireString(input.exam_date, `examScores[${index}].exam_date`)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(examDate)) {
    throw new DataValidationError('考试日期必须是 YYYY-MM-DD')
  }
  const score = requireNumber(input.score, `examScores[${index}].score`)
  const fullScore = requireNumber(input.full_score, `examScores[${index}].full_score`)
  if (fullScore <= 0) throw new DataValidationError('满分必须大于 0')
  if (score < 0) throw new DataValidationError('得分不能小于 0')
  if (score > fullScore) throw new DataValidationError('得分不能超过满分')
  return {
    id: requireString(input.id, `examScores[${index}].id`),
    exam_date: examDate,
    subject: requireString(input.subject, `examScores[${index}].subject`),
    title: requireString(input.title, `examScores[${index}].title`),
    score,
    full_score: fullScore,
    note: typeof input.note === 'string' ? input.note : '',
    created_at: typeof input.created_at === 'string' ? input.created_at : new Date().toISOString(),
    updated_at: typeof input.updated_at === 'string' ? input.updated_at : new Date().toISOString(),
  }
}

export function validatePlaySession(input: unknown, index = 0): PlaySession {
  if (!isRecord(input)) throw new DataValidationError(`休闲游戏记录 ${index} 格式错误`)
  const status = input.status === 'playing' || input.status === 'ended' ? input.status : 'ready'
  return {
    id: requireString(input.id, `playSessions[${index}].id`),
    redemption_id: requireString(input.redemption_id, `playSessions[${index}].redemption_id`),
    status,
    game_id: typeof input.game_id === 'string' ? input.game_id : null,
    started_at: typeof input.started_at === 'string' ? input.started_at : null,
    ended_at: typeof input.ended_at === 'string' ? input.ended_at : null,
    duration_seconds: typeof input.duration_seconds === 'number' ? input.duration_seconds : 300,
    created_at: typeof input.created_at === 'string' ? input.created_at : new Date().toISOString(),
  }
}

export function validateCustomTask(input: unknown, index = 0): CustomTask {
  if (!isRecord(input)) throw new DataValidationError(`临时作业 ${index} 格式错误`)
  const id = requireString(input.id, `customTasks[${index}].id`)
  if (!isCustomTask(id)) throw new DataValidationError(`临时作业 ID 无效: ${id}`)
  const date = requireString(input.date, `customTasks[${index}].date`)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new DataValidationError('临时作业日期必须是 YYYY-MM-DD')
  return {
    id,
    date,
    title: requireString(input.title, `customTasks[${index}].title`),
    subject: requireString(input.subject, `customTasks[${index}].subject`),
    description: typeof input.description === 'string' ? input.description : '',
    estimated_minutes: Math.max(1, requireNumber(input.estimated_minutes, `customTasks[${index}].estimated_minutes`)),
    points: Math.max(0, Math.round(requireNumber(input.points, `customTasks[${index}].points`))),
    priority: 'normal',
    sort_order: typeof input.sort_order === 'number' ? input.sort_order : 0,
    enabled: true,
    created_at: typeof input.created_at === 'string' ? input.created_at : new Date().toISOString(),
  }
}

export function validateBackup(input: unknown): BackupFile {
  if (!isRecord(input)) throw new DataValidationError('备份文件必须是对象')
  requireSchema(input)
  const requiredArrays = ['taskProgress', 'learningSessions', 'pointsLedger', 'rewardsRedemptions', 'settings'] as const
  for (const key of requiredArrays) {
    if (!Array.isArray(input[key])) throw new DataValidationError(`备份缺少 ${key}`)
  }
  const examScores = Array.isArray(input.examScores)
    ? input.examScores.map((item, index) => validateExamScore(item, index))
    : []
  const playSessions = Array.isArray(input.playSessions)
    ? input.playSessions.map((item, index) => validatePlaySession(item, index))
    : []
  const customTasks = Array.isArray(input.customTasks)
    ? input.customTasks.map((item, index) => validateCustomTask(item, index))
    : []
  return {
    schema_version: 1,
    exported_at: typeof input.exported_at === 'string' ? input.exported_at : new Date().toISOString(),
    taskProgress: input.taskProgress as BackupFile['taskProgress'],
    learningSessions: input.learningSessions as BackupFile['learningSessions'],
    pointsLedger: input.pointsLedger as BackupFile['pointsLedger'],
    rewardsRedemptions: input.rewardsRedemptions as BackupFile['rewardsRedemptions'],
    settings: input.settings as BackupFile['settings'],
    examScores,
    playSessions,
    customTasks,
  }
}

export function defaultPointsRules(): PointsRulesFile {
  return {
    schema_version: 1,
    updated_at: new Date().toISOString(),
    normal_task_points: 10,
    priority_task_points: 20,
    daily_all_complete_points: 20,
    focus_reward_points: 5,
    focus_minutes: 25,
  }
}

export function defaultSubjects(): SubjectsFile {
  return {
    schema_version: 1,
    updated_at: new Date().toISOString(),
    items: [
      { id: 'chinese', name: '语文', icon: '📖', sort_order: 1, enabled: true },
      { id: 'math', name: '数学', icon: '🔢', sort_order: 2, enabled: true },
      { id: 'english', name: '英语', icon: '🔤', sort_order: 3, enabled: true },
      { id: 'reading', name: '阅读', icon: '📚', sort_order: 4, enabled: true },
      { id: 'other', name: '其他', icon: '✨', sort_order: 5, enabled: true },
    ],
  }
}
