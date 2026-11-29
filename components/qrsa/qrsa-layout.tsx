'use client'

import Image from 'next/image'
import { usePathname, useRouter } from 'next/navigation'
import { CalendarDays, ChartNoAxesColumnIncreasing, House, ScanLine, ShieldCheck, Upload, UserPlus, UsersRound } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { UserAvatar } from '@/components/qrsa/UserAvatar'

export function QrsaHeader({
  eyebrow,
  title,
  subtitle,
  art,
}: {
  eyebrow?: string
  title: string
  subtitle?: string
  art?: string
}) {
  const reduce = useReducedMotion()
  return (
    <header className="relative min-h-[159px] bg-[#E3F6F4] px-5 pb-7 pt-8 text-[#142F3A]">
      <div className="mb-7 flex items-center justify-between">
        <motion.div initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: reduce ? 0 : .2 }}>
          <Image src="/qrsa/logo.png" alt="QRsa คิวอาสา" width={90} height={36} className="h-9 w-auto object-contain" priority />
        </motion.div>
        <UserAvatar />
      </div>
      <motion.h1 initial={reduce ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduce ? 0 : .24, ease: [.22, 1, .36, 1] }} className="relative z-10 max-w-[72%] text-[32px] font-bold leading-[1.12] tracking-[-.03em]">{title}</motion.h1>
      {subtitle && <motion.p initial={reduce ? false : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduce ? 0 : .24, delay: reduce ? 0 : .04 }} className="relative z-10 mt-2 max-w-[72%] text-[16px] leading-snug text-[#52717B]">{subtitle}</motion.p>}
      {art && (
        <motion.div initial={reduce ? false : { opacity: 0, scale: .96, x: 6 }} animate={{ opacity: 1, scale: 1, x: 0 }} transition={{ duration: reduce ? 0 : .3, delay: reduce ? 0 : .06, ease: [.22, 1, .36, 1] }} className="pointer-events-none absolute bottom-4 right-3 h-[112px] w-[112px]">
          <Image src={art} alt="" width={160} height={160} priority className="h-full w-full object-contain" />
        </motion.div>
      )}
    </header>
  )
}

const adminItems = [
  { href: '/admin', label: 'ภาพรวม', icon: House },
  { href: '/admin/scan', label: 'สแกน QR', icon: ScanLine },
  { href: '/admin/events', label: 'งาน', icon: CalendarDays },
  { href: '/admin/members', label: 'สมาชิก', icon: UsersRound },
  { href: '/admin/users', label: 'สิทธิ์', icon: ShieldCheck },
]

export function AdminBottomNav() {
  const pathname = usePathname()
  const router = useRouter()
  const reduce = useReducedMotion()

  const active = (href: string) => href === '/admin' ? pathname === href : pathname.startsWith(href)

  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 mx-auto grid h-[76px] max-w-[430px] grid-cols-5 border-t border-[#D5E5E7] bg-white px-1 pb-[env(safe-area-inset-bottom)] shadow-[0_-5px_18px_rgba(13,89,100,.07)]">
      {adminItems.map(item => (
        <motion.button
          key={item.href}
          type="button"
          onClick={() => router.push(item.href)}
          aria-current={active(item.href) ? 'page' : undefined}
          whileTap={reduce ? undefined : { scale: .96 }}
          className={`relative flex min-h-12 flex-col items-center justify-center gap-1 text-[11px] ${active(item.href) ? 'font-bold text-[#0D6670]' : 'text-[#526F79]'}`}
        >
          {active(item.href)
            ? <motion.span layoutId="admin-nav-active" className="absolute top-2 h-1 w-5 rounded-full bg-[#0D6670]" transition={{ duration: reduce ? 0 : .2 }} />
            : <span className="absolute top-2 h-1 w-5 rounded-full bg-[#B8CDCF]" />
          }
          <item.icon className="mt-2 h-5 w-5" strokeWidth={2} />
          <span className="leading-none">{item.label}</span>
        </motion.button>
      ))}
    </nav>
  )
}

export function UserBottomNav({ current }: { current: 'home' | 'scan' | 'history' }) {
  const router = useRouter()
  const reduce = useReducedMotion()
  const items = [
    { id: 'home' as const, href: '/home', label: 'หน้าหลัก', icon: House },
    { id: 'scan' as const, href: '/scan', label: 'สแกน', icon: ScanLine },
    { id: 'history' as const, href: '/history', label: 'ประวัติ', icon: CalendarDays },
  ]

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 mx-auto grid h-[76px] max-w-[430px] grid-cols-3 border-t border-[#D5E5E7] bg-white px-3 pb-[env(safe-area-inset-bottom)]">
      {items.map(item => (
        <motion.button
          key={item.id}
          type="button"
          onClick={() => router.push(item.href)}
          aria-current={current === item.id ? 'page' : undefined}
          whileTap={reduce ? undefined : { scale: .96 }}
          className={`relative flex min-h-12 flex-col items-center justify-center gap-1 text-sm ${current === item.id ? 'font-bold text-[#0D6670]' : 'text-[#526F79]'}`}
        >
          {current === item.id ? <motion.span layoutId="user-nav-active" className="absolute top-1 h-1 w-6 rounded-full bg-[#0D6670]" transition={{ duration: reduce ? 0 : .2 }} /> : <span className="absolute top-1 h-1 w-6 rounded-full bg-[#B8CDCF]" />}
          <item.icon className="mt-2 h-5 w-5" />
          <span>{item.label}</span>
        </motion.button>
      ))}
    </nav>
  )
}

export const qrsaCardClass = 'rounded-[20px] border border-[#CFE1E4] bg-white px-4 py-4'
export const qrsaFieldClass = 'h-12 w-full rounded-xl border border-[#AFC9CD] bg-white px-4 text-base text-[#142F3A] outline-none focus:border-[#0D6670] focus:ring-2 focus:ring-[#A8DED6]'
export const qrsaButtonClass = 'flex min-h-12 w-full items-center justify-center rounded-2xl bg-[#0D6670] px-5 text-base font-bold text-white transition-[transform,box-shadow,opacity] duration-150 hover:-translate-y-px hover:shadow-[0_7px_16px_rgba(13,89,100,.16)] active:translate-y-0 active:scale-[.98] disabled:pointer-events-none disabled:translate-y-0 disabled:opacity-50'

