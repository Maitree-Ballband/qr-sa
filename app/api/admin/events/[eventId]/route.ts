import { NextRequest, NextResponse } from 'next/server'
import { getApiAuth, isTrustedMutation } from '@/lib/auth/authorization'
import { recordAudit } from '@/lib/auth/audit'

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ eventId: string }> }
) {
  if (!isTrustedMutation(request)) return NextResponse.json({ error: 'Invalid origin' }, { status: 403 })
  const auth = await getApiAuth(request)
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (auth.user.role !== 'super_admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { eventId } = await params
  const { supabase, user } = auth

  // Get session IDs for this event
  const { data: sessionRows } = await supabase
    .from('sessions')
    .select('id')
    .eq('event_id', eventId)

  const sessionIds = (sessionRows ?? []).map((s: { id: string }) => s.id)

  // Check if any attendance records exist under those sessions
  const { count: attCount } = sessionIds.length > 0
    ? await supabase
        .from('attendance')
        .select('id', { count: 'exact', head: true })
        .in('session_id', sessionIds)
    : { count: 0 }

  if ((attCount ?? 0) > 0) {
    return NextResponse.json(
      { error: 'มีรายการเช็กชื่อแล้ว ไม่สามารถลบงานนี้ได้', attendance_count: attCount },
      { status: 409 }
    )
  }

  // Delete sessions first (cascade not guaranteed on RLS)
  await supabase.from('sessions').delete().eq('event_id', eventId)

  const { error } = await supabase.from('events').delete().eq('id', eventId)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  await recordAudit(supabase, user.id, 'event.delete', 'event', eventId, {})
  return NextResponse.json({ ok: true })
}
