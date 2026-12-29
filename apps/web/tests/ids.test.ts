import { describe, expect, it } from 'vitest'
import { createTaskId, nextSubjectSequence } from '../src/shared/utils/ids'

describe('task ids', () => {
  it('increments sequence within the same subject and date', () => {
    const ids = [
      createTaskId('2026-12-29', 'math', 1),
      createTaskId('2026-12-29', 'chinese', 1),
      createTaskId('2026-12-29', 'math', 3),
    ]
    expect(nextSubjectSequence(ids, '2026-12-29', 'math')).toBe(4)
    expect(nextSubjectSequence(ids, '2026-12-29', 'english')).toBe(1)
  })
})
