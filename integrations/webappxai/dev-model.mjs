import { createHash } from 'node:crypto'
import { constants } from 'node:fs'
import { open, readFile, realpath } from 'node:fs/promises'
import { isAbsolute, join, relative, sep } from 'node:path'
import { loadEnv } from 'vite'
import { PILOT_REVISION, releaseForRevision, servePilotAsset } from './functions/contracts.mjs'

const research = JSON.parse(await readFile(new URL('../../src/webappxai/local-research-pin.json', import.meta.url), 'utf8'))
const project = 'demo-systemx'
const loopbackAddresses = new Set(['127.0.0.1', '::ffff:127.0.0.1', '::1'])

function validClaims(token) {
  try {
    const [header, payload, signature, extra] = token.split('.')
    if (extra !== undefined || signature !== '' || !payload) return null
    if (JSON.parse(Buffer.from(header, 'base64url')).alg !== 'none') return null
    const claims = JSON.parse(Buffer.from(payload, 'base64url'))
    const now = Math.floor(Date.now() / 1000)
    if (claims.aud !== project || claims.iss !== `https://securetoken.google.com/${project}` ||
        typeof claims.sub !== 'string' || !claims.sub || !Number.isSafeInteger(claims.exp) ||
        claims.exp <= now || !Number.isSafeInteger(claims.auth_time) || claims.auth_time > now + 60 ||
        !claims.firebase?.sign_in_provider || claims.firebase.sign_in_provider === 'anonymous' ||
        claims.firebase.tenant) return null
    return claims
  } catch {
    return null
  }
}

export function createLocalAuthorizer(env) {
  const port = Number(env.VITE_FIREBASE_AUTH_EMULATOR_PORT)
  const enabled = env.VITE_SYSTEMX_LOCAL_SESSION === 'true' && env.VITE_FIREBASE_USE_EMULATORS === 'true' &&
    env.VITE_FIREBASE_EMULATOR_HOST === '127.0.0.1' && Number.isInteger(port) && port > 0 && port <= 65535 &&
    (!env.VITE_FIREBASE_PROJECT_ID || env.VITE_FIREBASE_PROJECT_ID === project)
  return async token => {
    if (!enabled) throw new Error('Start the supervised local session')
    const claims = validClaims(token)
    if (!claims) return false
    const url = `http://127.0.0.1:${port}/identitytoolkit.googleapis.com/v1/accounts:lookup?key=systemx-local-api-key`
    const result = await fetch(url, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: token }),
      redirect: 'error', signal: AbortSignal.timeout(5000),
    })
    if (result.status >= 500) throw new Error('Local Auth is unavailable')
    if (!result.ok) return false
    const { users } = await result.json()
    const user = users?.[0]
    return users?.length === 1 && user.localId === claims.sub && !user.disabled &&
      (!user.validSince || claims.auth_time >= Number(user.validSince))
  }
}

function within(root, child) {
  const rel = relative(root, child)
  return !rel || (rel !== '..' && !rel.startsWith('..' + sep) && !isAbsolute(rel))
}

export function createLocalReader(activeDirectory, servedDirectories, previousDirectory) {
  return async (name, revision = PILOT_REVISION) => {
    const { assets } = releaseForRevision(revision)
    const directory = revision === PILOT_REVISION ? activeDirectory : previousDirectory
    return readPrivateAsset(directory, servedDirectories, name, Object.hasOwn(assets, name) ? assets[name] : null)
  }
}

async function readPrivateAsset(directory, servedDirectories, name, asset) {
  if (!asset || !directory || !isAbsolute(directory)) {
    throw new Error('Missing private release')
  }
  const location = await realpath(directory)
  for (const root of servedDirectories) {
    if (within(await realpath(root), location)) throw new Error('Use an external private directory')
  }
  const file = join(location, name)
  if (await realpath(file) !== file) throw new Error('Private release must use regular files')
  const handle = await open(file, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0))
  try {
    const size = asset.bytes
    const stat = await handle.stat()
    if (!stat.isFile() || stat.size !== size) throw new Error('Wrong release size')
    const bytes = Buffer.alloc(size)
    let offset = 0
    while (offset < size) {
      const { bytesRead } = await handle.read(bytes, offset, size - offset, offset)
      if (!bytesRead) throw new Error('Incomplete release')
      offset += bytesRead
    }
    if ((await handle.stat()).size !== size) throw new Error('Release changed')
    return bytes
  } finally {
    await handle.close()
  }
}

export function webappxaiModelPlugin() {
  return {
    name: 'webappxai-private-pilot',
    apply: 'serve',
    configureServer(server) {
      const config = server.config
      const settings = loadEnv(config.mode, config.envDir || config.root, 'WEBAPPXAI_')
      const authorize = createLocalAuthorizer(config.env)
      const served = [config.root, ...config.server.fs.allow]
      if (config.publicDir) served.push(config.publicDir)
      const read = createLocalReader(settings.WEBAPPXAI_MODEL_DIR, served, settings.WEBAPPXAI_PREVIOUS_MODEL_DIR)
      const signedInResearch = config.env.VITE_WEBAPPXAI_LOCAL_RESEARCH === 'signed-in'
      const localResearch = config.env.VITE_WEBAPPXAI_LOCAL_RESEARCH === 'true' || signedInResearch
      const prefix = '/api/webappxai/' + research.revision + '/'
      server.middlewares.use(async (request, response, next) => {
        const worker = request.url === '/webappxai/research-worker.js'
        if (!worker && !/^\/api\/webappxai(?:[/?]|$)/.test(request.url ?? '')) return next()
        const local = config.env.VITE_SYSTEMX_LOCAL_SESSION === 'true' &&
          config.server.host === '127.0.0.1' &&
          loopbackAddresses.has(request.socket.remoteAddress) &&
          /^127\.0\.0\.1:\d+$/.test(request.headers.host ?? '') &&
          request.headers['sec-fetch-site'] === 'same-origin'
        const guest = request.headers['x-webappxai-local-guest'] === '1'
        if (worker || request.url?.startsWith(prefix)) {
          const name = worker ? 'research-worker.js' : request.url.slice(prefix.length)
          const asset = Object.hasOwn(research.assets, name) ? research.assets[name] : null
          const allowed = localResearch && local && (worker
            ? request.headers['sec-fetch-dest'] === 'worker'
            : (signedInResearch || guest) && name !== 'research-worker.js')
          response.setHeader('Cache-Control', 'no-store')
          if (!allowed || !asset || request.method !== 'GET') {
            response.statusCode = 404
            return response.end()
          }
          try {
            if (signedInResearch && !worker) {
              const token = /^Bearer ([A-Za-z0-9._-]{1,8192})$/.exec(request.headers.authorization ?? '')?.[1]
              if (!token || !(await authorize(token))) {
                response.statusCode = 401
                return response.end()
              }
            }
            const bytes = await readPrivateAsset(settings.WEBAPPXAI_RESEARCH_DIR, served, name, asset)
            if (createHash('sha256').update(bytes).digest('hex') !== asset.sha256) throw new Error('Wrong asset hash')
            if (worker) response.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'none'; worker-src 'none'")
            response.setHeader('X-Content-Type-Options', 'nosniff')
            response.setHeader('Content-Type', worker ? 'text/javascript' : name.endsWith('.json') ? 'application/json' : 'application/octet-stream')
            response.setHeader('Content-Length', bytes.length)
            return response.end(bytes)
          } catch {
            response.statusCode = 404
            return response.end()
          }
        }
        const allowGuest = !localResearch && local && guest && Object.keys(releaseForRevision(PILOT_REVISION).assets).some(
          name => request.url === `/api/webappxai/${PILOT_REVISION}/${name}`,
        )
        return servePilotAsset(request, response, {
          authorize: token => loopbackAddresses.has(request.socket.remoteAddress) && authorize(token),
          read,
          allowGuest,
        })
      })
    },
  }
}
