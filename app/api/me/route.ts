import { NextRequest, NextResponse } from 'next/server'
import { getApiAuth } from '@/lib/auth/authorization'

export async function GET(request: NextRequest) {
  const auth = await getApiAuth(request)
  if (!auth) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  const { user } = auth
  return NextResponse.json({
    id: user.id,
    display_name: user.display_name,
    picture_url: user.picture_url,
    role: user.role,
  })
}
