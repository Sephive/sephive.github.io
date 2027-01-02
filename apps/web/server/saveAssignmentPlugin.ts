import { existsSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Plugin } from 'vite'
import { writeAssignmentFiles, writeConfigFile } from './saveAssignmentFile'

const webRoot = resolve(fileURLToPath(new URL('.', import.meta.url)), '..')
const repoRoot = resolve(webRoot, '../..')

function dataDirs() {
  const distDataDir = resolve(webRoot, 'dist/data')
  return {
    dataDir: resolve(repoRoot, 'data'),
    publicDataDir: resolve(webRoot, 'public/data'),
    distDataDir: existsSync(distDataDir) ? distDataDir : undefined,
  }
}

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

async function handleSaveAssignment(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, message: '只支持 POST 保存作业' })
    return
  }
  try {
    const raw = await readBody(req)
    const assignment = JSON.parse(raw) as unknown
    const result = writeAssignmentFiles({
      assignment,
      ...dataDirs(),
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

async function handleSaveConfig(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, message: '只支持 POST 保存配置' })
    return
  }
  try {
    const raw = await readBody(req)
    const body = JSON.parse(raw) as { kind?: unknown; data?: unknown }
    const result = writeConfigFile({
      kind: body.kind,
      data: body.data,
      ...dataDirs(),
    })
    sendJson(res, 200, {
      ok: true,
      kind: result.kind,
      path: result.path,
    })
  } catch (error) {
    sendJson(res, 400, {
      ok: false,
      message: error instanceof Error ? error.message : '保存配置失败',
    })
  }
}

export function saveAssignmentPlugin(): Plugin {
  return {
    name: 'kidpal-save-assignment',
    configureServer(server) {
      server.middlewares.use('/__kidpal/save-assignment', (req, res) => {
        void handleSaveAssignment(req, res)
      })
      server.middlewares.use('/__kidpal/save-config', (req, res) => {
        void handleSaveConfig(req, res)
      })
    },
    configurePreviewServer(server) {
      server.middlewares.use('/__kidpal/save-assignment', (req, res) => {
        void handleSaveAssignment(req, res)
      })
      server.middlewares.use('/__kidpal/save-config', (req, res) => {
        void handleSaveConfig(req, res)
      })
    },
  }
}
