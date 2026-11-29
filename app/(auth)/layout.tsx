import { redirect } from 'next/navigation'
import { getPageAuth } from '@/lib/auth/authorization'
import { getRoleLandingPath } from '@/lib/auth-routing'

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const auth = await getPageAuth()
  if (!auth) redirect('/')
  if (auth.user.role !== 'user') redirect(getRoleLandingPath(auth.user.role))

  const { data: member } = await auth.supabase
    .from('pre_registered_members')
    .select('id')
    .eq('user_id', auth.user.id)
    .maybeSingle()
  if (member) redirect('/home')
  return (
    <div className="qrsa-mobile-shell flex flex-col">
      {children}
    </div>
  )
}
