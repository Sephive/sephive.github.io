import type { AssignmentFile, PointsRulesFile, RewardsFile, SubjectsFile } from '../types/models'
import { saveJsonToGithub } from './githubDataSave'

export type SaveMode = 'local' | 'github'

export type SaveResult = {
  path: string
  mode: SaveMode
  filename?: string
}

async function postLocalSave(url: string, body: unknown): Promise<SaveResult | null> {
  let response: Response
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  } catch {
    return null
  }

  const text = await response.text()
  let payload: { ok?: boolean; filename?: string; path?: string; message?: string } = {}
  try {
    payload = JSON.parse(text) as typeof payload
  } catch {
    return null
  }

  if (!response.ok || !payload.ok || !payload.path) {
    throw new Error(payload.message || '保存失败')
  }
  return { filename: payload.filename, path: payload.path, mode: 'local' }
}

export async function saveAssignmentToLocalData(assignment: AssignmentFile): Promise<SaveResult> {
  const local = await postLocalSave('/__kidpal/save-assignment', assignment)
  if (local?.filename) return local
  const path = `assignments/${assignment.date}.json`
  await saveJsonToGithub(path, assignment, `保存 ${assignment.date} 作业`)
  return { filename: `${assignment.date}.json`, path: `data/${path}`, mode: 'github' }
}

export async function saveConfigToLocalData(
  kind: 'subjects' | 'points-rules' | 'rewards',
  data: SubjectsFile | PointsRulesFile | RewardsFile,
): Promise<SaveResult> {
  const local = await postLocalSave('/__kidpal/save-config', { kind, data })
  if (local) return local
  const path = kind === 'subjects' ? 'subjects.json' : `config/${kind}.json`
  const label = kind === 'subjects' ? '学科' : kind === 'points-rules' ? '积分规则' : '奖励'
  await saveJsonToGithub(path, data, `保存${label}配置`)
  return { path: `data/${path}`, mode: 'github' }
}

export function saveNotice(result: SaveResult): string {
  if (result.mode === 'github') return `已保存到线上 ${result.path}，孩子端刷新后即可看到`
  return `已写入 ${result.path}，孩子端刷新后即可看到`
}
