import { NextRequest, NextResponse } from 'next/server'
import { getApiAuth, hasRole } from '@/lib/auth/authorization'

export async function GET(request: NextRequest) {
  const auth = await getApiAuth(request)
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!hasRole(auth.user, ['staff', 'super_admin'])) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const { supabase } = auth

  const { data: sessions } = await supabase
    .from('sessions')
    .select('*, event:events(title, date_start, date_end)')
    .eq('is_active', true)
    .order('created_at', { ascending: false })

  if (!sessions) return NextResponse.json([])

  // Add attendance count
  const withCount = await Promise.all(
    sessions.map(async s => {
      const { count } = await supabase
        .from('attendance')
        .select('id', { count: 'exact' })
        .eq('session_id', s.id)
        .eq('status', 'confirmed')
      return { ...s, attendance_count: count ?? 0 }
    })
  )

  return NextResponse.json(withCount)
}
