import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { assignmentFilename, writeAssignmentFiles } from '../server/saveAssignmentFile'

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
})
