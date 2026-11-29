import { NextRequest, NextResponse } from 'next/server'
import mammoth from 'mammoth'
import { getApiAuth, isTrustedMutation } from '@/lib/auth/authorization'
import { parseDocxTables } from '@/lib/import/parse-docx'

export async function POST(request: NextRequest) {
  if (!isTrustedMutation(request)) return NextResponse.json({ error: 'Invalid origin' }, { status: 403 })
  const auth = await getApiAuth(request)
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (auth.user.role !== 'super_admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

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

  // Group by province for preview display
  const byProvince = new Map<string, { college: string; count: number; members: { seq_no: number; full_name: string; position: string }[] }[]>()
  for (const col of colleges) {
    if (!byProvince.has(col.province)) byProvince.set(col.province, [])
    byProvince.get(col.province)!.push({
      college: col.name,
      count: col.members.length,
      members: col.members,
    })
  }

  return NextResponse.json({
    total_colleges: colleges.length,
    total_members: colleges.reduce((s, c) => s + c.members.length, 0),
    provinces: Array.from(byProvince.entries()).map(([province, cols]) => ({
      province,
      colleges: cols,
    })),
  })
}
