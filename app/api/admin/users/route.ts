import { NextRequest, NextResponse } from 'next/server'
import { getApiAuth } from '@/lib/auth/authorization'

export async function GET(request: NextRequest) {
  const auth = await getApiAuth(request)
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (auth.user.role !== 'super_admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const { supabase } = auth

  const { data: users } = await supabase
    .from('users')
    .select('id, display_name, picture_url, role, created_at')
    .order('created_at', { ascending: false })

  if (!users) return NextResponse.json([])

  const withMember = await Promise.all(
    users.map(async u => {
      const { data: member } = await supabase
        .from('pre_registered_members')
        .select('full_name, college:colleges(name)')
        .eq('user_id', u.id)
        .single()
      return { ...u, member }
    })
  )

  return NextResponse.json(withMember)
}
