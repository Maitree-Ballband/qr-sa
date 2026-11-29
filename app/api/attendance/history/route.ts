import { NextRequest, NextResponse } from 'next/server'
import { getApiAuth } from '@/lib/auth/authorization'

export async function GET(request: NextRequest) {
  const auth = await getApiAuth(request)
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (auth.user.role !== 'user') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const { user, supabase } = auth
  const { data, error } = await supabase
    .from('attendance')
    .select('id, scanned_at, status, session:sessions(title, event:events(title))')
    .eq('user_id', user.id)
    .eq('status', 'confirmed')
    .order('scanned_at', { ascending: false })
    .limit(20)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}
