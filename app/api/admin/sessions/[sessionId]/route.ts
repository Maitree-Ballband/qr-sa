import { NextRequest, NextResponse } from 'next/server'
import { getApiAuth, isTrustedMutation } from '@/lib/auth/authorization'
import { recordAudit } from '@/lib/auth/audit'

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  if (!isTrustedMutation(request)) return NextResponse.json({ error: 'Invalid origin' }, { status: 403 })
  const auth = await getApiAuth(request)
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (auth.user.role !== 'super_admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { sessionId } = await params
  const { supabase, user } = auth

  const { count: attCount } = await supabase
    .from('attendance')
    .select('id', { count: 'exact', head: true })
    .eq('session_id', sessionId)
    .eq('status', 'confirmed')

  if ((attCount ?? 0) > 0) {
    return NextResponse.json(
      { error: 'มีรายการเช็กชื่อแล้ว ไม่สามารถลบรอบนี้ได้', attendance_count: attCount },
      { status: 409 }
    )
  }

  const { error } = await supabase.from('sessions').delete().eq('id', sessionId)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  await recordAudit(supabase, user.id, 'session.delete', 'session', sessionId, {})
  return NextResponse.json({ ok: true })
}
