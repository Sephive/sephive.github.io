import { db } from '../../db'
import type { ExamScore } from '../types/models'
import { nowIso } from '../utils/datetime'
import { createId } from '../utils/ids'
import { validateExamScore } from '../utils/validate'

export class ExamScoreError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ExamScoreError'
  }
}

export interface ExamScoreInput {
  exam_date: string
  subject: string
  title: string
  score: number
  full_score: number
  note?: string
}

export interface ExamScoreStats {
  count: number
  averagePercent: number
  bestPercent: number
  latest: ExamScore | null
}

export interface TrendPoint {
  id: string
  exam_date: string
  title: string
  subject: string
  percent: number
  score: number
  full_score: number
}

export interface SubjectScoreBar {
  subject: string
  latestPercent: number
  averagePercent: number
  count: number
}

export function scorePercent(score: number, fullScore: number): number {
  if (fullScore <= 0) return 0
  return Math.round((score / fullScore) * 1000) / 10
}

function sortScores(rows: ExamScore[]): ExamScore[] {
  return rows.slice().sort((a, b) => {
    if (a.exam_date === b.exam_date) return a.created_at.localeCompare(b.created_at)
    return a.exam_date.localeCompare(b.exam_date)
  })
}

export async function listExamScores(): Promise<ExamScore[]> {
  return sortScores(await db.examScores.toArray()).reverse()
}

export async function saveExamScore(input: ExamScoreInput, existingId?: string): Promise<ExamScore> {
  const now = nowIso()
  const current = existingId ? await db.examScores.get(existingId) : undefined
  if (existingId && !current) throw new ExamScoreError('找不到这条成绩记录')
  const record = validateExamScore({
    id: current?.id || createId('exam'),
    exam_date: input.exam_date,
    subject: input.subject,
    title: input.title.trim(),
    score: Number(input.score),
    full_score: Number(input.full_score),
    note: input.note?.trim() || '',
    created_at: current?.created_at || now,
    updated_at: now,
  })
  await db.examScores.put(record)
  return record
}

export async function deleteExamScore(id: string): Promise<void> {
  await db.examScores.delete(id)
}

export function summarizeExamScores(rows: ExamScore[]): ExamScoreStats {
  if (!rows.length) {
    return { count: 0, averagePercent: 0, bestPercent: 0, latest: null }
  }
  const percents = rows.map((row) => scorePercent(row.score, row.full_score))
  const chronological = sortScores(rows)
  return {
    count: rows.length,
    averagePercent: Math.round((percents.reduce((sum, value) => sum + value, 0) / percents.length) * 10) / 10,
    bestPercent: Math.max(...percents),
    latest: chronological[chronological.length - 1] || null,
  }
}

export function buildTrendPoints(rows: ExamScore[], subject = 'all'): TrendPoint[] {
  return sortScores(rows)
    .filter((row) => subject === 'all' || row.subject === subject)
    .map((row) => ({
      id: row.id,
      exam_date: row.exam_date,
      title: row.title,
      subject: row.subject,
      percent: scorePercent(row.score, row.full_score),
      score: row.score,
      full_score: row.full_score,
    }))
}

export function buildSubjectBars(rows: ExamScore[], subjectIds: string[]): SubjectScoreBar[] {
  return subjectIds
    .map((subject) => {
      const items = sortScores(rows.filter((row) => row.subject === subject))
      if (!items.length) return null
      const percents = items.map((row) => scorePercent(row.score, row.full_score))
      const latest = items[items.length - 1]
      return {
        subject,
        latestPercent: scorePercent(latest.score, latest.full_score),
        averagePercent: Math.round((percents.reduce((sum, value) => sum + value, 0) / percents.length) * 10) / 10,
        count: items.length,
      }
    })
    .filter((item): item is SubjectScoreBar => Boolean(item))
}
