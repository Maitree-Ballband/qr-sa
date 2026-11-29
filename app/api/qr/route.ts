import { NextRequest, NextResponse } from 'next/server'
import { generateToken } from '@/lib/qr/token'
import { getApiAuth, hasRole, isTrustedMutation } from '@/lib/auth/authorization'

// POST /api/qr - Generate new QR token for a session/station
export async function POST(request: NextRequest) {
  if (!isTrustedMutation(request)) return NextResponse.json({ error: 'Invalid origin' }, { status: 403 })
  const auth = await getApiAuth(request)
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!hasRole(auth.user, ['staff', 'super_admin'])) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const { supabase } = auth

  const { session_id, station_id } = await request.json()
  if (!session_id || !station_id) {
    return NextResponse.json({ error: 'Missing fields' }, { status: 400 })
  }

  // Get session config
  const { data: session } = await supabase
    .from('sessions')
    .select('id, qr_interval_seconds, is_active')
    .eq('id', session_id)
    .single()

  if (!session || !session.is_active) {
    return NextResponse.json({ error: 'Session not active' }, { status: 400 })
  }

  const stationNumber = Number(station_id)
  const { data: stationClaim } = await supabase
    .from('staff_stations')
    .select('id')
    .eq('session_id', session_id)
    .eq('station_number', stationNumber)
    .eq('staff_id', auth.user.id)
    .is('closed_at', null)
    .maybeSingle()
  if (!stationClaim) return NextResponse.json({ error: 'Station is not assigned to this account' }, { status: 409 })

  const { token, expiresAt } = generateToken(session_id, station_id, session.qr_interval_seconds)

  // Keep every displayed QR valid until its advertised expiry. Deleting the
  // previous token during rotation creates a gap for people already aiming
  // their camera at the old code. Only remove tokens that are truly expired.
  await supabase
    .from('qr_tokens')
    .delete()
    .eq('session_id', session_id)
    .eq('station_id', station_id)
    .lt('expires_at', new Date().toISOString())

  let { data: qrToken, error } = await supabase
    .from('qr_tokens')
    .insert({ session_id, station_id, token, expires_at: expiresAt.toISOString() })
    .select()
    .single()

  // Race condition: another request inserted the same HMAC token concurrently — fetch it
  if (error?.code === '23505') {
    const { data: existing } = await supabase
      .from('qr_tokens')
      .select()
      .eq('token', token)
      .single()
    if (existing) { qrToken = existing; error = null }
  }

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({
    token: qrToken.token,
    expires_at: qrToken.expires_at,
    interval_seconds: session.qr_interval_seconds,
  })
}
