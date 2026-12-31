import { db } from '../../db'
import type { BackupFile, ImportMode, PointsLedgerEntry } from '../types/models'
import { nowIso, todayDate } from '../utils/datetime'
import { computeBalance, isPenaltyEntry } from '../utils/points'
import { validateBackup } from '../utils/validate'
import { setSetting } from './settingsService'

export class BackupError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'BackupError'
  }
}

export async function exportBackup(): Promise<BackupFile> {
  const backup: BackupFile = {
    schema_version: 1,
    exported_at: nowIso(),
    taskProgress: await db.taskProgress.toArray(),
    learningSessions: await db.learningSessions.toArray(),
    pointsLedger: await db.pointsLedger.toArray(),
    rewardsRedemptions: await db.rewardsRedemptions.toArray(),
    settings: await db.settings.toArray(),
    examScores: await db.examScores.toArray(),
    playSessions: await db.playSessions.toArray(),
    customTasks: await db.customTasks.toArray(),
  }
  await setSetting('lastBackupAt', backup.exported_at)
  return backup
}

export function backupFilename(date = todayDate()): string {
  return `kidpal-backup-${date}.json`
}

export function previewBackup(input: unknown) {
  const backup = validateBackup(input)
  return {
    backup,
    summary: {
      exported_at: backup.exported_at,
      taskProgress: backup.taskProgress.length,
      learningSessions: backup.learningSessions.length,
      pointsLedger: backup.pointsLedger.length,
      rewardsRedemptions: backup.rewardsRedemptions.length,
      settings: backup.settings.length,
      examScores: backup.examScores.length,
      playSessions: backup.playSessions.length,
      customTasks: backup.customTasks.length,
      balance: computeBalance(backup.pointsLedger),
    },
  }
}

function uniqueById<T extends { id: string }>(rows: T[]): T[] {
  const seen = new Set<string>()
  const result: T[] = []
  for (const row of rows) {
    if (!row?.id || seen.has(row.id)) continue
    seen.add(row.id)
    result.push(row)
  }
  return result
}

function uniqueLedger(rows: PointsLedgerEntry[]): PointsLedgerEntry[] {
  const ids = new Set<string>()
  const sources = new Set<string>()
  const result: PointsLedgerEntry[] = []
  for (const row of rows) {
    if (!row?.id || ids.has(row.id)) continue
    if (row.source_id && sources.has(row.source_id)) continue
    ids.add(row.id)
    if (row.source_id) sources.add(row.source_id)
    result.push(row)
  }
  return result
}

export async function importBackup(input: unknown, mode: ImportMode): Promise<{ imported: number; skipped: number; conflicts: string[] }> {
  const backup = validateBackup(input)
  const conflicts: string[] = []
  let imported = 0
  let skipped = 0

  await db.transaction(
    'rw',
    [db.taskProgress, db.learningSessions, db.pointsLedger, db.rewardsRedemptions, db.settings, db.examScores, db.playSessions, db.customTasks],
    async () => {
      if (mode === 'replace') {
        await Promise.all([
          db.taskProgress.clear(),
          db.learningSessions.clear(),
          db.pointsLedger.clear(),
          db.rewardsRedemptions.clear(),
          db.settings.clear(),
          db.examScores.clear(),
          db.playSessions.clear(),
          db.customTasks.clear(),
        ])
      }

      const existingProgress = new Map((await db.taskProgress.toArray()).map((item) => [item.id, item]))
      for (const row of uniqueById(backup.taskProgress)) {
        if (mode === 'merge' && existingProgress.has(row.id)) {
          skipped += 1
          conflicts.push(`任务进度已存在：${row.assignment_date} / ${row.task_id}`)
          continue
        }
        await db.taskProgress.put(row)
        imported += 1
      }

      const existingSessions = new Set((await db.learningSessions.toArray()).map((item) => item.id))
      for (const row of uniqueById(backup.learningSessions)) {
        if (mode === 'merge' && existingSessions.has(row.id)) {
          skipped += 1
          continue
        }
        await db.learningSessions.put(row)
        imported += 1
      }

      const currentLedger = await db.pointsLedger.toArray()
      const existingLedgerIds = new Set(currentLedger.map((item) => item.id))
      const existingSources = new Set(currentLedger.map((item) => item.source_id))
      for (const row of uniqueLedger(backup.pointsLedger)) {
        if (mode === 'merge' && (existingLedgerIds.has(row.id) || existingSources.has(row.source_id))) {
          skipped += 1
          conflicts.push(`积分流水已存在：${row.source_id}`)
          continue
        }
        await db.pointsLedger.put(row)
        imported += 1
      }

      const existingRedemptions = new Set((await db.rewardsRedemptions.toArray()).map((item) => item.id))
      for (const row of uniqueById(backup.rewardsRedemptions)) {
        if (mode === 'merge' && existingRedemptions.has(row.id)) {
          skipped += 1
          continue
        }
        await db.rewardsRedemptions.put(row)
        imported += 1
      }

      const existingScores = new Set((await db.examScores.toArray()).map((item) => item.id))
      for (const row of uniqueById(backup.examScores)) {
        if (mode === 'merge' && existingScores.has(row.id)) {
          skipped += 1
          continue
        }
        await db.examScores.put(row)
        imported += 1
      }

      const existingPlaySessions = new Set((await db.playSessions.toArray()).map((item) => item.id))
      for (const row of uniqueById(backup.playSessions)) {
        if (mode === 'merge' && existingPlaySessions.has(row.id)) {
          skipped += 1
          continue
        }
        await db.playSessions.put(row)
        imported += 1
      }

      const existingCustomTasks = new Set((await db.customTasks.toArray()).map((item) => item.id))
      for (const row of uniqueById(backup.customTasks)) {
        if (mode === 'merge' && existingCustomTasks.has(row.id)) {
          skipped += 1
          continue
        }
        await db.customTasks.put(row)
        imported += 1
      }

      const existingSettings = new Set((await db.settings.toArray()).map((item) => item.key))
      for (const row of backup.settings) {
        if (!row?.key) continue
        if (mode === 'merge' && existingSettings.has(row.key)) {
          skipped += 1
          continue
        }
        await db.settings.put(row)
        imported += 1
      }

      // Penalties may legitimately push the balance below zero.
      const balance = computeBalance((await db.pointsLedger.toArray()).filter((entry) => !isPenaltyEntry(entry)))
      if (balance < 0) {
        throw new BackupError('导入后积分余额为负，已取消本次导入')
      }
    },
  )

  return { imported, skipped, conflicts }
}
