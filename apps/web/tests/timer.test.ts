import { describe, expect, it } from 'vitest'
import { endSession, pauseSession, resumeSession, sessionElapsedSeconds } from '../src/shared/utils/timer'
import type { LearningSession } from '../src/shared/types/models'

function baseSession(): LearningSession {
  return {
    id: 's1',
    task_id: 't1',
    assignment_date: '2026-12-29',
    started_at: '2026-12-29T08:00:00.000Z',
    ended_at: null,
    paused_at: null,
    running_since: '2026-12-29T08:00:00.000Z',
    duration_seconds: 0,
    status: 'running',
    focus_mode: false,
    created_at: '2026-12-29T08:00:00.000Z',
  }
}

describe('timer', () => {
  it('uses timestamps instead of interval ticks', () => {
    const session = baseSession()
    const now = Date.parse('2026-12-29T08:00:25.000Z')
    expect(sessionElapsedSeconds(session, now)).toBe(25)
  })

  it('does not count paused time', () => {
    const paused = pauseSession(baseSession(), new Date('2026-12-29T08:00:10.000Z'))
    expect(paused.duration_seconds).toBe(10)
    expect(sessionElapsedSeconds(paused, Date.parse('2026-12-29T08:05:00.000Z'))).toBe(10)
    const resumed = resumeSession(paused, new Date('2026-12-29T08:05:00.000Z'))
    expect(sessionElapsedSeconds(resumed, Date.parse('2026-12-29T08:05:07.000Z'))).toBe(17)
  })

  it('closes a session with accumulated duration', () => {
    const ended = endSession(baseSession(), new Date('2026-12-29T08:01:00.000Z'))
    expect(ended.status).toBe('ended')
    expect(ended.duration_seconds).toBe(60)
  })
})
