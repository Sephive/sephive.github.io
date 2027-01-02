import { afterEach, describe, expect, it, vi } from 'vitest'
import { encodeGithubContent, saveJsonToGithub } from '../src/shared/services/githubDataSave'
import { githubRawDataUrl, isGithubPagesHost } from '../src/shared/services/githubRepo'
import { clearGithubToken, setGithubToken } from '../src/shared/services/githubToken'
import { saveAssignmentToLocalData } from '../src/shared/services/localAssignmentSave'

afterEach(() => {
  clearGithubToken()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('github homework save', () => {
  it('encodes Chinese homework titles for the contents API', () => {
    const encoded = encodeGithubContent('每日计算')
    expect(encoded).toBe(btoa(String.fromCharCode(...new TextEncoder().encode('每日计算'))))
  })

  it('recognizes the GitHub Pages host', () => {
    expect(isGithubPagesHost('sephive.github.io')).toBe(true)
    expect(isGithubPagesHost('localhost')).toBe(false)
    expect(githubRawDataUrl('assignments/2027-01-02.json', false)).toBe(
      'https://raw.githubusercontent.com/Sephive/sephive.github.io/master/data/assignments/2027-01-02.json',
    )
  })

  it('creates a missing assignment file through the GitHub contents API', async () => {
    setGithubToken('test-token')
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (!init || init.method === 'GET') {
        expect(url).toContain('/contents/data/assignments/2027-01-02.json')
        return new Response('{}', { status: 404 })
      }
      const body = JSON.parse(String(init.body)) as { message: string; branch: string; content: string; sha?: string }
      expect(body.message).toBe('保存 2027-01-02 作业')
      expect(body.branch).toBe('master')
      expect(body.sha).toBeUndefined()
      expect(body.content).toBe(encodeGithubContent(`${JSON.stringify({ date: '2027-01-02' }, null, 2)}\n`))
      return new Response(JSON.stringify({ content: { path: 'data/assignments/2027-01-02.json' } }), { status: 201 })
    })
    vi.stubGlobal('fetch', fetchMock)

    await saveJsonToGithub('assignments/2027-01-02.json', { date: '2027-01-02' }, '保存 2027-01-02 作业')
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('falls back to GitHub when the local save endpoint is not available', async () => {
    setGithubToken('test-token')
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url.includes('/__kidpal/save-assignment')) {
        return new Response('<html>not found</html>', { status: 404 })
      }
      if (!init || init.method === 'GET') return new Response(JSON.stringify({ sha: 'abc123' }), { status: 200 })
      const body = JSON.parse(String(init.body)) as { sha?: string }
      expect(body.sha).toBe('abc123')
      return new Response(JSON.stringify({ content: {} }), { status: 200 })
    })
    vi.stubGlobal('fetch', fetchMock)

    const result = await saveAssignmentToLocalData({
      schema_version: 1,
      date: '2027-01-02',
      updated_at: '2027-01-02T00:00:00.000Z',
      items: [],
    })
    expect(result.mode).toBe('github')
    expect(result.path).toBe('data/assignments/2027-01-02.json')
  })
})
