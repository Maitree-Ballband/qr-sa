import { NextRequest, NextResponse } from 'next/server'
import { getApiAuth, isTrustedMutation } from '@/lib/auth/authorization'

export async function POST(request: NextRequest) {
  if (!isTrustedMutation(request)) return NextResponse.json({ error: 'Invalid origin' }, { status: 403 })
  const auth = await getApiAuth(request)
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (auth.user.role !== 'user') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const { user, supabase } = auth

  const { member_id } = await request.json()
  if (!member_id) return NextResponse.json({ error: 'Missing member_id' }, { status: 400 })

  const { data: currentMember } = await supabase
    .from('pre_registered_members')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle()
  if (currentMember) return NextResponse.json({ error: 'Account already linked' }, { status: 409 })

  // Check member exists and not already linked
  const { data: member } = await supabase
    .from('pre_registered_members')
    .select('id, user_id')
    .eq('id', member_id)
    .single()

  if (!member) return NextResponse.json({ error: 'Member not found' }, { status: 404 })
  if (member.user_id && member.user_id !== user.id) {
    return NextResponse.json({ error: 'ชื่อนี้ถูกใช้งานแล้ว' }, { status: 409 })
  }

  const { data: linked, error } = await supabase
    .from('pre_registered_members')
    .update({ user_id: user.id })
    .eq('id', member_id)
    .is('user_id', null)
    .select('id')
    .maybeSingle()

  if (error || !linked) return NextResponse.json({ error: 'Member was already linked' }, { status: 409 })

  return NextResponse.json({ success: true })
}
