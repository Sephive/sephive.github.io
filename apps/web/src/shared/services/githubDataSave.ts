import { GITHUB_BRANCH, githubContentsUrl } from './githubRepo'
import { getGithubToken } from './githubToken'

export function encodeGithubContent(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let binary = ''
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte)
  })
  return btoa(binary)
}

async function githubRequest(path: string, init: RequestInit): Promise<Response> {
  const token = getGithubToken()
  if (!token) {
    throw new Error('线上保存需要先在「写入说明」里填写 GitHub 令牌')
  }
  try {
    return await fetch(githubContentsUrl(path), {
      ...init,
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        ...(init.headers || {}),
      },
    })
  } catch {
    throw new Error('连接 GitHub 失败，请检查网络后重试')
  }
}

async function readError(response: Response, fallback: string): Promise<string> {
  try {
    const payload = (await response.json()) as { message?: string }
    if (response.status === 401 || response.status === 403) {
      return 'GitHub 令牌无效或没有写入权限'
    }
    return payload.message || fallback
  } catch {
    return fallback
  }
}

async function currentSha(path: string): Promise<string | undefined> {
  const response = await githubRequest(`${path}?ref=${GITHUB_BRANCH}`, { method: 'GET' })
  if (response.status === 404) return undefined
  if (!response.ok) throw new Error(await readError(response, '读取线上文件失败'))
  const payload = (await response.json()) as { sha?: string }
  return payload.sha
}

export async function saveJsonToGithub(path: string, data: unknown, message: string): Promise<void> {
  const body = `${JSON.stringify(data, null, 2)}\n`
  const put = async (sha?: string) => {
    const response = await githubRequest(path, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message,
        content: encodeGithubContent(body),
        branch: GITHUB_BRANCH,
        ...(sha ? { sha } : {}),
      }),
    })
    if (response.status === 409) return false
    if (!response.ok) throw new Error(await readError(response, '保存到线上失败'))
    return true
  }

  const sha = await currentSha(path)
  if (await put(sha)) return
  const latest = await currentSha(path)
  if (await put(latest)) return
  throw new Error('线上文件刚刚被更新，请再保存一次')
}
