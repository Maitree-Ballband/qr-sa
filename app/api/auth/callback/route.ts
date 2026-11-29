import { NextRequest, NextResponse } from 'next/server'
import { exchangeCodeForToken, getLineProfile } from '@/lib/line-auth'
import { createAdminClient } from '@/lib/supabase/server'
import { getRoleLandingPath } from '@/lib/auth-routing'
import { createSessionToken, SESSION_COOKIE, sessionCookieOptions } from '@/lib/auth/session'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const code = searchParams.get('code')
  const state = searchParams.get('state')
  const storedState = request.cookies.get('line_oauth_state')?.value

  const appUrl = process.env.NEXT_PUBLIC_APP_URL!

  if (!code || !state || state !== storedState) {
    return NextResponse.redirect(`${appUrl}/?error=invalid_state`)
  }

  try {
    const accessToken = await exchangeCodeForToken(code)
    const profile = await getLineProfile(accessToken)

    const supabase = await createAdminClient()

    // Preserve the role assigned in the admin portal. Updating an existing
    // LINE account must only refresh profile fields, never reset its role.
    const { data: existingUser, error: lookupError } = await supabase
      .from('users')
      .select('*')
      .eq('line_id', profile.userId)
      .maybeSingle()

    if (lookupError) throw lookupError

    const userQuery = existingUser
      ? supabase
        .from('users')
        .update({
          display_name: profile.displayName,
          picture_url: profile.pictureUrl,
          updated_at: new Date().toISOString(),
        })
        .eq('id', existingUser.id)
      : supabase
        .from('users')
        .insert({
          line_id: profile.userId,
          display_name: profile.displayName,
          picture_url: profile.pictureUrl,
        })

    const { data: user, error } = await userQuery
      .select()
      .single()

    if (error) throw error

    // Staff and admins receive their role from the admin portal and do not
    // need to link a member profile before entering the system.
    const { data: member } = await supabase
      .from('pre_registered_members')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle()

    const destination = getRoleLandingPath(user.role ?? 'user', Boolean(member))
    const response = NextResponse.redirect(`${appUrl}${destination}`)
    const session = await createSessionToken(user.id)
    const { error: sessionError } = await supabase.from('user_sessions').insert({
      id: session.sessionId,
      user_id: user.id,
      expires_at: session.expiresAt.toISOString(),
    })
    if (sessionError) throw sessionError
    response.cookies.set(SESSION_COOKIE, session.token, sessionCookieOptions)
    response.cookies.delete('qrsa_user_id')
    response.cookies.delete('qrsa_line_id')
    response.cookies.delete('qrsa_role')
    response.cookies.delete('line_oauth_state')

    // If already has member linked → go to home
    return response
  } catch (err) {
    console.error('LINE callback error:', err)
    return NextResponse.redirect(`${appUrl}/?error=auth_failed`)
  }
}
