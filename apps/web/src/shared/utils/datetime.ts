export function pad(value: number): string {
  return String(value).padStart(2, '0')
}

export function todayDate(now = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export function formatShortDate(date: string): string {
  const [, month, day] = date.split('-').map(Number)
  return `${month}月${day}日 ${formatDisplayDate(date).slice(-3)}`
}

export function daysBetween(from: string, to: string): number {
  const [fy, fm, fd] = from.split('-').map(Number)
  const [ty, tm, td] = to.split('-').map(Number)
  return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86_400_000)
}

export function shiftDate(date: string, days: number): string {
  const [year, month, day] = date.split('-').map(Number)
  const next = new Date(year, month - 1, day + days)
  return todayDate(next)
}

export function formatDisplayDate(date: string): string {
  const [year, month, day] = date.split('-').map(Number)
  const value = new Date(year, month - 1, day)
  const week = ['日', '一', '二', '三', '四', '五', '六'][value.getDay()]
  return `${year}年${month}月${day}日 星期${week}`
}

export function formatDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds))
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const rest = seconds % 60
  if (hours > 0) return `${hours}小时${minutes}分`
  if (minutes > 0) return `${minutes}分${pad(rest)}秒`
  return `${rest}秒`
}

export function formatClock(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds))
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const rest = seconds % 60
  if (hours > 0) return `${pad(hours)}:${pad(minutes)}:${pad(rest)}`
  return `${pad(minutes)}:${pad(rest)}`
}

export function nowIso(now = new Date()): string {
  return now.toISOString()
}

export function startOfWeek(date: string): string {
  const [year, month, day] = date.split('-').map(Number)
  const value = new Date(year, month - 1, day)
  const weekday = value.getDay() || 7
  value.setDate(value.getDate() - weekday + 1)
  return todayDate(value)
}

export function eachDate(from: string, to: string): string[] {
  const dates: string[] = []
  let cursor = from
  while (cursor <= to) {
    dates.push(cursor)
    cursor = shiftDate(cursor, 1)
  }
  return dates
}

export function localDateOf(iso: string): string {
  const value = new Date(iso)
  return Number.isNaN(value.getTime()) ? iso.slice(0, 10) : todayDate(value)
}

export function formatDateTime(iso: string): string {
  const value = new Date(iso)
  if (Number.isNaN(value.getTime())) return iso.slice(0, 16).replace('T', ' ')
  return `${todayDate(value)} ${pad(value.getHours())}:${pad(value.getMinutes())}`
}
