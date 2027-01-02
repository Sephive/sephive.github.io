const TOKEN_KEY = 'kidpal-github-token'

export function getGithubToken(): string {
  return localStorage.getItem(TOKEN_KEY)?.trim() || ''
}

export function setGithubToken(token: string): void {
  const value = token.trim()
  if (!value) {
    localStorage.removeItem(TOKEN_KEY)
    return
  }
  localStorage.setItem(TOKEN_KEY, value)
}

export function clearGithubToken(): void {
  localStorage.removeItem(TOKEN_KEY)
}

export function hasGithubToken(): boolean {
  return Boolean(getGithubToken())
}
