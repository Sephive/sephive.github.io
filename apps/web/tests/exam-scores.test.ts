import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../src/db'
import {
  buildSubjectBars,
  buildTrendPoints,
  listExamScores,
  saveExamScore,
  scorePercent,
  summarizeExamScores,
} from '../src/shared/services/examScoreService'
import { exportBackup, importBackup } from '../src/shared/services/backupService'

beforeEach(async () => {
  await db.delete()
  await db.open()
})

describe('exam scores', () => {
  it('stores scores locally and builds chart data', async () => {
    await saveExamScore({
      exam_date: '2026-12-01',
      subject: 'math',
      title: '单元测验',
      score: 86,
      full_score: 100,
    })
    await saveExamScore({
      exam_date: '2026-12-20',
      subject: 'math',
      title: '期末练习',
      score: 45,
      full_score: 50,
    })
    await saveExamScore({
      exam_date: '2026-12-18',
      subject: 'chinese',
      title: '阅读检测',
      score: 92,
      full_score: 100,
    })

    const rows = await listExamScores()
    expect(rows).toHaveLength(3)
    expect(scorePercent(45, 50)).toBe(90)
    expect(summarizeExamScores(rows).bestPercent).toBe(92)
    expect(buildTrendPoints(rows, 'math').map((item) => item.percent)).toEqual([86, 90])
    expect(buildSubjectBars(rows, ['chinese', 'math'])).toEqual([
      { subject: 'chinese', latestPercent: 92, averagePercent: 92, count: 1 },
      { subject: 'math', latestPercent: 90, averagePercent: 88, count: 2 },
    ])
  })

  it('rejects scores above the full mark', async () => {
    await expect(saveExamScore({
      exam_date: '2026-12-29',
      subject: 'english',
      title: '听写',
      score: 21,
      full_score: 20,
    })).rejects.toThrow(/满分/)
  })

  it('includes exam scores in backup export and import', async () => {
    await saveExamScore({
      exam_date: '2026-12-29',
      subject: 'reading',
      title: '阅读小测',
      score: 18,
      full_score: 20,
    })
    const backup = await exportBackup()
    expect(backup.examScores).toHaveLength(1)
    await db.examScores.clear()
    await importBackup(backup, 'replace')
    expect(await db.examScores.count()).toBe(1)
  })
})
