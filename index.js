import { promises as fs } from 'node:fs'
import path from 'node:path'

const ROUTE = '/api/plugins/hard-delete-session/delete'
const MAX_BODY_BYTES = 8192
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

async function readJson(req) {
  let size = 0
  const chunks = []
  for await (const chunk of req) {
    size += chunk.length
    if (size > MAX_BODY_BYTES) throw requestFailure('payload_too_large', 'Request body is too large.')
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

async function hardDeleteSession(ctx, rawSessionId, force = false) {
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
  const warnings = await cleanupSessionRecords(ctx, sessionId)

  try {
    ctx.emit('api-session/removed', sessionId)
  } catch (error) {
    warnings.push(`client notification failed: ${error instanceof Error ? error.message : String(error)}`)
  }
  if (warnings.length > 0) {
    ctx.logger?.warn?.(`hard-delete-session: cleanup warnings for ${sessionId}: ${warnings.join('; ')}`)
  }
  return { ok: true, sessionId, wasLive, warnings }
}

export function apply(ctx) {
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
        const body = await readJson(req)
        if (body === null || typeof body !== 'object' || Array.isArray(body)) {
          throw requestFailure('invalid_json', 'Request body must be a JSON object.')
        }
        const result = await hardDeleteSession(ctx, body.sessionId, body.force === true)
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
