import { NextRequest, NextResponse } from 'next/server'
import { getApiAuth, hasRole, isTrustedMutation } from '@/lib/auth/authorization'

export async function GET(request: NextRequest) {
  const auth = await getApiAuth(request)
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { searchParams } = new URL(request.url)
  const provinceId = searchParams.get('province_id')

  const { supabase } = auth
  let query = supabase.from('colleges').select('id, name, province_id').order('name')
  if (provinceId) query = query.eq('province_id', provinceId)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

// POST /api/colleges — create new college (staff/admin, for walk-in with unknown college)
export async function POST(request: NextRequest) {
  if (!isTrustedMutation(request)) return NextResponse.json({ error: 'Invalid origin' }, { status: 403 })
  const auth = await getApiAuth(request)
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!hasRole(auth.user, ['staff', 'super_admin'])) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const { supabase } = auth

  const { province_id, province_name, name } = await request.json()
  if (!name?.trim()) return NextResponse.json({ error: 'Missing college name' }, { status: 400 })

  let resolvedProvinceId = province_id

  // Create province on-the-fly if only name given
  if (!resolvedProvinceId && province_name?.trim()) {
    const { data: prov } = await supabase
      .from('provinces')
      .upsert({ name: province_name.trim() }, { onConflict: 'name' })
      .select('id')
      .single()
    if (!prov) return NextResponse.json({ error: 'Failed to create province' }, { status: 500 })
    resolvedProvinceId = prov.id
  }

  if (!resolvedProvinceId) return NextResponse.json({ error: 'Missing province' }, { status: 400 })

  const { data, error } = await supabase
    .from('colleges')
    .upsert({ province_id: resolvedProvinceId, name: name.trim() }, { onConflict: 'province_id,name' })
    .select('id, name, province_id')
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
