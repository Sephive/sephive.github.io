import { describe, expect, it } from 'vitest'
import { friendLinks } from '../src/child/data/friendLinks'

describe('friend links', () => {
  it('includes the learning sites with https urls', () => {
    expect(friendLinks.map((item) => item.name)).toEqual(['互动课件', '知识图谱', '自然拼读'])
    expect(friendLinks.map((item) => item.url)).toEqual([
      'https://carsoncff.github.io/VibeLearn/',
      'https://math.pansgo.com/',
      'https://phonics.lipeaks.cloud',
    ])
    expect(friendLinks.every((item) => item.url.startsWith('https://'))).toBe(true)
  })
})
