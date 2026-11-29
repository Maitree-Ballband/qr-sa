'use client'

import { usePathname, useRouter } from 'next/navigation'
import { motion, useReducedMotion } from 'motion/react'
import { House, QrCode, UserPlus } from 'lucide-react'

const staffItems = [
  { key: 'home', label: 'หน้าหลัก', icon: House },
  { key: 'qr', label: 'QR สถานี', icon: QrCode },
  { key: 'add', label: 'เพิ่มหน้างาน', icon: UserPlus },
]

export function StaffBottomNav() {
  const pathname = usePathname()
  const router = useRouter()
  const reduce = useReducedMotion()

  const isQrPage = /^\/staff\/[^/]+\/station\/[^/]+$/.test(pathname)
  const isSessionsPage = pathname === '/staff/sessions'
  const isAddPage = pathname === '/staff/add-member'
  const isHome = !isQrPage && !isSessionsPage && !isAddPage

  const isActive = (key: string) => {
    if (key === 'qr') return isQrPage || isSessionsPage
    if (key === 'add') return isAddPage
    return isHome
  }

  const getHref = (key: string) => {
    if (key === 'qr') return '/staff/sessions'
    if (key === 'add') return '/staff/add-member'
    return '/staff'
  }

  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 mx-auto grid h-[76px] max-w-[430px] grid-cols-3 border-t border-[#D5E5E7] bg-white px-1 pb-[env(safe-area-inset-bottom)] shadow-[0_-5px_18px_rgba(13,89,100,.07)]">
      {staffItems.map(item => {
        const active = isActive(item.key)
        return (
          <motion.button
            key={item.key}
            type="button"
            onClick={() => router.push(getHref(item.key))}
            aria-current={active ? 'page' : undefined}
            whileTap={reduce ? undefined : { scale: .96 }}
            className={`relative flex min-h-12 flex-col items-center justify-center gap-1 text-[12px] ${active ? 'font-bold text-[#0D6670]' : 'text-[#526F79]'}`}
          >
            {active
              ? <motion.span layoutId="staff-nav-active" className="absolute top-2 h-1 w-5 rounded-full bg-[#0D6670]" transition={{ duration: reduce ? 0 : .2 }} />
              : <span className="absolute top-2 h-1 w-5 rounded-full bg-[#B8CDCF]" />
            }
            <item.icon className="mt-2 h-5 w-5" strokeWidth={2} />
            <span>{item.label}</span>
          </motion.button>
        )
      })}
    </nav>
  )
}
