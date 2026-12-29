import type { LearningSession } from '../types/models'

export function sessionElapsedSeconds(session: LearningSession, now = Date.now()): number {
  const accumulated = Math.max(0, session.duration_seconds || 0)
  if (session.status !== 'running' || !session.running_since) return accumulated
  const started = Date.parse(session.running_since)
  if (Number.isNaN(started)) return accumulated
  return accumulated + Math.max(0, Math.floor((now - started) / 1000))
}

export function pauseSession(session: LearningSession, now = new Date()): LearningSession {
  if (session.status !== 'running') return session
  return {
    ...session,
    duration_seconds: sessionElapsedSeconds(session, now.getTime()),
    paused_at: now.toISOString(),
    running_since: null,
    status: 'paused',
  }
}

export function resumeSession(session: LearningSession, now = new Date()): LearningSession {
  if (session.status !== 'paused') return session
  return {
    ...session,
    paused_at: null,
    running_since: now.toISOString(),
    status: 'running',
  }
}

export function endSession(session: LearningSession, now = new Date()): LearningSession {
  const paused = session.status === 'running' ? pauseSession(session, now) : session
  return {
    ...paused,
    ended_at: now.toISOString(),
    paused_at: paused.paused_at,
    running_since: null,
    status: 'ended',
  }
}
