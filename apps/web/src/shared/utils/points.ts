import type { AssignmentItem, PointsLedgerEntry, PointsRulesFile } from '../types/models'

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
