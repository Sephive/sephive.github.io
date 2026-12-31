import Dexie, { type Table } from 'dexie'
import type {
  AssignmentCacheRecord,
  CustomTask,
  ExamScore,
  LearningSession,
  PlaySession,
  PointsLedgerEntry,
  RewardRedemption,
  SettingRecord,
  TaskProgress,
} from '../shared/types/models'

export class KidPalLocalDB extends Dexie {
  taskProgress!: Table<TaskProgress, string>
  learningSessions!: Table<LearningSession, string>
  pointsLedger!: Table<PointsLedgerEntry, string>
  rewardsRedemptions!: Table<RewardRedemption, string>
  settings!: Table<SettingRecord, string>
  assignmentCache!: Table<AssignmentCacheRecord, string>
  examScores!: Table<ExamScore, string>
  playSessions!: Table<PlaySession, string>
  customTasks!: Table<CustomTask, string>

  constructor() {
    super('KidPalLocalDB')
    this.version(1).stores({
      taskProgress: 'id, assignment_date, task_id, status, [assignment_date+task_id]',
      learningSessions: 'id, task_id, assignment_date, status, created_at',
      pointsLedger: 'id, type, source_id, created_at',
      rewardsRedemptions: 'id, reward_id, redeemed_at, status',
      settings: 'key',
      assignmentCache: 'date, fetched_at',
    })
    this.version(2).stores({
      taskProgress: 'id, assignment_date, task_id, status, [assignment_date+task_id]',
      learningSessions: 'id, task_id, assignment_date, status, created_at',
      pointsLedger: 'id, type, source_id, created_at',
      rewardsRedemptions: 'id, reward_id, redeemed_at, status',
      settings: 'key',
      assignmentCache: 'date, fetched_at',
      examScores: 'id, exam_date, subject, created_at',
    })
    this.version(3).stores({
      taskProgress: 'id, assignment_date, task_id, status, [assignment_date+task_id]',
      learningSessions: 'id, task_id, assignment_date, status, created_at',
      pointsLedger: 'id, type, source_id, created_at',
      rewardsRedemptions: 'id, reward_id, redeemed_at, status',
      settings: 'key',
      assignmentCache: 'date, fetched_at',
      examScores: 'id, exam_date, subject, created_at',
      playSessions: 'id, redemption_id, status, created_at',
    })
    this.version(4).stores({
      customTasks: 'id, date',
    })
  }
}

export const db = new KidPalLocalDB()

export async function openDatabase(): Promise<KidPalLocalDB> {
  try {
    await db.open()
    return db
  } catch (error) {
    const message = error instanceof Error ? error.message : '未知错误'
    throw new Error(`本地数据库初始化失败：${message}`)
  }
}
