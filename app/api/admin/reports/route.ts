import { NextRequest, NextResponse } from 'next/server'
import { getApiAuth } from '@/lib/auth/authorization'

export async function GET(request: NextRequest) {
  const auth = await getApiAuth(request)
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (auth.user.role !== 'super_admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const { supabase } = auth

  const { searchParams } = new URL(request.url)
  const eventId = searchParams.get('event_id')
  const sessionId = searchParams.get('session_id')
  const dateFrom = searchParams.get('date_from')
  const dateTo = searchParams.get('date_to')

  let query = supabase
    .from('attendance')
    .select(`
      id, scanned_at, station_id,
      member:pre_registered_members(
        full_name, position,
        college:colleges(name, province:provinces(name))
      ),
      session:sessions(title, event:events(title))
    `)
    .eq('status', 'confirmed')
    .order('scanned_at', { ascending: true })

  if (sessionId) {
    query = query.eq('session_id', sessionId)
  } else if (eventId) {
    // Filter by event via sessions
    const { data: eventSessions } = await supabase
      .from('sessions').select('id').eq('event_id', eventId)
    if (eventSessions?.length) {
      query = query.in('session_id', eventSessions.map(s => s.id))
    }
  }

  if (dateFrom) query = query.gte('scanned_at', `${dateFrom}T00:00:00+07:00`)
  if (dateTo) query = query.lte('scanned_at', `${dateTo}T23:59:59+07:00`)

  const { data, error } = await query.limit(2000)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data ?? [])
}
