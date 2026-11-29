export const SESSION_COOKIE = 'qrsa_session'
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 12

interface SessionPayload {
  sub: string
  iat: number
  exp: number
  jti: string
}

function getSecret() {
  const secret = process.env.SESSION_SECRET ?? process.env.QR_TOKEN_SECRET
  if (!secret || secret.length < 32) throw new Error('SESSION_SECRET must contain at least 32 characters')
  return secret
}

function encodeBase64Url(value: Uint8Array) {
  let binary = ''
  value.forEach(byte => { binary += String.fromCharCode(byte) })
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

function decodeBase64Url(value: string) {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/')
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=')
  const binary = atob(padded)
  return Uint8Array.from(binary, character => character.charCodeAt(0))
}

async function importKey() {
  return crypto.subtle.importKey('raw', new TextEncoder().encode(getSecret()), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify'])
}

export async function createSessionToken(userId: string) {
  const now = Math.floor(Date.now() / 1000)
  const payload: SessionPayload = { sub: userId, iat: now, exp: now + SESSION_MAX_AGE_SECONDS, jti: crypto.randomUUID() }
  const body = encodeBase64Url(new TextEncoder().encode(JSON.stringify(payload)))
  const signature = await crypto.subtle.sign('HMAC', await importKey(), new TextEncoder().encode(body))
  return {
    token: `${body}.${encodeBase64Url(new Uint8Array(signature))}`,
    sessionId: payload.jti,
    expiresAt: new Date(payload.exp * 1000),
  }
}

export async function verifySessionToken(token?: string | null): Promise<SessionPayload | null> {
  if (!token) return null
  try {
    const [body, signature, extra] = token.split('.')
    if (!body || !signature || extra) return null
    const valid = await crypto.subtle.verify('HMAC', await importKey(), decodeBase64Url(signature), new TextEncoder().encode(body))
    if (!valid) return null
    const payload = JSON.parse(new TextDecoder().decode(decodeBase64Url(body))) as SessionPayload
    const now = Math.floor(Date.now() / 1000)
    if (!payload.sub || !payload.jti || payload.iat > now + 60 || payload.exp <= now) return null
    return payload
  } catch {
    return null
  }
}

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  maxAge: SESSION_MAX_AGE_SECONDS,
  path: '/',
}
