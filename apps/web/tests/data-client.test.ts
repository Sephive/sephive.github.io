import { describe, expect, it } from 'vitest'
import { dataUrl } from '../src/shared/services/dataClient'

describe('data url freshness', () => {
  it('adds a cache-busting query so GitHub Pages CDN cannot keep serving a 10-minute JSON cache', () => {
    const first = dataUrl('assignments/2026-12-29.json')
    const second = dataUrl('assignments/2026-12-29.json')
    expect(first).toMatch(/\/data\/assignments\/2026-12-29\.json\?_=\d+$/)
    expect(second).toMatch(/\/data\/assignments\/2026-12-29\.json\?_=\d+$/)
    expect(dataUrl('assignments/2026-12-29.json', false)).toBe('/data/assignments/2026-12-29.json')
  })
})
