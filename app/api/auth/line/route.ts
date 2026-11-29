import { NextResponse } from 'next/server'
import { getLineOAuthURL } from '@/lib/line-auth'
import crypto from 'crypto'

export async function GET() {
  const state = crypto.randomBytes(16).toString('hex')
  const url = getLineOAuthURL(state)

  const response = NextResponse.redirect(url)
  response.cookies.set('line_oauth_state', state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 300,
    path: '/',
  })
  return response
}
