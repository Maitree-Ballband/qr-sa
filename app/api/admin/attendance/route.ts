import { NextRequest, NextResponse } from 'next/server'
import { getApiAuth } from '@/lib/auth/authorization'

export async function GET(request: NextRequest) {
  const auth = await getApiAuth(request)
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (auth.user.role !== 'super_admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { searchParams } = new URL(request.url)
  const sessionId = searchParams.get('session_id')

  const { supabase } = auth

  let query = supabase
    .from('attendance')
    .select(`
      id, session_id, scanned_at, station_id, status,
      member:pre_registered_members(full_name, position, is_walk_in, college:colleges(name)),
      user:users(display_name)
    `)
    .eq('status', 'confirmed')
    .order('scanned_at', { ascending: false })
    .limit(2000)

  if (sessionId) query = query.eq('session_id', sessionId)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data ?? [])
}
