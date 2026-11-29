import { NextRequest, NextResponse } from 'next/server'
import { getApiAuth, hasRole, isTrustedMutation } from '@/lib/auth/authorization'
import { recordAudit } from '@/lib/auth/audit'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  const auth = await getApiAuth(request)
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!hasRole(auth.user, ['staff', 'super_admin'])) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const { sessionId } = await params
  const { supabase } = auth

  const { searchParams } = new URL(request.url)

  // Lightweight count endpoint
  if (searchParams.get('count') === 'attendance') {
    const stationId = searchParams.get('station_id')
    let query = supabase
      .from('attendance')
      .select('id', { count: 'exact', head: true })
      .eq('session_id', sessionId)
      .eq('status', 'confirmed')
    if (stationId) query = query.eq('station_id', stationId)
    const { count } = await query
    return NextResponse.json({ count: count ?? 0 })
  }

  const { data, error } = await supabase
    .from('sessions')
    .select('*, event:events(title, date_start, date_end)')
    .eq('id', sessionId)
    .single()

  if (error || !data) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(data)
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  if (!isTrustedMutation(request)) return NextResponse.json({ error: 'Invalid origin' }, { status: 403 })
  const auth = await getApiAuth(request)
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (auth.user.role !== 'super_admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { sessionId } = await params
  const { supabase } = auth

  const body = await request.json()
  const updates: Record<string, string | number | boolean | null> = {}
  if (typeof body.is_active === 'boolean') updates.is_active = body.is_active
  if (typeof body.title === 'string' && body.title.trim()) updates.title = body.title.trim()
  if (typeof body.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.date)) updates.date = body.date
  if (body.start_time === null || typeof body.start_time === 'string') updates.start_time = body.start_time || null
  if (body.end_time === null || typeof body.end_time === 'string') updates.end_time = body.end_time || null
  if (body.qr_interval_seconds !== undefined) {
    const interval = Number(body.qr_interval_seconds)
    if (!Number.isInteger(interval) || interval < 15 || interval > 300) {
      return NextResponse.json({ error: 'Invalid QR interval' }, { status: 400 })
    }
    updates.qr_interval_seconds = interval
  }
  if (Object.keys(updates).length === 0) return NextResponse.json({ error: 'No valid fields' }, { status: 400 })
  const { data, error } = await supabase
    .from('sessions')
    .update(updates)
    .eq('id', sessionId)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  await recordAudit(supabase, auth.user.id, 'session.update', 'session', sessionId, updates)
  return NextResponse.json(data)
}
