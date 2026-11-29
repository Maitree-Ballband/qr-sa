import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { createSessionToken, SESSION_COOKIE, sessionCookieOptions } from '@/lib/auth/session'

// DEV ONLY — creates a test session for E2E testing. Never runs in production.
export async function GET(request: NextRequest) {
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json({ error: 'not available' }, { status: 404 })
  }

  const { searchParams } = new URL(request.url)
  const role = (searchParams.get('role') ?? 'user') as 'user' | 'staff' | 'super_admin'
  const redirect = searchParams.get('redirect') ?? '/'

  const lineIdMap = {
    user: 'test_user_e2e',
    staff: 'test_staff_e2e',
    super_admin: 'test_admin_e2e',
  }
  const nameMap = {
    user: 'Test User E2E',
    staff: 'Test Staff E2E',
    super_admin: 'Test Admin E2E',
  }

  const supabase = await createAdminClient()
  const lineId = lineIdMap[role] ?? lineIdMap.user

  // Upsert test user
  const { data: existing } = await supabase
    .from('users')
    .select('id')
    .eq('line_id', lineId)
    .maybeSingle()

  let userId: string
  if (existing) {
    userId = existing.id
    await supabase.from('users').update({ role, display_name: nameMap[role] }).eq('id', userId)
  } else {
    const { data: created, error } = await supabase
      .from('users')
      .insert({ line_id: lineId, display_name: nameMap[role], role })
      .select('id')
      .single()
    if (error || !created) {
      return NextResponse.json({ error: 'failed to create user', detail: error?.message }, { status: 500 })
    }
    userId = created.id
  }

  // Ensure user has a pre_registered_members entry if role=user (so they skip /setup)
  if (role === 'user') {
    const { data: member } = await supabase
      .from('pre_registered_members')
      .select('id')
      .eq('user_id', userId)
      .maybeSingle()
    if (!member) {
      await supabase.from('pre_registered_members').insert({
        user_id: userId,
        full_name: 'Test User E2E',
        is_walk_in: true,
      })
    }
  }

  // Create session
  const session = await createSessionToken(userId)
  await supabase.from('user_sessions').insert({
    id: session.sessionId,
    user_id: userId,
    expires_at: session.expiresAt.toISOString(),
  })

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'
  const response = NextResponse.redirect(`${appUrl}${redirect}`)
  response.cookies.set(SESSION_COOKIE, session.token, sessionCookieOptions)
  return response
}
