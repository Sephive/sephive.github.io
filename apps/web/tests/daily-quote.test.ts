import { beforeEach, describe, expect, it } from 'vitest'
import { dailyQuotes } from '../src/shared/data/dailyQuotes'
import {
  DAILY_QUOTE_CACHE_KEY,
  DAILY_QUOTE_FALLBACK,
  loadDailyQuote,
  pickDailyQuote,
} from '../src/shared/services/dailyQuoteService'

describe('daily quote', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('only includes essay lines and study habits', () => {
    expect(dailyQuotes.length).toBeGreaterThan(10)
    expect(dailyQuotes.every((item) => item.kind === 'essay' || item.kind === 'habit')).toBe(true)
    expect(dailyQuotes.some((item) => item.kind === 'essay')).toBe(true)
    expect(dailyQuotes.some((item) => item.kind === 'habit')).toBe(true)
    expect(dailyQuotes.every((item) => item.text.trim().length >= 4)).toBe(true)
  })

  it('picks the same local quote for the same day', () => {
    const first = pickDailyQuote('2026-12-30')
    const second = pickDailyQuote('2026-12-30')
    expect(first).toEqual(second)
    expect(first.text).not.toBe(DAILY_QUOTE_FALLBACK)
    expect(['作文金句', '学习习惯']).toContain(first.title)
  })

  it('reuses the cached quote on the same day', async () => {
    localStorage.setItem(
      DAILY_QUOTE_CACHE_KEY,
      JSON.stringify({ date: '2026-12-30', text: '读题两遍再动笔，少走冤枉路。', kind: 'habit' }),
    )
    const quote = await loadDailyQuote('2026-12-30')
    expect(quote.text).toBe('读题两遍再动笔，少走冤枉路。')
    expect(quote.title).toBe('学习习惯')
  })

  it('ignores old poetry cache and loads a local quote', async () => {
    localStorage.setItem(
      DAILY_QUOTE_CACHE_KEY,
      JSON.stringify({ date: '2026-12-30', text: '穷且益坚，不坠青云之志。', author: '王勃' }),
    )
    const quote = await loadDailyQuote('2026-12-30')
    expect(quote.text).not.toBe('穷且益坚，不坠青云之志。')
    expect(['essay', 'habit']).toContain(quote.kind)
  })
})
