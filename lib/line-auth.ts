import type { LineProfile } from './types'

const CHANNEL_ID = process.env.NEXT_PUBLIC_LINE_CHANNEL_ID!
const CHANNEL_SECRET = process.env.LINE_CHANNEL_SECRET!
const APP_URL = process.env.NEXT_PUBLIC_APP_URL!

export function getLineOAuthURL(state: string): string {
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: CHANNEL_ID,
    redirect_uri: `${APP_URL}/api/auth/callback`,
    state,
    scope: 'profile openid',
  })
  return `https://access.line.me/oauth2/v2.1/authorize?${params}`
}

export async function exchangeCodeForToken(code: string): Promise<string> {
  const res = await fetch('https://api.line.me/oauth2/v2.1/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: `${APP_URL}/api/auth/callback`,
      client_id: CHANNEL_ID,
      client_secret: CHANNEL_SECRET,
    }),
  })
  if (!res.ok) throw new Error('Failed to exchange code')
  const data = await res.json()
  return data.access_token
}

export async function getLineProfile(accessToken: string): Promise<LineProfile> {
  const res = await fetch('https://api.line.me/v2/profile', {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (!res.ok) throw new Error('Failed to get profile')
  const data = await res.json()
  return {
    userId: data.userId,
    displayName: data.displayName,
    pictureUrl: data.pictureUrl,
  }
}

// LIFF: used client-side when inside LINE app
export function isLIFFEnvironment(): boolean {
  if (typeof window === 'undefined') return false
  return window.location.href.includes('liff.line.me') ||
    document.referrer.includes('line.me') ||
    navigator.userAgent.includes('Line/')
}
