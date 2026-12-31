export type TaskStatus = 'pending' | 'in_progress' | 'paused' | 'completed'
export type SessionStatus = 'running' | 'paused' | 'ended'
export type LedgerType = 'earn' | 'spend' | 'adjustment'
export type TaskPriority = 'normal' | 'high'
export type ImportMode = 'merge' | 'replace'

export interface SubjectItem {
  id: string
  name: string
  icon: string
  sort_order: number
  enabled: boolean
}

export interface SubjectsFile {
  schema_version: number
  updated_at: string
  items: SubjectItem[]
}

export interface AssignmentItem {
  id: string
  title: string
  subject: string
  description: string
  estimated_minutes: number
  points?: number
  priority: TaskPriority
  sort_order: number
  enabled: boolean
}

export interface CustomTask extends AssignmentItem {
  date: string
  points: number
  created_at: string
}

export interface AssignmentFile {
  schema_version: number
  date: string
  updated_at: string
  items: AssignmentItem[]
}

export interface PointsRulesFile {
  schema_version: number
  updated_at: string
  normal_task_points: number
  priority_task_points: number
  daily_all_complete_points: number
  focus_reward_points: number
  focus_minutes: number
}

export interface RewardItem {
  id: string
  name: string
  description: string
  category: string
  points: number
  enabled: boolean
  sort_order: number
}

export interface RewardsFile {
  schema_version: number
  updated_at: string
  items: RewardItem[]
}

export interface TaskProgress {
  id: string
  assignment_date: string
  task_id: string
  status: TaskStatus
  started_at: string | null
  completed_at: string | null
  total_duration_seconds: number
  points_awarded: number
  updated_at: string
}

export interface LearningSession {
  id: string
  task_id: string
  assignment_date: string
  started_at: string
  ended_at: string | null
  paused_at: string | null
  running_since: string | null
  duration_seconds: number
  status: SessionStatus
  focus_mode: boolean
  created_at: string
}

export interface PointsLedgerEntry {
  id: string
  type: LedgerType
  source_type: string
  source_id: string
  points: number
  description: string
  created_at: string
}

export interface RewardRedemption {
  id: string
  reward_id: string
  reward_name: string
  points_spent: number
  redeemed_at: string
  status: 'completed' | 'cancelled'
}

export type PlaySessionStatus = 'ready' | 'playing' | 'ended'

export interface PlaySession {
  id: string
  redemption_id: string
  status: PlaySessionStatus
  game_id: string | null
  started_at: string | null
  ended_at: string | null
  duration_seconds: number
  created_at: string
}

export interface SettingRecord {
  key: string
  value: unknown
}

export interface AssignmentCacheRecord {
  date: string
  payload: AssignmentFile
  fetched_at: string
}

export interface ExamScore {
  id: string
  exam_date: string
  subject: string
  title: string
  score: number
  full_score: number
  note: string
  created_at: string
  updated_at: string
}

export interface ChildSettings {
  nickname: string
  firstUsedAt: string
  dataVersion: number
  preferFocusMode: boolean
  lastBackupAt: string | null
}

export interface BackupFile {
  schema_version: number
  exported_at: string
  taskProgress: TaskProgress[]
  learningSessions: LearningSession[]
  pointsLedger: PointsLedgerEntry[]
  rewardsRedemptions: RewardRedemption[]
  settings: SettingRecord[]
  examScores: ExamScore[]
  playSessions: PlaySession[]
  customTasks: CustomTask[]
}

export interface PublicCatalog {
  subjects: SubjectsFile
  pointsRules: PointsRulesFile
  rewards: RewardsFile
}
