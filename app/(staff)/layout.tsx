import { redirect } from 'next/navigation'
import { getPageAuth } from '@/lib/auth/authorization'
import { getRoleLandingPath } from '@/lib/auth-routing'
import { StaffBottomNav } from '@/components/staff/StaffBottomNav'

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const auth = await getPageAuth()
  if (!auth) redirect('/')
  if (!['staff', 'super_admin'].includes(auth.user.role)) redirect(getRoleLandingPath(auth.user.role, true))
  return (
    <div className="qrsa-mobile-shell flex flex-col">
      {children}
      <StaffBottomNav />
    </div>
  )
}
