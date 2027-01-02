export const GITHUB_REPO = 'Sephive/sephive.github.io'
export const GITHUB_BRANCH = 'master'

export function isGithubPagesHost(hostname = globalThis.location?.hostname || ''): boolean {
  return hostname === 'sephive.github.io' || hostname.endsWith('.github.io')
}

export function githubRawDataUrl(path: string, bustCache = true): string {
  const url = `https://raw.githubusercontent.com/${GITHUB_REPO}/${GITHUB_BRANCH}/data/${path}`
  if (!bustCache) return url
  return `${url}?_=${Date.now()}`
}

export function githubContentsUrl(path: string): string {
  return `https://api.github.com/repos/${GITHUB_REPO}/contents/data/${path}`
}
