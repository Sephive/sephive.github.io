import type { IncomingMessage, ServerResponse } from 'node:http'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Plugin } from 'vite'
import { writeAssignmentFiles } from './saveAssignmentFile'

const webRoot = resolve(fileURLToPath(new URL('.', import.meta.url)), '..')
const repoRoot = resolve(webRoot, '../..')

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolveBody, reject) => {
    const chunks: Buffer[] = []
    req.on('data', (chunk) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)))
    req.on('end', () => resolveBody(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

function sendJson(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(body))
}

async function handleSave(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, message: '只支持 POST 保存作业' })
    return
  }
  try {
    const raw = await readBody(req)
    const assignment = JSON.parse(raw) as unknown
    const result = writeAssignmentFiles({
      assignment,
      dataDir: resolve(repoRoot, 'data'),
      publicDataDir: resolve(webRoot, 'public/data'),
    })
    sendJson(res, 200, {
      ok: true,
      filename: result.filename,
      path: `data/assignments/${result.filename}`,
    })
  } catch (error) {
    sendJson(res, 400, {
      ok: false,
      message: error instanceof Error ? error.message : '保存作业失败',
    })
  }
}

export function saveAssignmentPlugin(): Plugin {
  return {
    name: 'kidpal-save-assignment',
    configureServer(server) {
      server.middlewares.use('/__kidpal/save-assignment', (req, res) => {
        void handleSave(req, res)
      })
    },
    configurePreviewServer(server) {
      server.middlewares.use('/__kidpal/save-assignment', (req, res) => {
        void handleSave(req, res)
      })
    },
  }
}
