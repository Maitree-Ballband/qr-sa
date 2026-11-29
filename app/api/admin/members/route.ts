import { NextRequest, NextResponse } from 'next/server'
import { getApiAuth } from '@/lib/auth/authorization'

export async function GET(request: NextRequest) {
  const auth = await getApiAuth(request)
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (auth.user.role !== 'super_admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { searchParams } = new URL(request.url)
  const collegeId = searchParams.get('college_id')

  const { supabase } = auth

  let query = supabase
    .from('pre_registered_members')
    .select('id, seq_no, full_name, position, user_id, is_walk_in, college:colleges(id, name, province:provinces(name))')
    .order('college_id').order('seq_no')
    .limit(2000)

  if (collegeId) query = query.eq('college_id', collegeId)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data ?? [])
}
