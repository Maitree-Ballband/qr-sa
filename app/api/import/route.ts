import { NextRequest, NextResponse } from 'next/server'
import mammoth from 'mammoth'
import { getApiAuth, isTrustedMutation } from '@/lib/auth/authorization'
import { recordAudit } from '@/lib/auth/audit'

import { parseDocxTables } from '@/lib/import/parse-docx'

export async function POST(request: NextRequest) {
  if (!isTrustedMutation(request)) return NextResponse.json({ error: 'Invalid origin' }, { status: 403 })
  const auth = await getApiAuth(request)
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (auth.user.role !== 'super_admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const { user, supabase } = auth

  const formData = await request.formData()
  const file = formData.get('file') as File

  if (!file) return NextResponse.json({ error: 'Missing file' }, { status: 400 })
  if (!file.name.toLowerCase().endsWith('.docx') || file.size > 10 * 1024 * 1024) {
    return NextResponse.json({ error: 'Only .docx files up to 10 MB are allowed' }, { status: 400 })
  }

  const buffer = Buffer.from(await file.arrayBuffer())
  const { value: html } = await mammoth.convertToHtml({ buffer })
  const colleges = parseDocxTables(html)

  if (colleges.length === 0) {
    return NextResponse.json({ error: 'ไม่พบข้อมูลในไฟล์ — ตรวจสอบว่าไฟล์มีตารางรายชื่อที่ถูกต้อง' }, { status: 400 })
  }

  let totalColleges = 0
  let totalMembers = 0
  let updatedMembers = 0

  for (const college of colleges) {
    // Upsert province
    const { data: prov } = await supabase
      .from('provinces')
      .upsert({ name: college.province }, { onConflict: 'name' })
      .select()
      .single()
    if (!prov) continue

    // Upsert college
    const { data: col } = await supabase
      .from('colleges')
      .upsert({ province_id: prov.id, name: college.name }, { onConflict: 'province_id,name' })
      .select()
      .single()
    if (!col) continue
    totalColleges++

    for (const member of college.members) {
      const { data: existing } = await supabase
        .from('pre_registered_members')
        .select('id')
        .eq('college_id', col.id)
        .eq('full_name', member.full_name)
        .single()

      if (existing) {
        await supabase
          .from('pre_registered_members')
          .update({ seq_no: member.seq_no, position: member.position })
          .eq('id', existing.id)
        updatedMembers++
      } else {
        await supabase.from('pre_registered_members').insert({
          college_id: col.id,
          seq_no: member.seq_no,
          full_name: member.full_name,
          position: member.position,
          is_walk_in: false,
        })
        totalMembers++
      }
    }
  }

  const result = {
    success: true,
    colleges: totalColleges,
    new_members: totalMembers,
    updated_members: updatedMembers,
    provinces: [...new Set(colleges.map(c => c.province))],
  }
  await recordAudit(supabase, user.id, 'members.import', 'import', null, result)
  return NextResponse.json(result)
}
