export function createId(prefix: string): string {
  const random = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`
  return `${prefix}-${random}`
}

export function createTaskId(date: string, subject: string, sequence: number): string {
  const compact = date.replaceAll('-', '')
  return `task-${compact}-${subject}-${String(sequence).padStart(3, '0')}`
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
