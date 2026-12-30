import { describe, expect, it } from 'vitest'
import router from '../src/router'

describe('routes', () => {
  it('exposes child and parent entries', () => {
    const paths = router.getRoutes().map((route) => route.path)
    expect(paths).toContain('/child')
    expect(paths).toContain('/child/scores')
    expect(paths).toContain('/child/play')
    expect(paths).toContain('/child/play/:gameId')
    expect(paths).toContain('/parent')
    expect(paths.some((path) => path.includes('/kidpal/kidpal'))).toBe(false)
  })
})
