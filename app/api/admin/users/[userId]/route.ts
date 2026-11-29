import { NextRequest, NextResponse } from 'next/server'
import { getApiAuth, isTrustedMutation } from '@/lib/auth/authorization'
import type { UserRole } from '@/lib/types'
import { recordAudit } from '@/lib/auth/audit'

const ALLOWED_ROLES: UserRole[] = ['user', 'staff', 'super_admin']

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  if (!isTrustedMutation(request)) return NextResponse.json({ error: 'Invalid origin' }, { status: 403 })
  const auth = await getApiAuth(request)
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (auth.user.role !== 'super_admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const { user: me, supabase } = auth
  const myId = me.id

  const { userId } = await params
  const body = await request.json()
  const role = body.role as UserRole

  if (!ALLOWED_ROLES.includes(role)) {
    return NextResponse.json({ error: 'Invalid role' }, { status: 400 })
  }

  // Admins may grant another account full admin access, but cannot change
  // their own role. This prevents an accidental portal lockout.
  if (userId === myId) {
    return NextResponse.json(
      { error: 'You cannot change your own admin role' },
      { status: 400 }
    )
  }

  const { data: target } = await supabase
    .from('users')
    .select('id, role')
    .eq('id', userId)
    .maybeSingle()

  if (!target) return NextResponse.json({ error: 'User not found' }, { status: 404 })

  const { data, error } = await supabase
    .from('users')
    .update({ role, updated_at: new Date().toISOString() })
    .eq('id', userId)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  await supabase
    .from('user_sessions')
    .update({ revoked_at: new Date().toISOString() })
    .eq('user_id', userId)
    .is('revoked_at', null)
  await recordAudit(supabase, myId, 'user.role_change', 'user', userId, { from: target.role, to: role })
  return NextResponse.json(data)
}
