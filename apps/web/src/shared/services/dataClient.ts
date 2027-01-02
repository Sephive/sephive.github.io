import type { AssignmentFile, PointsRulesFile, RewardsFile, SubjectsFile } from '../types/models'
import { DataValidationError, validateAssignment, validatePointsRules, validateRewards, validateSubjects } from '../utils/validate'
import { githubRawDataUrl, isGithubPagesHost } from './githubRepo'

export class DataFetchError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message)
    this.name = 'DataFetchError'
  }
}

export function dataUrl(path: string, bustCache = true): string {
  const base = import.meta.env.BASE_URL || '/'
  const url = `${base}data/${path}`.replace(/([^:]\/)\/+/g, '$1')
  if (!bustCache) return url
  const join = url.includes('?') ? '&' : '?'
  return `${url}${join}_=${Date.now()}`
}

async function fetchJsonUrl(url: string): Promise<unknown> {
  let response: Response
  try {
    response = await fetch(url, {
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
        'Cache-Control': 'no-cache',
        Pragma: 'no-cache',
      },
    })
  } catch {
    throw new DataFetchError('网络请求失败，请检查网络后重试')
  }
  if (response.status === 404) {
    throw new DataFetchError('未找到对应的数据文件', 404)
  }
  if (!response.ok) {
    throw new DataFetchError(`读取数据失败（${response.status}）`, response.status)
  }
  try {
    return await response.json()
  } catch {
    throw new DataValidationError('JSON 格式错误，无法解析')
  }
}

async function fetchJson(path: string): Promise<unknown> {
  if (isGithubPagesHost()) {
    try {
      return await fetchJsonUrl(githubRawDataUrl(path))
    } catch {
      // GitHub raw 暂时不可用时，再读 Pages 上已部署的副本。
    }
  }
  return fetchJsonUrl(dataUrl(path))
}

export async function fetchAssignment(date: string): Promise<AssignmentFile> {
  const payload = await fetchJson(`assignments/${date}.json`)
  return validateAssignment(payload, date)
}

export async function fetchSubjects(): Promise<SubjectsFile> {
  return validateSubjects(await fetchJson('subjects.json'))
}

export async function fetchPointsRules(): Promise<PointsRulesFile> {
  return validatePointsRules(await fetchJson('config/points-rules.json'))
}

export async function fetchRewards(): Promise<RewardsFile> {
  return validateRewards(await fetchJson('config/rewards.json'))
}

export async function fetchPublicCatalog() {
  const [subjects, pointsRules, rewards] = await Promise.all([
    fetchSubjects(),
    fetchPointsRules(),
    fetchRewards(),
  ])
  return { subjects, pointsRules, rewards }
}
