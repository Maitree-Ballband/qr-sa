import { NextRequest, NextResponse } from 'next/server'
import { getApiAuth, isTrustedMutation } from '@/lib/auth/authorization'
import { recordAudit } from '@/lib/auth/audit'

export async function GET(request: NextRequest) {
  const auth = await getApiAuth(request)
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (auth.user.role !== 'super_admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const { supabase } = auth
  const { data: events } = await supabase
    .from('events')
    .select('*, sessions(id, title, date, is_active, qr_interval_seconds)')
    .order('date_start', { ascending: false })

  if (!events) return NextResponse.json([])

  const withCount = await Promise.all(
    events.map(async ev => ({
      ...ev,
      sessions: await Promise.all(
        (ev.sessions ?? []).map(async (s: { id: string; title: string; date: string; is_active: boolean; qr_interval_seconds: number }) => {
          const { count } = await supabase
            .from('attendance').select('id', { count: 'exact' })
            .eq('session_id', s.id).eq('status', 'confirmed')
          return { ...s, attendance_count: count ?? 0 }
        })
      ),
    }))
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
  const description = typeof body.description === 'string' ? body.description.trim() : ''
  const dateStart = typeof body.date_start === 'string' ? body.date_start : ''
  const dateEnd = typeof body.date_end === 'string' ? body.date_end : ''
  if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(dateStart) || !/^\d{4}-\d{2}-\d{2}$/.test(dateEnd) || dateEnd < dateStart) {
    return NextResponse.json({ error: 'Invalid event data' }, { status: 400 })
  }
  const { data, error } = await supabase
    .from('events')
    .insert({ title, description, date_start: dateStart, date_end: dateEnd, created_by: user.id })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  await recordAudit(supabase, user.id, 'event.create', 'event', data.id, { title: data.title })
  return NextResponse.json(data, { status: 201 })
}
