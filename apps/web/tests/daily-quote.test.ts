import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  DAILY_QUOTE_CACHE_KEY,
  DAILY_QUOTE_FALLBACK,
  JINRISHICI_TOKEN_KEY,
  loadDailyQuote,
} from '../src/shared/services/dailyQuoteService'

function jsonResponse(payload: unknown, ok = true) {
  return {
    ok,
    json: async () => payload,
  } as Response
}

describe('daily quote', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('reuses the cached quote on the same day', async () => {
    localStorage.setItem(
      DAILY_QUOTE_CACHE_KEY,
      JSON.stringify({ date: '2026-12-30', text: '一日不读书，胸臆无佳想。', author: '萧抡谓' }),
    )
    const fetcher = vi.fn()
    const quote = await loadDailyQuote('2026-12-30', fetcher)
    expect(quote.text).toBe('一日不读书，胸臆无佳想。')
    expect(fetcher).not.toHaveBeenCalled()
  })

  it('loads a jinrishici sentence and caches it for the day', async () => {
    const fetcher = vi.fn(async (url: string) => {
      if (String(url).includes('/token')) return jsonResponse({ status: 'success', data: 'token-1' })
      return jsonResponse({
        status: 'success',
        data: {
          content: '穷且益坚，不坠青云之志。',
          origin: { author: '王勃', title: '滕王阁序' },
        },
      })
    })

    const quote = await loadDailyQuote('2026-12-30', fetcher as unknown as typeof fetch)
    expect(quote).toMatchObject({
      date: '2026-12-30',
      text: '穷且益坚，不坠青云之志。',
      author: '王勃',
      title: '滕王阁序',
    })
    expect(localStorage.getItem(JINRISHICI_TOKEN_KEY)).toBe('token-1')
    expect(JSON.parse(localStorage.getItem(DAILY_QUOTE_CACHE_KEY) || '{}').text).toBe('穷且益坚，不坠青云之志。')
  })

  it('falls back to the classic poetry api when jinrishici fails', async () => {
    const fetcher = vi.fn(async (url: string) => {
      if (String(url).includes('v2.jinrishici.com')) throw new Error('offline')
      return jsonResponse({ content: '一日不读书，胸臆无佳想。', author: '萧抡谓', origin: '读书有所见作' })
    })

    const quote = await loadDailyQuote('2026-12-30', fetcher as unknown as typeof fetch)
    expect(quote.text).toBe('一日不读书，胸臆无佳想。')
    expect(quote.author).toBe('萧抡谓')
  })

  it('keeps the original encouragement when both services fail', async () => {
    const fetcher = vi.fn(async () => {
      throw new Error('offline')
    })
    const quote = await loadDailyQuote('2026-12-30', fetcher as unknown as typeof fetch)
    expect(quote.text).toBe(DAILY_QUOTE_FALLBACK)
    expect(localStorage.getItem(DAILY_QUOTE_CACHE_KEY)).toBeNull()
  })
})
