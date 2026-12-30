import type { AssignmentFile } from '../types/models'

export async function saveAssignmentToLocalData(assignment: AssignmentFile): Promise<{ filename: string; path: string }> {
  let response: Response
  try {
    response = await fetch('/__kidpal/save-assignment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(assignment),
    })
  } catch {
    throw new Error('保存作业需要在本地开发服务中使用')
  }

  let payload: { ok?: boolean; filename?: string; path?: string; message?: string } = {}
  try {
    payload = (await response.json()) as typeof payload
  } catch {
    throw new Error('保存作业需要在本地开发服务中使用')
  }

  if (!response.ok || !payload.ok || !payload.filename || !payload.path) {
    throw new Error(payload.message || '保存作业失败')
  }
  return { filename: payload.filename, path: payload.path }
}
