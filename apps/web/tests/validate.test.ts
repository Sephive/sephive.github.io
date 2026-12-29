import { describe, expect, it } from 'vitest'
import { validateAssignment, validateBackup, validatePointsRules, validateRewards } from '../src/shared/utils/validate'

describe('JSON validation', () => {
  it('accepts a valid assignment file', () => {
    const file = validateAssignment({
      schema_version: 1,
      date: '2026-12-29',
      updated_at: '2026-12-29T08:00:00+08:00',
      items: [
        {
          id: 'task-20261229-math-001',
          title: '数学',
          subject: 'math',
          description: '练习',
          estimated_minutes: 30,
          points: 10,
          priority: 'normal',
          sort_order: 1,
          enabled: true,
        },
      ],
    }, '2026-12-29')
    expect(file.items).toHaveLength(1)
  })

  it('rejects duplicated task ids', () => {
    expect(() =>
      validateAssignment({
        schema_version: 1,
        date: '2026-12-29',
        items: [
          { id: 'a', title: '1', subject: 'math', estimated_minutes: 10, sort_order: 1 },
          { id: 'a', title: '2', subject: 'math', estimated_minutes: 10, sort_order: 2 },
        ],
      }),
    ).toThrow(/重复/)
  })

  it('validates points rules and rewards', () => {
    expect(validatePointsRules({
      schema_version: 1,
      normal_task_points: 10,
      priority_task_points: 20,
      daily_all_complete_points: 20,
      focus_reward_points: 5,
      focus_minutes: 25,
    }).focus_minutes).toBe(25)

    expect(validateRewards({
      schema_version: 1,
      items: [{ id: 'r1', name: '电影', points: 80, sort_order: 1 }],
    }).items[0].enabled).toBe(true)
  })

  it('rejects incomplete backups', () => {
    expect(() => validateBackup({ schema_version: 1 })).toThrow(/备份缺少/)
  })
})
