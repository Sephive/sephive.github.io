import { db } from '../../db'
import { CASUAL_GAME_REWARD_ID, CASUAL_PLAY_SECONDS, casualGameById } from '../../child/data/casualGames'
import type { PlaySession } from '../types/models'
import { nowIso } from '../utils/datetime'
import { createId } from '../utils/ids'

export class PlaySessionError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'PlaySessionError'
  }
}

export function remainingPlaySeconds(session: PlaySession, now = Date.now()): number {
  if (session.status === 'ended') return 0
  if (!session.started_at) return session.duration_seconds
  const started = Date.parse(session.started_at)
  if (!Number.isFinite(started)) return 0
  const elapsed = Math.floor((now - started) / 1000)
  return Math.max(0, session.duration_seconds - elapsed)
}

export function isPlaySessionOpen(session: PlaySession, now = Date.now()): boolean {
  return session.status !== 'ended' && remainingPlaySeconds(session, now) > 0
}

async function expireIfNeeded(session: PlaySession, now = Date.now()): Promise<PlaySession> {
  if (session.status === 'ended' || remainingPlaySeconds(session, now) > 0) return session
  const ended: PlaySession = {
    ...session,
    status: 'ended',
    ended_at: session.ended_at || nowIso(),
  }
  await db.playSessions.put(ended)
  return ended
}

export async function getOpenPlaySession(now = Date.now()): Promise<PlaySession | null> {
  const rows = await db.playSessions.orderBy('created_at').reverse().toArray()
  for (const row of rows) {
    const current = await expireIfNeeded(row, now)
    if (isPlaySessionOpen(current, now)) return current
  }
  return null
}

export async function createPlaySession(redemptionId: string): Promise<PlaySession> {
  const open = await getOpenPlaySession()
  if (open) {
    throw new PlaySessionError('还有一次休闲游戏没结束，先玩完再兑换')
  }
  const session: PlaySession = {
    id: createId('play'),
    redemption_id: redemptionId,
    status: 'ready',
    game_id: null,
    started_at: null,
    ended_at: null,
    duration_seconds: CASUAL_PLAY_SECONDS,
    created_at: nowIso(),
  }
  await db.playSessions.add(session)
  return session
}

export async function startPlaySession(gameId: string, now = Date.now()): Promise<PlaySession> {
  if (!casualGameById(gameId)) {
    throw new PlaySessionError('没有找到这个游戏')
  }
  const session = await getOpenPlaySession(now)
  if (!session) {
    throw new PlaySessionError('请先用积分兑换 5 分钟休闲游戏')
  }
  const next: PlaySession = {
    ...session,
    status: 'playing',
    game_id: gameId,
    started_at: session.started_at || new Date(now).toISOString(),
  }
  await db.playSessions.put(next)
  return next
}

export async function endPlaySession(now = Date.now()): Promise<PlaySession | null> {
  const session = await getOpenPlaySession(now)
  if (!session) return null
  const ended: PlaySession = {
    ...session,
    status: 'ended',
    ended_at: new Date(now).toISOString(),
  }
  await db.playSessions.put(ended)
  return ended
}

export function isCasualGameReward(rewardId: string): boolean {
  return rewardId === CASUAL_GAME_REWARD_ID
}
