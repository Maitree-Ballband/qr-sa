import { NextRequest, NextResponse } from 'next/server'
import { verifyToken } from '@/lib/qr/token'
import { getApiAuth, isTrustedMutation } from '@/lib/auth/authorization'
import type { ScanResult } from '@/lib/types'

// POST /api/attendance - Record attendance from QR scan
export async function POST(request: NextRequest) {
  if (!isTrustedMutation(request)) return NextResponse.json({ error: 'Invalid origin' }, { status: 403 })
  const auth = await getApiAuth(request)
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (auth.user.role !== 'user') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const { user: authUser, supabase } = auth
  const userId = authUser.id

  const { token } = await request.json()
  if (!token) return NextResponse.json({ error: 'Missing token' }, { status: 400 })

  // 1. Verify HMAC signature
  const { valid, expired, sessionId, stationId } = verifyToken(token)

  if (!valid) {
    const result: ScanResult = {
      status: 'invalid_token',
      reason: 'QR Code ไม่ถูกต้อง กรุณาแสกน QR ใหม่',
    }
    return NextResponse.json(result, { status: 400 })
  }

  if (expired) {
    const result: ScanResult = {
      status: 'expired',
      reason: 'QR Code หมดอายุแล้ว กรุณารอ QR ใหม่',
    }
    return NextResponse.json(result, { status: 400 })
  }

  // Resolve independent data in one round-trip phase. Sequential reads here
  // multiply queueing latency when hundreds of people scan together.
  const [qrTokenRes, memberRes, sessionRes] = await Promise.all([
    supabase
      .from('qr_tokens')
      .select('id, expires_at')
      .eq('token', token)
      .maybeSingle(),
    supabase
      .from('pre_registered_members')
      .select('id, full_name, college:colleges(name)')
      .eq('user_id', userId)
      .maybeSingle(),
    supabase
      .from('sessions')
      .select('title, is_active, event:events(title)')
      .eq('id', sessionId!)
      .maybeSingle(),
  ])
  const qrToken = qrTokenRes.data
  const member = memberRes.data
  const sessionData = sessionRes.data

  if (!qrToken || new Date(qrToken.expires_at) < new Date()) {
    const result: ScanResult = {
      status: 'expired',
      reason: 'QR Code หมดอายุแล้ว กรุณารอ QR ใหม่',
    }
    return NextResponse.json(result, { status: 400 })
  }

  if (!member) return NextResponse.json({ status: 'not_registered', reason: 'Account is not linked to a participant' }, { status: 403 })
  if (!sessionData?.is_active) {
    return NextResponse.json({ status: 'session_closed', reason: 'This check-in session is closed' }, { status: 400 })
  }
  const collegeName = (member?.college as unknown as { name: string } | null)?.name
  const eventTitle = (sessionData?.event as unknown as { title: string } | null)?.title

  // Insert first and let the database unique constraint arbitrate duplicates
  // atomically. A pre-read costs every successful scan another query and can
  // still race with a second request.
  const now = new Date().toISOString()
  const { data: attendance, error: insertError } = await supabase
    .from('attendance')
    .insert({
      session_id: sessionId,
      user_id: userId,
      member_id: member?.id ?? null,
      scanned_at: now,
      qr_token_id: qrToken.id,
      station_id: stationId,
      status: 'confirmed',
    })
    .select('id')
    .single()

  if (insertError) {
    // Unique constraint violation = duplicate race condition
    if (insertError.code === '23505') {
      const { data: race } = await supabase
        .from('attendance')
        .select('id, scanned_at')
        .eq('session_id', sessionId!)
        .eq('user_id', userId)
        .single()

      const result: ScanResult = {
        status: 'duplicate',
        attendance_id: race?.id,
        confirmed_at: race?.scanned_at,
        member_name: member?.full_name ?? authUser.display_name,
        college: collegeName,
        event: eventTitle,
        session: sessionData?.title,
        reason: `คุณเช็กชื่อแล้วเมื่อ ${new Date(race?.scanned_at ?? now).toLocaleTimeString('th-TH')} น.`,
      }
      return NextResponse.json(result)
    }

    const result: ScanResult = {
      status: 'invalid_token',
      reason: `บันทึกไม่สำเร็จ: ${insertError.message}`,
    }
    return NextResponse.json(result, { status: 500 })
  }

  // 7. Return confirmed with proof
  const result: ScanResult = {
    status: 'confirmed',
    attendance_id: attendance.id,
    confirmed_at: now,
    member_name: member?.full_name ?? authUser.display_name,
    college: collegeName,
    event: eventTitle,
    session: sessionData?.title,
  }
  return NextResponse.json(result)
}
