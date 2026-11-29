import { NextRequest, NextResponse } from 'next/server'
import { getApiAuth, hasRole, isTrustedMutation } from '@/lib/auth/authorization'

// GET /api/members?college_id=xxx  - list members for a college
export async function GET(request: NextRequest) {
  const auth = await getApiAuth(request)
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { searchParams } = new URL(request.url)
  const collegeId = searchParams.get('college_id')

  const { supabase } = auth

  let query = supabase
    .from('pre_registered_members')
    .select('id, seq_no, full_name, position, user_id, is_walk_in, college:colleges(id, name)')
    .order('seq_no')

  if (collegeId) query = query.eq('college_id', collegeId)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

// POST /api/members - Add walk-in member (staff or admin)
export async function POST(request: NextRequest) {
  if (!isTrustedMutation(request)) return NextResponse.json({ error: 'Invalid origin' }, { status: 403 })
  const auth = await getApiAuth(request)
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!hasRole(auth.user, ['staff', 'super_admin'])) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const { user, supabase } = auth

  const { college_id, full_name, name_prefix, position } = await request.json()
  if (!college_id || !full_name) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
  }

  const { data, error } = await supabase
    .from('pre_registered_members')
    .insert({
      college_id,
      name_prefix: name_prefix?.trim() ?? '',
      full_name: full_name.trim(),
      position: position?.trim() ?? '',
      is_walk_in: true,
      added_by: user.id,
    })
    .select()
    .single()

  if (error) {
    if (error.code === '23505') {
      return NextResponse.json({ error: 'ชื่อนี้มีอยู่ในระบบแล้ว' }, { status: 409 })
    }
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json(data, { status: 201 })
}
