import crypto from 'crypto'

const SECRET = process.env.QR_TOKEN_SECRET!

export function generateToken(sessionId: string, stationId: string, intervalSeconds: number): {
  token: string
  expiresAt: Date
} {
  const expiresAt = new Date(Date.now() + intervalSeconds * 1000)
  const exp = Math.floor(expiresAt.getTime() / 1000)
  const payload = `${sessionId}:${stationId}:${exp}`
  const sig = crypto.createHmac('sha256', SECRET).update(payload).digest('hex').slice(0, 32)
  return { token: `${payload}.${sig}`, expiresAt }
}

export function verifyToken(token: string): {
  valid: boolean
  expired: boolean
  sessionId?: string
  stationId?: string
} {
  try {
    const lastDot = token.lastIndexOf('.')
    const payload = token.slice(0, lastDot)
    const sig = token.slice(lastDot + 1)

    const expectedSig = crypto.createHmac('sha256', SECRET).update(payload).digest('hex').slice(0, 32)
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) {
      return { valid: false, expired: false }
    }

    const parts = payload.split(':')
    const exp = parseInt(parts[2])
    const now = Math.floor(Date.now() / 1000)

    if (now > exp) {
      return { valid: true, expired: true, sessionId: parts[0], stationId: parts[1] }
    }

    return { valid: true, expired: false, sessionId: parts[0], stationId: parts[1] }
  } catch {
    return { valid: false, expired: false }
  }
}
