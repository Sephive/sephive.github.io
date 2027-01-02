import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { assignmentFilename, writeAssignmentFiles, writeConfigFile } from '../server/saveAssignmentFile'

const dirs: string[] = []

afterEach(() => {
  while (dirs.length) {
    const dir = dirs.pop()
    if (dir) rmSync(dir, { recursive: true, force: true })
  }
})

describe('local assignment save', () => {
  it('writes YYYY-MM-DD.json into data and public data folders', () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'kidpal-data-'))
    const publicDataDir = mkdtempSync(join(tmpdir(), 'kidpal-public-'))
    dirs.push(dataDir, publicDataDir)

    const result = writeAssignmentFiles({
      dataDir,
      publicDataDir,
      assignment: {
        schema_version: 1,
        date: '2026-12-30',
        updated_at: '2026-12-30T07:00:00.000Z',
        items: [
          {
            id: 'task-1',
            title: '口算',
            subject: 'math',
            description: '',
            estimated_minutes: 15,
            points: 10,
            priority: 'normal',
            sort_order: 1,
            enabled: true,
          },
        ],
      },
    })

    expect(result.filename).toBe('2026-12-30.json')
    expect(assignmentFilename('2026-12-30')).toBe('2026-12-30.json')
    const saved = JSON.parse(readFileSync(join(dataDir, 'assignments', '2026-12-30.json'), 'utf8'))
    const published = JSON.parse(readFileSync(join(publicDataDir, 'assignments', '2026-12-30.json'), 'utf8'))
    expect(saved.items[0].title).toBe('口算')
    expect(published.date).toBe('2026-12-30')
  })

  it('rejects invalid dates', () => {
    expect(() => assignmentFilename('../2026-12-30')).toThrow(/YYYY-MM-DD/)
  })

  it('writes subject, points and reward config files', () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'kidpal-data-'))
    const publicDataDir = mkdtempSync(join(tmpdir(), 'kidpal-public-'))
    dirs.push(dataDir, publicDataDir)

    const subjects = writeConfigFile({
      kind: 'subjects',
      dataDir,
      publicDataDir,
      data: {
        schema_version: 1,
        updated_at: '2026-12-30T07:00:00.000Z',
        items: [{ id: 'math', name: '数学', icon: '🔢', sort_order: 1, enabled: true }],
      },
    })
    const rules = writeConfigFile({
      kind: 'points-rules',
      dataDir,
      publicDataDir,
      data: {
        schema_version: 1,
        updated_at: '2026-12-30T07:00:00.000Z',
        normal_task_points: 5,
        priority_task_points: 10,
        daily_all_complete_points: 20,
        focus_reward_points: 5,
        focus_minutes: 25,
      },
    })
    const rewards = writeConfigFile({
      kind: 'rewards',
      dataDir,
      publicDataDir,
      data: {
        schema_version: 1,
        updated_at: '2026-12-30T07:00:00.000Z',
        items: [{
          id: 'reward-book',
          name: '选一本书',
          description: '',
          category: 'family',
          points: 30,
          enabled: true,
          sort_order: 1,
        }],
      },
    })

    expect(subjects.path).toBe('data/subjects.json')
    expect(rules.path).toBe('data/config/points-rules.json')
    expect(rewards.path).toBe('data/config/rewards.json')
    expect(JSON.parse(readFileSync(join(dataDir, 'subjects.json'), 'utf8')).items[0].name).toBe('数学')
    expect(JSON.parse(readFileSync(join(publicDataDir, 'config', 'points-rules.json'), 'utf8')).normal_task_points).toBe(5)
    expect(JSON.parse(readFileSync(join(dataDir, 'config', 'rewards.json'), 'utf8')).items[0].name).toBe('选一本书')
  })

  it('rejects unknown config kinds', () => {
    expect(() => writeConfigFile({
      kind: '../subjects',
      data: {},
      dataDir: tmpdir(),
      publicDataDir: tmpdir(),
    })).toThrow(/学科、积分规则或奖励/)
  })
})
