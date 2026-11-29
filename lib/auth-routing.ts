import type { UserRole } from '@/lib/types'

export function getRoleLandingPath(role: UserRole | string, hasMember = false) {
  if (role === 'super_admin') return '/admin'
  if (role === 'staff') return '/staff'
  return hasMember ? '/home' : '/setup'
}
