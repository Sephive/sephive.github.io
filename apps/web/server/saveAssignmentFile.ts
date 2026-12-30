import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { validateAssignment } from '../src/shared/utils/validate'
import type { AssignmentFile } from '../src/shared/types/models'

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export function assignmentFilename(date: string): string {
  if (!DATE_PATTERN.test(date)) {
    throw new Error('作业日期必须是 YYYY-MM-DD')
  }
  return `${date}.json`
}

export function writeAssignmentFiles(options: {
  assignment: unknown
  dataDir: string
  publicDataDir: string
}): { filename: string; assignment: AssignmentFile } {
  const assignment = validateAssignment(options.assignment)
  const filename = assignmentFilename(assignment.date)
  const payload = `${JSON.stringify(assignment, null, 2)}\n`
  const targets = [
    resolve(options.dataDir, 'assignments'),
    resolve(options.publicDataDir, 'assignments'),
  ]
  for (const dir of targets) {
    mkdirSync(dir, { recursive: true })
    writeFileSync(resolve(dir, filename), payload, 'utf8')
  }
  return { filename, assignment }
}
