import { NextRequest, NextResponse } from 'next/server'
import { getRoleLandingPath } from '@/lib/auth-routing'
import { getApiAuth } from '@/lib/auth/authorization'

export async function GET(request: NextRequest) {
  const auth = await getApiAuth(request)
  if (!auth) return NextResponse.json({ error: 'not logged in' }, { status: 401 })
  const { user, supabase } = auth
  const userId = user.id

  const { data: member } = await supabase
    .from('pre_registered_members')
    .select('id')
    .eq('user_id', userId)
    .maybeSingle()

  const roleLanding = getRoleLandingPath(user.role ?? 'user', Boolean(member))
  const redirectTo = request.nextUrl.searchParams.get('redirect')
  const requestedPath = redirectTo?.startsWith('/') && !redirectTo.startsWith('//') ? redirectTo : null
  const shouldUseRoleLanding = !requestedPath
    || requestedPath === '/setup'
    || (requestedPath === '/home' && user.role !== 'user')
    || (requestedPath.startsWith('/admin') && user.role !== 'super_admin')
    || (requestedPath.startsWith('/staff') && !['staff', 'super_admin'].includes(user.role))
  const safeRedirect = shouldUseRoleLanding ? roleLanding : requestedPath

  const response = NextResponse.redirect(new URL(safeRedirect, request.url))
  return response
}
