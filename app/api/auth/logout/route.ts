import { NextRequest, NextResponse } from 'next/server'
import { SESSION_COOKIE, verifySessionToken } from '@/lib/auth/session'
import { createAdminClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  const session = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value)
  if (session) {
    const supabase = await createAdminClient()
    await supabase.from('user_sessions').update({ revoked_at: new Date().toISOString() }).eq('id', session.jti).eq('user_id', session.sub)
  }
  const response = NextResponse.json({ success: true })
  response.cookies.delete(SESSION_COOKIE)
  response.cookies.delete('qrsa_user_id')
  response.cookies.delete('qrsa_line_id')
  response.cookies.delete('qrsa_role')
  return response
}
