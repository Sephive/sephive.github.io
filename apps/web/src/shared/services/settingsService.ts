import { db } from '../../db'
import type { ChildSettings } from '../types/models'
import { nowIso } from '../utils/datetime'

const DEFAULT_SETTINGS: ChildSettings = {
  nickname: '小朋友',
  firstUsedAt: '',
  dataVersion: 1,
  preferFocusMode: false,
  lastBackupAt: null,
}

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const record = await db.settings.get(key)
  return record ? (record.value as T) : fallback
}

export async function setSetting(key: string, value: unknown): Promise<void> {
  await db.settings.put({ key, value })
}

export async function loadChildSettings(): Promise<ChildSettings> {
  const nickname = await getSetting('nickname', DEFAULT_SETTINGS.nickname)
  const firstUsedAt = await getSetting('firstUsedAt', '')
  const dataVersion = await getSetting('dataVersion', 1)
  const preferFocusMode = await getSetting('preferFocusMode', false)
  const lastBackupAt = await getSetting<string | null>('lastBackupAt', null)
  if (!firstUsedAt) {
    const stamp = nowIso()
    await setSetting('firstUsedAt', stamp)
    await setSetting('dataVersion', 1)
    return { ...DEFAULT_SETTINGS, nickname, firstUsedAt: stamp, preferFocusMode, lastBackupAt }
  }
  return { nickname, firstUsedAt, dataVersion, preferFocusMode, lastBackupAt }
}

export async function saveNickname(nickname: string): Promise<void> {
  await setSetting('nickname', nickname.trim() || '小朋友')
}

export async function saveFocusPreference(preferFocusMode: boolean): Promise<void> {
  await setSetting('preferFocusMode', preferFocusMode)
}
