import { NextRequest, NextResponse } from 'next/server'
import { getApiAuth, isTrustedMutation } from '@/lib/auth/authorization'
import { recordAudit } from '@/lib/auth/audit'

export async function GET(request: NextRequest) {
  const auth = await getApiAuth(request)
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (auth.user.role !== 'super_admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const { supabase } = auth
  const { searchParams } = new URL(request.url)
  const eventId = searchParams.get('event_id')

  let query = supabase
    .from('sessions')
    .select('id, title, date, is_active, event:events(title)')
    .order('created_at', { ascending: false })
    .limit(10)

  if (eventId) query = query.eq('event_id', eventId)

  const { data: sessions } = await query
  if (!sessions) return NextResponse.json([])

  const withCount = await Promise.all(
    sessions.map(async (s: { id: string } & Record<string, unknown>) => {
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

export async function POST(request: NextRequest) {
  if (!isTrustedMutation(request)) return NextResponse.json({ error: 'Invalid origin' }, { status: 403 })
  const auth = await getApiAuth(request)
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (auth.user.role !== 'super_admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const { user, supabase } = auth

  const body = await request.json()
  const title = typeof body.title === 'string' ? body.title.trim() : ''
  const eventId = typeof body.event_id === 'string' ? body.event_id : ''
  const date = typeof body.date === 'string' ? body.date : ''
  const qrInterval = Number(body.qr_interval_seconds)
  if (!title || !eventId || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isInteger(qrInterval) || qrInterval < 15 || qrInterval > 300) {
    return NextResponse.json({ error: 'Invalid session data' }, { status: 400 })
  }
  const { data, error } = await supabase
    .from('sessions')
    .insert({
      event_id: eventId,
      title,
      date,
      start_time: body.start_time || null,
      end_time: body.end_time || null,
      qr_interval_seconds: qrInterval,
      is_active: false,
      created_by: user.id,
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  await recordAudit(supabase, user.id, 'session.create', 'session', data.id, { title: data.title, eventId: data.event_id })
  return NextResponse.json(data, { status: 201 })
}
