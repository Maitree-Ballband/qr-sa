import { NextRequest, NextResponse } from 'next/server'
import { getApiAuth, isTrustedMutation } from '@/lib/auth/authorization'
import { recordAudit } from '@/lib/auth/audit'

export async function GET(request: NextRequest) {
  const auth = await getApiAuth(request)
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (auth.user.role !== 'super_admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { data, error } = await auth.supabase.from('app_settings').select('*').eq('id', 'default').single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function PATCH(request: NextRequest) {
  if (!isTrustedMutation(request)) return NextResponse.json({ error: 'Invalid origin' }, { status: 403 })
  const auth = await getApiAuth(request)
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (auth.user.role !== 'super_admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const body = await request.json()
  const qrInterval = Number(body.default_qr_interval_seconds)
  if (!Number.isInteger(qrInterval) || qrInterval < 15 || qrInterval > 300 || body.timezone !== 'Asia/Bangkok') {
    return NextResponse.json({ error: 'Invalid settings' }, { status: 400 })
  }

  const { data, error } = await auth.supabase
    .from('app_settings')
    .upsert({
      id: 'default',
      default_qr_interval_seconds: qrInterval,
      timezone: body.timezone,
      updated_by: auth.user.id,
      updated_at: new Date().toISOString(),
    })
    .select()
    .single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  await recordAudit(auth.supabase, auth.user.id, 'settings.update', 'app_settings', 'default', { qrInterval, timezone: body.timezone })
  return NextResponse.json(data)
}
