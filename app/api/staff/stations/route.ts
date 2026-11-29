import { NextRequest, NextResponse } from 'next/server'
import { getApiAuth, hasRole, isTrustedMutation } from '@/lib/auth/authorization'
import { recordAudit } from '@/lib/auth/audit'

export async function POST(request: NextRequest) {
  if (!isTrustedMutation(request)) return NextResponse.json({ error: 'Invalid origin' }, { status: 403 })
  const auth = await getApiAuth(request)
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!hasRole(auth.user, ['staff', 'super_admin'])) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const body = await request.json()
  const sessionId = typeof body.session_id === 'string' ? body.session_id : ''
  const stationNumber = Number(body.station_number)
  const action = body.action
  if (!sessionId || !Number.isInteger(stationNumber) || stationNumber < 1 || stationNumber > 20 || !['claim', 'release'].includes(action)) {
    return NextResponse.json({ error: 'Invalid station request' }, { status: 400 })
  }

  const { supabase, user } = auth
  if (action === 'release') {
    await supabase
      .from('staff_stations')
      .update({ closed_at: new Date().toISOString() })
      .eq('session_id', sessionId)
      .eq('station_number', stationNumber)
      .eq('staff_id', user.id)
      .is('closed_at', null)
    await recordAudit(supabase, user.id, 'station.release', 'session', sessionId, { stationNumber })
    return NextResponse.json({ success: true })
  }

  const { data: session } = await supabase.from('sessions').select('id, is_active').eq('id', sessionId).maybeSingle()
  if (!session?.is_active) return NextResponse.json({ error: 'Session not active' }, { status: 400 })

  const { data: occupied } = await supabase
    .from('staff_stations')
    .select('id, staff_id')
    .eq('session_id', sessionId)
    .eq('station_number', stationNumber)
    .is('closed_at', null)
    .maybeSingle()
  if (occupied && occupied.staff_id !== user.id) {
    return NextResponse.json({ error: 'Station is already in use' }, { status: 409 })
  }
  if (occupied) return NextResponse.json({ success: true, station_id: occupied.id })

  await supabase
    .from('staff_stations')
    .update({ closed_at: new Date().toISOString() })
    .eq('staff_id', user.id)
    .is('closed_at', null)

  const { data, error } = await supabase
    .from('staff_stations')
    .insert({ session_id: sessionId, staff_id: user.id, station_number: stationNumber })
    .select('id')
    .single()
  if (error) {
    if (error.code === '23505') return NextResponse.json({ error: 'Station is already in use' }, { status: 409 })
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  await recordAudit(supabase, user.id, 'station.claim', 'session', sessionId, { stationNumber })
  return NextResponse.json({ success: true, station_id: data.id })
}
