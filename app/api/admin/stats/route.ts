import { NextRequest, NextResponse } from 'next/server'
import { getApiAuth } from '@/lib/auth/authorization'

export async function GET(request: NextRequest) {
  const auth = await getApiAuth(request)
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (auth.user.role !== 'super_admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const { supabase } = auth

  const [members, checked, activeSessions, colleges, walkIns] = await Promise.all([
    supabase.from('pre_registered_members').select('id', { count: 'exact' }),
    supabase.from('attendance').select('user_id').eq('status', 'confirmed'),
    supabase.from('sessions').select('id', { count: 'exact' }).eq('is_active', true),
    supabase.from('colleges').select('id', { count: 'exact' }),
    // walk-ins: attendance joined to members where is_walk_in = true
    supabase.from('attendance')
      .select('id, member:pre_registered_members!inner(is_walk_in)', { count: 'exact' })
      .eq('status', 'confirmed')
      .eq('pre_registered_members.is_walk_in', true),
  ])

  const totalChecked = new Set((checked.data ?? []).map(row => row.user_id).filter(Boolean)).size
  const totalMembers = members.count ?? 0

  return NextResponse.json({
    total_members: totalMembers,
    total_checked: totalChecked,
    total_absent: Math.max(0, totalMembers - totalChecked),
    walk_in_count: walkIns.count ?? 0,
    active_sessions: activeSessions.count ?? 0,
    total_colleges: colleges.count ?? 0,
  })
}
