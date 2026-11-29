'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { LogOut, UserRound } from 'lucide-react'

interface Me {
  id: string
  display_name: string
  picture_url: string | null
  role: string
}

const roleLabel: Record<string, string> = {
  super_admin: 'ผู้ดูแลระบบ',
  staff: 'เจ้าหน้าที่',
  user: 'ผู้เข้าร่วม',
}

const roleBg: Record<string, string> = {
  super_admin: 'bg-[#5B2D8A] text-white',
  staff: 'bg-[#0D6670] text-white',
  user: 'bg-[#1A6FAD] text-white',
}

export function UserAvatar() {
  const reduce = useReducedMotion()
  const router = useRouter()
  const [me, setMe] = useState<Me | null>(null)
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetch('/api/me').then(r => r.ok ? r.json() : null).then(data => { if (data) setMe(data) })
  }, [])

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.replace('/')
    router.refresh()
  }

  const initials = me?.display_name?.trim()[0]?.toUpperCase() ?? '?'

  return (
    <div ref={ref} className="relative">
      <motion.button
        type="button"
        onClick={() => setOpen(v => !v)}
        whileTap={reduce ? undefined : { scale: .92 }}
        aria-label="โปรไฟล์"
        className="relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border-2 border-white/60 bg-[#0D6670] shadow-md"
      >
        {me?.picture_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={me.picture_url} alt={me.display_name} className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <span className="text-sm font-bold text-white">{initials}</span>
        )}
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={reduce ? false : { opacity: 0, scale: .95, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: .95, y: -4 }}
            transition={{ duration: reduce ? 0 : .15 }}
            className="absolute right-0 top-12 z-50 w-64 overflow-hidden rounded-2xl bg-white shadow-xl ring-1 ring-black/5"
          >
            {/* Profile section */}
            <div className="flex items-center gap-3 bg-[#F3FAFC] px-4 py-4">
              <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full bg-[#0D6670]">
                {me?.picture_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={me.picture_url} alt="" className="absolute inset-0 h-full w-full object-cover" />
                ) : (
                  <span className="flex h-full items-center justify-center text-base font-bold text-white">{initials}</span>
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[#142F3A]">{me?.display_name ?? '...'}</p>
                {me?.role && (
                  <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-bold ${roleBg[me.role] ?? 'bg-gray-200 text-gray-700'}`}>
                    {roleLabel[me.role] ?? me.role}
                  </span>
                )}
              </div>
            </div>

            <div className="p-2">
              <button
                type="button"
                onClick={() => { setOpen(false); router.push('/profile') }}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-[#142F3A] hover:bg-[#F3FAFC]"
              >
                <UserRound className="h-4 w-4 text-[#52717B]" />
                แก้ไขข้อมูลส่วนตัว
              </button>
              <button
                type="button"
                onClick={logout}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-[#C0392B] hover:bg-[#FEF3F2]"
              >
                <LogOut className="h-4 w-4" />
                ออกจากระบบ
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
