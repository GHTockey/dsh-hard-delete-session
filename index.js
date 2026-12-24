import { promises as fs } from 'node:fs'
import path from 'node:path'

const ROUTE = '/api/plugins/hard-delete-session/delete'
const OUTPUTS_ROUTE = '/api/plugins/hard-delete-session/outputs'
const MAX_BODY_BYTES = 8192
const MAX_DELETE_BODY_BYTES = 32 * 1024 * 1024
const SESSION_LOG_FILE = /^session(?:\.v\d+)?\.jsonl(?:\.zstd)?$/
const SAFE_SESSION_ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/
const EFFECT_META = Symbol.for('cordis.effect')

const STATUS_BY_CODE = {
  invalid_session_id: 400,
  invalid_json: 400,
  payload_too_large: 413,
  session_active: 409,
  session_not_found: 404,
  unsupported_storage: 501,
  delete_failed: 500,
  forbidden: 403,
  method_not_allowed: 405,
  internal_error: 500,
}

export const inject = [
  'webServer',
  'sessionPersistence',
  'sessionQuery',
  'sessions',
  'agents',
  'workspaceRegistry',
  'storageDomain',
]

function failure(code, message) {
  return { ok: false, error: { code, message } }
}

function requestFailure(code, message) {
  return Object.assign(new Error(message), { code })
}

function sendJson(res, status, value, extraHeaders = {}) {
  const body = JSON.stringify(value)
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('Content-Length', Buffer.byteLength(body))
  for (const [name, headerValue] of Object.entries(extraHeaders)) {
    res.setHeader(name, headerValue)
  }
  res.end(body)
}

async function readJson(req, maxBytes = MAX_BODY_BYTES) {
  let size = 0
  const chunks = []
  for await (const chunk of req) {
    size += chunk.length
    if (size > maxBytes) throw requestFailure('payload_too_large', 'Request body is too large.')
    chunks.push(chunk)
  }
  if (size === 0) throw requestFailure('invalid_json', 'Request body is empty.')
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw requestFailure('invalid_json', 'Request body is not valid JSON.')
  }
}

function isSafeSessionId(value) {
  return typeof value === 'string'
    && SAFE_SESSION_ID.test(value)
    && value !== '.'
    && value !== '..'
}

async function removeSessionLog(ctx, sessionId, snapshot) {
  const location = snapshot.location
  if (location === undefined) {
    throw requestFailure(
      'unsupported_storage',
      'The session has no on-disk log file this plugin can remove.',
    )
  }
  if (location.kind !== 'jsonl' || typeof location.path !== 'string' || !path.isAbsolute(location.path)) {
    throw requestFailure(
      'unsupported_storage',
      'Only sessions stored as per-session JSONL files can be permanently deleted.',
    )
  }
  if (!SESSION_LOG_FILE.test(path.basename(location.path))) {
    throw requestFailure('unsupported_storage', 'The resolved session artifact is not a session log file.')
  }

  const realFile = await fs.realpath(location.path)
  const realDir = await fs.realpath(path.dirname(realFile))
  if (path.dirname(realFile) !== realDir) {
    throw requestFailure('delete_failed', 'The session artifact is not inside its session directory.')
  }
  const fileStat = await fs.stat(realFile)
  if (!fileStat.isFile()) {
    throw requestFailure('delete_failed', 'The session artifact is not a regular file.')
  }
  const parentDir = path.dirname(realDir)
  if (parentDir === realDir || path.dirname(parentDir) === parentDir) {
    throw requestFailure('delete_failed', 'Refusing to remove an unsafe session directory.')
  }

  // The persistence backend owns one directory per session. Removing that
  // directory erases the current generation and every retained older one.
  await fs.rm(realDir, { recursive: true, force: true })
  try {
    await fs.stat(realDir)
    throw requestFailure('delete_failed', 'The session directory still exists after removal.')
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error
  }
  ctx.logger?.info?.(`hard-delete-session: removed session directory for ${sessionId}`)
}

async function cleanupSessionRecords(ctx, sessionId) {
  const warnings = []

  for (const workspace of ctx.workspaceRegistry.list()) {
    try {
      await workspace.detachSession(sessionId)
    } catch (error) {
      warnings.push(`workspace detach failed: ${error instanceof Error ? error.message : String(error)}`)
    }
  }
  try {
    await ctx.workspaceRegistry.unarchiveSession(sessionId)
  } catch (error) {
    warnings.push(`unarchive failed: ${error instanceof Error ? error.message : String(error)}`)
  }
  try {
    await ctx.workspaceRegistry.unpinSession(sessionId)
  } catch (error) {
    warnings.push(`unpin failed: ${error instanceof Error ? error.message : String(error)}`)
  }

  try {
    const domain = ctx.storageDomain.get('session_projcache')
    if (domain !== undefined) {
      await domain.table('sessions').delete(sessionId)
    }
  } catch (error) {
    warnings.push(`projection cache cleanup failed: ${error instanceof Error ? error.message : String(error)}`)
  }

  return warnings
}

function normalizeFileKey(filePath) {
  const resolved = path.resolve(filePath)
  return process.platform === 'win32' ? resolved.toLowerCase() : resolved
}

function normalizeDeleteFiles(value) {
  if (!Array.isArray(value)) return []
  const seen = new Set()
  const requested = []
  for (const item of value) {
    if (typeof item !== 'string' || item.length === 0 || item.length > 4096 || item.includes('\0')) continue
    const key = normalizeFileKey(item)
    if (seen.has(key)) continue
    seen.add(key)
    requested.push({ key, path: item })
    if (requested.length >= 5000) break
  }
  return requested
}

/**
 * Collect the files this session explicitly delivered through DSH's present
 * tool (`deliverables/presented`). Only existing regular files are returned,
 * deduplicated by resolved path, in first-delivery order.
 */
async function collectSessionOutputs(ctx, sessionId) {
  const snapshot = await ctx.sessionQuery.readSession(sessionId)
  const events = Array.isArray(snapshot?.events) ? snapshot.events : []
  const ownStart = Number.isInteger(snapshot?.inheritedEventCount) ? snapshot.inheritedEventCount : 0
  let cwd = typeof snapshot?.session?.cwd === 'string' && snapshot.session.cwd.length > 0
    ? snapshot.session.cwd
    : undefined
  const byKey = new Map()

  for (let index = 0; index < events.length; index += 1) {
    const event = events[index]
    if (event?.type === 'workspace-root/change') {
      if (typeof event.data?.cwd === 'string' && event.data.host === undefined) cwd = event.data.cwd
      continue
    }
    if (index < ownStart || event?.type !== 'deliverables/presented' || !Array.isArray(event.data?.files)) continue
    for (const presented of event.data.files) {
      const rawPath = typeof presented?.path === 'string' ? presented.path.trim() : ''
      if (rawPath.length === 0 || rawPath.includes('\0')) continue
      let resolved
      try {
        resolved = path.isAbsolute(rawPath)
          ? path.normalize(rawPath)
          : (cwd === undefined ? undefined : path.resolve(cwd, rawPath))
      } catch {
        continue
      }
      if (resolved === undefined) continue
      const key = normalizeFileKey(resolved)
      const description = typeof presented.description === 'string' && presented.description.trim().length > 0
        ? presented.description.trim()
        : undefined
      const previous = byKey.get(key)
      byKey.set(key, { path: resolved, description: description ?? previous?.description })
    }
  }

  const files = []
  for (const entry of byKey.values()) {
    try {
      const info = await fs.lstat(entry.path)
      if (!info.isFile()) continue
      files.push({
        path: entry.path,
        name: path.basename(entry.path),
        ...(entry.description === undefined ? {} : { description: entry.description }),
        size: info.size,
      })
    } catch {
      // Missing or inaccessible files are not offered for deletion.
    }
  }
  return files
}

async function planOutputDeletion(ctx, sessionId, requestedFiles) {
  const plan = { files: [], failedFiles: [] }
  if (requestedFiles.length === 0) return plan

  let outputs
  try {
    outputs = await collectSessionOutputs(ctx, sessionId)
  } catch (error) {
    ctx.logger?.warn?.(`hard-delete-session: could not re-read outputs for ${sessionId}: ${String(error)}`)
    for (const requested of requestedFiles) {
      plan.failedFiles.push({
        path: requested.path,
        message: 'Could not re-read the session output files before deletion.',
      })
    }
    return plan
  }

  // Re-derive the allowed paths on the Host. The client only chooses a subset
  // of these recorded deliverables; it cannot nominate arbitrary files.
  const allowed = new Map(outputs.map(file => [normalizeFileKey(file.path), file]))
  for (const requested of requestedFiles) {
    const file = allowed.get(requested.key)
    if (file !== undefined) plan.files.push(file)
  }
  return plan
}

async function executeOutputPlan(ctx, sessionId, plan) {
  const result = {
    deletedFiles: [],
    failedFiles: [...plan.failedFiles],
  }
  for (const file of plan.files) {
    try {
      const info = await fs.lstat(file.path)
      if (!info.isFile()) throw new Error('Not a regular file.')
      await fs.unlink(file.path)
      result.deletedFiles.push(file.path)
    } catch (error) {
      if (error?.code === 'ENOENT') continue
      result.failedFiles.push({
        path: file.path,
        message: error instanceof Error ? error.message : String(error),
      })
    }
  }
  if (result.deletedFiles.length > 0) {
    ctx.logger?.info?.(`hard-delete-session: removed ${result.deletedFiles.length} output file(s) for ${sessionId}`)
  }
  return result
}

/**
 * DSH exposes no public dispose operation for an already published live Agent.
 * Agent Loop owns each live lifecycle as the labeled Cordis effect
 * `agentLoop.lifecycle(<session id>)` on the Session Controller fiber. Invoking
 * that effect's own disposer runs the normal teardown: cancel and drain the
 * driver, unwind the Agent scope, close the Session data handle, detach both
 * registries, and emit the paired disposal events.
 */
function findLifecycleDisposers(ctx, sessionId) {
  const label = `agentLoop.lifecycle(${sessionId})`
  const disposers = []
  const registry = ctx.registry
  if (registry === undefined || typeof registry.values !== 'function') return disposers
  for (const runtime of registry.values()) {
    const fibers = runtime?.fibers
    if (fibers === undefined || typeof fibers[Symbol.iterator] !== 'function') continue
    for (const fiber of fibers) {
      if (fiber === undefined || fiber.uid === null) continue
      const disposables = fiber._disposables
      if (disposables === undefined || typeof disposables[Symbol.iterator] !== 'function') continue
      for (const disposable of [...disposables]) {
        const meta = disposable?.[EFFECT_META]
        if (meta?.label === label && typeof disposable === 'function') disposers.push(disposable)
      }
    }
  }
  return disposers
}

async function disposeLiveSession(ctx, sessionId) {
  const disposers = findLifecycleDisposers(ctx, sessionId)
  if (disposers.length === 0) {
    throw requestFailure('delete_failed', 'The live session lifecycle could not be located for teardown.')
  }
  for (const dispose of disposers) {
    await dispose()
  }
  if (ctx.agents.get(sessionId) !== undefined || ctx.sessions.get(sessionId) !== undefined) {
    throw requestFailure('delete_failed', 'The session is still loaded after live teardown.')
  }
  ctx.logger?.info?.(`hard-delete-session: disposed live agent and session for ${sessionId}`)
}

async function hardDeleteSession(ctx, rawSessionId, force = false, requestedOutputs = []) {
  if (!isSafeSessionId(rawSessionId)) {
    return failure('invalid_session_id', 'The session id is not valid.')
  }
  const sessionId = rawSessionId
  const wasLive = ctx.agents.get(sessionId) !== undefined || ctx.sessions.get(sessionId) !== undefined

  if (wasLive && !force) {
    return failure(
      'session_active',
      'The session is live in DSH. Confirm permanent deletion to stop and unload it first.',
    )
  }
  if (wasLive) {
    try {
      await disposeLiveSession(ctx, sessionId)
    } catch (error) {
      if (error?.code !== undefined && STATUS_BY_CODE[error.code] !== undefined) {
        return failure(error.code, error.message)
      }
      ctx.logger?.warn?.(`hard-delete-session: live teardown failed for ${sessionId}: ${String(error)}`)
      return failure('delete_failed', 'The live session could not be stopped and unloaded for deletion.')
    }
  }

  let snapshot
  try {
    snapshot = await ctx.sessionPersistence.stat(sessionId)
  } catch (error) {
    ctx.logger?.warn?.(`hard-delete-session: stat failed for ${sessionId}: ${String(error)}`)
    return failure('delete_failed', 'The session could not be inspected before deletion.')
  }
  if (snapshot === undefined) {
    if (!wasLive) return failure('session_not_found', 'The session does not exist or was already deleted.')
  } else if (snapshot.header.id !== sessionId) {
    return failure('delete_failed', 'The stored session header does not match the requested session.')
  }

  const outputPlan = await planOutputDeletion(ctx, sessionId, requestedOutputs)

  if (snapshot !== undefined) {
    try {
      await removeSessionLog(ctx, sessionId, snapshot)
    } catch (error) {
      if (error?.code !== undefined && STATUS_BY_CODE[error.code] !== undefined) {
        return failure(error.code, error.message)
      }
      ctx.logger?.warn?.(`hard-delete-session: removal failed for ${sessionId}: ${String(error)}`)
      return failure('delete_failed', 'The session log could not be permanently removed.')
    }
  }
  // Only unlink selected outputs after the session log has been removed, so a
  // failed session deletion never reports a failure after already erasing
  // output files the user was told were still pending.
  const outputResult = await executeOutputPlan(ctx, sessionId, outputPlan)
  const warnings = await cleanupSessionRecords(ctx, sessionId)

  try {
    ctx.emit('api-session/removed', sessionId)
  } catch (error) {
    warnings.push(`client notification failed: ${error instanceof Error ? error.message : String(error)}`)
  }
  if (warnings.length > 0) {
    ctx.logger?.warn?.(`hard-delete-session: cleanup warnings for ${sessionId}: ${warnings.join('; ')}`)
  }
  return {
    ok: true,
    sessionId,
    wasLive,
    deletedFiles: outputResult.deletedFiles,
    failedFiles: outputResult.failedFiles,
    warnings,
  }
}

export function apply(ctx) {
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: OUTPUTS_ROUTE,
    handler: async (req, res, peer) => {
      if (req.method !== 'POST') {
        sendJson(res, 405, failure('method_not_allowed', 'Use POST.'), { Allow: 'POST' })
        return
      }
      if (peer === undefined || peer.principal?.kind !== 'owner') {
        sendJson(res, 403, failure('forbidden', 'Only an authenticated local owner may list session outputs.'))
        return
      }
      try {
        const body = await readJson(req)
        if (body === null || typeof body !== 'object' || Array.isArray(body)) {
          throw requestFailure('invalid_json', 'Request body must be a JSON object.')
        }
        if (!isSafeSessionId(body.sessionId)) {
          sendJson(res, 400, failure('invalid_session_id', 'The session id is not valid.'))
          return
        }
        try {
          const files = await collectSessionOutputs(ctx, body.sessionId)
          sendJson(res, 200, { ok: true, sessionId: body.sessionId, files })
        } catch (error) {
          ctx.logger?.warn?.(`hard-delete-session: output discovery unavailable for ${body.sessionId}: ${String(error)}`)
          sendJson(res, 200, { ok: true, sessionId: body.sessionId, files: [], warning: 'unavailable' })
        }
      } catch (error) {
        if (error?.code !== undefined && STATUS_BY_CODE[error.code] !== undefined) {
          sendJson(res, STATUS_BY_CODE[error.code], failure(error.code, error.message))
          return
        }
        ctx.logger?.warn?.(`hard-delete-session: outputs request failed: ${error instanceof Error ? error.stack ?? error.message : String(error)}`)
        sendJson(res, 500, failure('internal_error', 'The session output files could not be listed.'))
      }
    },
  }), 'hard-delete-session.outputs-route')

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: ROUTE,
    handler: async (req, res, peer) => {
      if (req.method !== 'POST') {
        sendJson(res, 405, failure('method_not_allowed', 'Use POST.'), { Allow: 'POST' })
        return
      }
      if (peer === undefined || peer.principal?.kind !== 'owner') {
        sendJson(res, 403, failure('forbidden', 'Only an authenticated local owner may delete sessions.'))
        return
      }

      try {
        const body = await readJson(req, MAX_DELETE_BODY_BYTES)
        if (body === null || typeof body !== 'object' || Array.isArray(body)) {
          throw requestFailure('invalid_json', 'Request body must be a JSON object.')
        }
        const result = await hardDeleteSession(
          ctx,
          body.sessionId,
          body.force === true,
          normalizeDeleteFiles(body.deleteFiles),
        )
        const status = result.ok ? 200 : (STATUS_BY_CODE[result.error.code] ?? 500)
        sendJson(res, status, result)
      } catch (error) {
        if (error?.code !== undefined && STATUS_BY_CODE[error.code] !== undefined) {
          sendJson(res, STATUS_BY_CODE[error.code], failure(error.code, error.message))
          return
        }
        ctx.logger?.warn?.(`hard-delete-session: request failed: ${error instanceof Error ? error.stack ?? error.message : String(error)}`)
        sendJson(res, 500, failure('internal_error', 'The session could not be permanently deleted.'))
      }
    },
  }), 'hard-delete-session.route')
}
