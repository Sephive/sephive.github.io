import { todayDate } from '../utils/datetime'
import {
  DAILY_QUOTE_KIND_LABEL,
  dailyQuotes,
  type DailyQuoteKind,
} from '../data/dailyQuotes'

export const DAILY_QUOTE_FALLBACK = '今天也一起加油'
export const DAILY_QUOTE_CACHE_KEY = 'kidpal-daily-quote'

export interface DailyQuote {
  date: string
  text: string
  kind?: DailyQuoteKind
  title?: string
}

function readCache(today: string): DailyQuote | null {
  try {
    const raw = localStorage.getItem(DAILY_QUOTE_CACHE_KEY)
    if (!raw) return null
    const cached = JSON.parse(raw) as DailyQuote
    if (
      cached?.date === today &&
      typeof cached.text === 'string' &&
      cached.text.trim() &&
      (cached.kind === 'essay' || cached.kind === 'habit')
    ) {
      return {
        date: today,
        text: cached.text.trim(),
        kind: cached.kind,
        title: DAILY_QUOTE_KIND_LABEL[cached.kind],
      }
    }
  } catch {
    return null
  }
  return null
}

function writeCache(quote: DailyQuote) {
  localStorage.setItem(DAILY_QUOTE_CACHE_KEY, JSON.stringify(quote))
}

function dayIndex(today: string, length: number): number {
  const [year, month, day] = today.split('-').map(Number)
  if (!year || !month || !day || length <= 0) return 0
  const utcDay = Math.floor(Date.UTC(year, month - 1, day) / 86_400_000)
  return ((utcDay % length) + length) % length
}

export function pickDailyQuote(today = todayDate()): DailyQuote {
  if (dailyQuotes.length === 0) {
    return { date: today, text: DAILY_QUOTE_FALLBACK, title: '每日一句' }
  }
  const item = dailyQuotes[dayIndex(today, dailyQuotes.length)]
  return {
    date: today,
    text: item.text,
    kind: item.kind,
    title: DAILY_QUOTE_KIND_LABEL[item.kind],
  }
}

export async function loadDailyQuote(today = todayDate()): Promise<DailyQuote> {
  const cached = readCache(today)
  if (cached) return cached
  const quote = pickDailyQuote(today)
  writeCache(quote)
  return quote
}
