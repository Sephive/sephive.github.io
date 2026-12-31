import type { AssignmentItem, PointsLedgerEntry, PointsRulesFile } from '../types/models'
import { penaltyRevokeSource } from './ids'

export function computeBalance(ledger: PointsLedgerEntry[]): number {
  return ledger.reduce((sum, entry) => {
    if (entry.type === 'spend') return sum - Math.abs(entry.points)
    if (entry.type === 'adjustment') return sum + entry.points
    return sum + Math.abs(entry.points)
  }, 0)
}

export function summarizeLedger(ledger: PointsLedgerEntry[]) {
  const earned = ledger
    .filter((entry) => entry.type === 'earn' || (entry.type === 'adjustment' && entry.points > 0))
    .reduce((sum, entry) => sum + Math.abs(entry.points), 0)
  const spent = ledger
    .filter((entry) => entry.type === 'spend' || (entry.type === 'adjustment' && entry.points < 0))
    .reduce((sum, entry) => sum + Math.abs(entry.points), 0)
  return {
    balance: computeBalance(ledger),
    earned,
    spent,
  }
}

export function resolveTaskPoints(task: AssignmentItem, rules: PointsRulesFile): number {
  if (typeof task.points === 'number' && Number.isFinite(task.points)) {
    return Math.max(0, Math.round(task.points))
  }
  return task.priority === 'high' ? rules.priority_task_points : rules.normal_task_points
}

export function hasSource(ledger: PointsLedgerEntry[], sourceId: string): boolean {
  return ledger.some((entry) => entry.source_id === sourceId)
}

export const PENALTY_SOURCE = 'penalty'
export const PENALTY_REVOKE_SOURCE = 'penalty-revoke'

export function isPenaltyEntry(entry: PointsLedgerEntry): boolean {
  return entry.type === 'adjustment' && (entry.source_type === PENALTY_SOURCE || entry.source_type === PENALTY_REVOKE_SOURCE)
}

export function signedPoints(entry: PointsLedgerEntry): number {
  return computeBalance([entry])
}

export interface PenaltyRecord {
  id: string
  presetId: string
  reason: string
  points: number
  created_at: string
  revoked: boolean
}

export const PENALTY_PREFIX = '惩罚扣分：'

export function listPenalties(ledger: PointsLedgerEntry[]): PenaltyRecord[] {
  const revoked = new Set(
    ledger
      .filter((entry) => isPenaltyEntry(entry) && entry.source_type === PENALTY_REVOKE_SOURCE)
      .map((entry) => entry.source_id),
  )
  return ledger
    .filter((entry) => isPenaltyEntry(entry) && entry.source_type === PENALTY_SOURCE)
    .map((entry) => ({
      id: entry.id,
      presetId: String(entry.source_id || '').split(':')[1] || '',
      reason: String(entry.description || '').replace(PENALTY_PREFIX, ''),
      points: Math.abs(entry.points),
      created_at: entry.created_at,
      revoked: revoked.has(penaltyRevokeSource(entry.id)),
    }))
}

export function totalPenalized(ledger: PointsLedgerEntry[]): number {
  return Math.max(0, -computeBalance(ledger.filter(isPenaltyEntry)))
}
