export function createId(prefix: string): string {
  const random = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`
  return `${prefix}-${random}`
}

export function createTaskId(date: string, subject: string, sequence: number): string {
  const compact = date.replaceAll('-', '')
  return `task-${compact}-${subject}-${String(sequence).padStart(3, '0')}`
}

export function nextSubjectSequence(taskIds: string[], date: string, subject: string): number {
  const prefix = `task-${date.replaceAll('-', '')}-${subject}-`
  const used = taskIds
    .filter((id) => id.startsWith(prefix))
    .map((id) => Number(id.slice(prefix.length)))
    .filter((value) => Number.isFinite(value))
  return (used.length ? Math.max(...used) : 0) + 1
}

export function progressId(date: string, taskId: string): string {
  return `${date}::${taskId}`
}

export function taskCompletionSource(date: string, taskId: string): string {
  return `task-completion:${date}:${taskId}`
}

export function dailyCompletionSource(date: string): string {
  return `daily-completion:${date}`
}

export function focusRewardSource(sessionId: string): string {
  return `focus-reward:${sessionId}`
}

export function redemptionSource(redemptionId: string): string {
  return `reward-redemption:${redemptionId}`
}

const CUSTOM_TASK_PREFIX = 'custom-task-'

export function createCustomTaskId(): string {
  return createId(CUSTOM_TASK_PREFIX.slice(0, -1))
}

export function isCustomTask(taskId: string): boolean {
  return taskId.startsWith(CUSTOM_TASK_PREFIX)
}

export function penaltySource(presetId: string, penaltyId: string): string {
  return `penalty:${presetId}:${penaltyId}`
}

export function penaltyRevokeSource(ledgerId: string): string {
  return `penalty-revoke:${ledgerId}`
}
