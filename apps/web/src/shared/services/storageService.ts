export async function getStorageStatus() {
  const persisted = navigator.storage?.persisted ? await navigator.storage.persisted() : false
  const estimate = navigator.storage?.estimate ? await navigator.storage.estimate() : { usage: 0, quota: 0 }
  if (navigator.storage?.persist) {
    try {
      await navigator.storage.persist()
    } catch {
      // Safari may ignore persist requests; local data still works.
    }
  }
  return {
    persisted,
    usage: estimate.usage || 0,
    quota: estimate.quota || 0,
  }
}

export function formatBytes(value: number): string {
  if (!value) return '未知'
  if (value < 1024) return `${value} B`
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`
  return `${(value / (1024 * 1024)).toFixed(1)} MB`
}
