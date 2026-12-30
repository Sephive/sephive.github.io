import { todayDate } from '../utils/datetime'

export const DAILY_QUOTE_FALLBACK = '今天也一起加油'
export const DAILY_QUOTE_CACHE_KEY = 'kidpal-daily-quote'
export const JINRISHICI_TOKEN_KEY = 'kidpal-jinrishici-token'

const JINRISHICI_TOKEN_URL = 'https://v2.jinrishici.com/token'
const JINRISHICI_SENTENCE_URL = 'https://v2.jinrishici.com/sentence'
const FALLBACK_QUOTE_URLS = [
  'https://v1.jinrishici.com/rensheng/lizhi.json',
  'https://v1.jinrishici.com/rensheng/dushu.json',
  'https://v1.jinrishici.com/siji.json',
]
const MAX_QUOTE_LENGTH = 28

export interface DailyQuote {
  date: string
  text: string
  author?: string
  title?: string
}

type Fetcher = typeof fetch

function readCache(today: string): DailyQuote | null {
  try {
    const raw = localStorage.getItem(DAILY_QUOTE_CACHE_KEY)
    if (!raw) return null
    const cached = JSON.parse(raw) as DailyQuote
    if (cached?.date === today && typeof cached.text === 'string' && cached.text.trim()) {
      return { ...cached, text: cached.text.trim() }
    }
  } catch {
    return null
  }
  return null
}

function writeCache(quote: DailyQuote) {
  localStorage.setItem(DAILY_QUOTE_CACHE_KEY, JSON.stringify(quote))
}

function normalizeText(value: unknown): string {
  return String(value || '')
    .replace(/\s+/g, '')
    .trim()
}

function isUsableQuote(text: string): boolean {
  return text.length >= 4 && text.length <= MAX_QUOTE_LENGTH
}

async function readJson(url: string, fetcher: Fetcher, headers?: HeadersInit) {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), 6000)
  try {
    const response = await fetcher(url, { cache: 'no-store', headers, signal: controller.signal })
    if (!response.ok) throw new Error('每日一句暂时不可用')
    return response.json()
  } finally {
    window.clearTimeout(timer)
  }
}

async function readToken(fetcher: Fetcher): Promise<string> {
  const cached = localStorage.getItem(JINRISHICI_TOKEN_KEY)
  if (cached) return cached
  const payload = await readJson(JINRISHICI_TOKEN_URL, fetcher)
  const token = String(payload?.data || '').trim()
  if (!token) throw new Error('今日诗词令牌获取失败')
  localStorage.setItem(JINRISHICI_TOKEN_KEY, token)
  return token
}

async function fetchJinrishiciQuote(today: string, fetcher: Fetcher): Promise<DailyQuote> {
  const token = await readToken(fetcher)
  const payload = await readJson(JINRISHICI_SENTENCE_URL, fetcher, { 'X-User-Token': token })
  const text = normalizeText(payload?.data?.content)
  if (payload?.status !== 'success' || !isUsableQuote(text)) {
    throw new Error('今日诗词内容不可用')
  }
  return {
    date: today,
    text,
    author: String(payload?.data?.origin?.author || '').trim() || undefined,
    title: String(payload?.data?.origin?.title || '').trim() || undefined,
  }
}

async function fetchClassicQuote(today: string, fetcher: Fetcher): Promise<DailyQuote> {
  const index = today.split('-').reduce((sum, part) => sum + Number(part), 0) % FALLBACK_QUOTE_URLS.length
  const payload = await readJson(FALLBACK_QUOTE_URLS[index], fetcher)
  const text = normalizeText(payload?.content)
  if (!isUsableQuote(text)) throw new Error('古诗词内容不可用')
  return {
    date: today,
    text,
    author: String(payload?.author || '').trim() || undefined,
    title: String(payload?.origin || '').trim() || undefined,
  }
}

export async function loadDailyQuote(today = todayDate(), fetcher: Fetcher = fetch): Promise<DailyQuote> {
  const cached = readCache(today)
  if (cached) return cached

  try {
    const quote = await fetchJinrishiciQuote(today, fetcher)
    writeCache(quote)
    return quote
  } catch {
    try {
      const quote = await fetchClassicQuote(today, fetcher)
      writeCache(quote)
      return quote
    } catch {
      return { date: today, text: DAILY_QUOTE_FALLBACK }
    }
  }
}
