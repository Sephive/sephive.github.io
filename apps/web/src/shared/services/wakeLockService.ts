let sentinel: WakeLockSentinel | null = null

export function wakeLockSupported() {
  return typeof navigator !== 'undefined' && Boolean(navigator.wakeLock)
}

export async function requestStudyWakeLock() {
  if (!wakeLockSupported() || !navigator.wakeLock) return false
  if (sentinel && !sentinel.released) return true
  try {
    sentinel = await navigator.wakeLock.request('screen')
    sentinel.addEventListener('release', () => {
      sentinel = null
    })
    return true
  } catch {
    sentinel = null
    return false
  }
}

export async function releaseStudyWakeLock() {
  if (!sentinel) return
  try {
    await sentinel.release()
  } catch {
    // Safari may already have released the lock.
  } finally {
    sentinel = null
  }
}
