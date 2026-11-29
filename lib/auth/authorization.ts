import type { NextRequest } from 'next/server'
import { cookies } from 'next/headers'
import { createAdminClient } from '@/lib/supabase/server'
import type { UserRole } from '@/lib/types'
import { SESSION_COOKIE, verifySessionToken } from '@/lib/auth/session'

export interface AuthenticatedUser {
  id: string
  line_id: string
  display_name: string
  picture_url: string | null
  role: UserRole
}

async function findUser(userId: string, sessionId: string) {
  const supabase = await createAdminClient()
  const { data: activeSession } = await supabase
    .from('user_sessions')
    .select('id, user:users!inner(id, line_id, display_name, picture_url, role)')
    .eq('id', sessionId)
    .eq('user_id', userId)
    .is('revoked_at', null)
    .gt('expires_at', new Date().toISOString())
    .maybeSingle()
  if (!activeSession) return null
  const user = activeSession.user as unknown as AuthenticatedUser | null
  return user ? { user, supabase } : null
}

export async function getApiAuth(request: NextRequest) {
  const session = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value)
  if (!session) return null
  return findUser(session.sub, session.jti)
}

export async function getPageAuth() {
  const cookieStore = await cookies()
  const session = await verifySessionToken(cookieStore.get(SESSION_COOKIE)?.value)
  if (!session) return null
  return findUser(session.sub, session.jti)
}

export function hasRole(user: AuthenticatedUser, roles: UserRole[]) {
  return roles.includes(user.role)
}

export function isTrustedMutation(request: NextRequest) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) return true
  const origin = request.headers.get('origin')
  if (origin) return origin === request.nextUrl.origin
  const fetchSite = request.headers.get('sec-fetch-site')
  return !fetchSite || fetchSite === 'same-origin' || fetchSite === 'none'
}
