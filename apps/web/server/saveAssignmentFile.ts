import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import {
  validateAssignment,
  validatePointsRules,
  validateRewards,
  validateSubjects,
} from '../src/shared/utils/validate'
import type { AssignmentFile, PointsRulesFile, RewardsFile, SubjectsFile } from '../src/shared/types/models'

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export type ConfigKind = 'subjects' | 'points-rules' | 'rewards'

export function assignmentFilename(date: string): string {
  if (!DATE_PATTERN.test(date)) {
    throw new Error('作业日期必须是 YYYY-MM-DD')
  }
  return `${date}.json`
}

function writeJsonCopies(relativePath: string, payload: string, roots: string[]) {
  for (const root of roots) {
    if (!root) continue
    const file = resolve(root, relativePath)
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, payload, 'utf8')
  }
}

function dataRoots(options: { dataDir: string; publicDataDir: string; distDataDir?: string }) {
  const roots = [options.dataDir, options.publicDataDir]
  if (options.distDataDir && existsSync(options.distDataDir)) roots.push(options.distDataDir)
  return roots
}

export function writeAssignmentFiles(options: {
  assignment: unknown
  dataDir: string
  publicDataDir: string
  distDataDir?: string
}): { filename: string; assignment: AssignmentFile } {
  const assignment = validateAssignment(options.assignment)
  const filename = assignmentFilename(assignment.date)
  const payload = `${JSON.stringify(assignment, null, 2)}\n`
  writeJsonCopies(`assignments/${filename}`, payload, dataRoots(options))
  return { filename, assignment }
}

export function writeConfigFile(options: {
  kind: unknown
  data: unknown
  dataDir: string
  publicDataDir: string
  distDataDir?: string
}): { kind: ConfigKind; path: string; data: SubjectsFile | PointsRulesFile | RewardsFile } {
  if (options.kind !== 'subjects' && options.kind !== 'points-rules' && options.kind !== 'rewards') {
    throw new Error('只能保存学科、积分规则或奖励配置')
  }
  const kind = options.kind
  const data =
    kind === 'subjects'
      ? validateSubjects(options.data)
      : kind === 'points-rules'
        ? validatePointsRules(options.data)
        : validateRewards(options.data)
  const relativePath = kind === 'subjects' ? 'subjects.json' : `config/${kind}.json`
  writeJsonCopies(relativePath, `${JSON.stringify(data, null, 2)}\n`, dataRoots(options))
  return { kind, path: `data/${relativePath}`, data }
}
