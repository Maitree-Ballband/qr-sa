import AdminShell from '@/components/admin/AdminShell'
import { redirect } from 'next/navigation'
import { getPageAuth } from '@/lib/auth/authorization'
import { getRoleLandingPath } from '@/lib/auth-routing'

export default async function AdminInnerLayout({ children }: { children: React.ReactNode }) {
  const auth = await getPageAuth()
  if (!auth) redirect('/')
  if (auth.user.role !== 'super_admin') redirect(getRoleLandingPath(auth.user.role, true))
  return <AdminShell>{children}</AdminShell>
}
