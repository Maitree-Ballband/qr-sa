'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { CalendarDays, Clock3, History, Home, ScanLine, UserRound } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'

interface AttendanceRecord {
  id: string
  scanned_at: string
  session: { title: string; event: { title: string } }
}

interface UserInfo {
  display_name: string
  picture_url?: string
  member?: { full_name: string; position: string; college: { name: string } }
}

type Tab = 'home' | 'history'

export default function HomePage() {
  const reduce = useReducedMotion()
  const router = useRouter()
  const [tab, setTab] = useState<Tab>('home')
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null)
  const [records, setRecords] = useState<AttendanceRecord[]>([])

  useEffect(() => {
    Promise.all([
      fetch('/api/me').then(response => response.json()),
      fetch('/api/attendance/history').then(response => response.json()),
    ]).then(([me, history]) => {
      setUserInfo(me)
      setRecords(Array.isArray(history) ? history : [])
    }).catch(() => undefined)
  }, [])

  const name = userInfo?.member?.full_name ?? userInfo?.display_name ?? 'กานต์'
  const latest = records[0]
  const latestTime = latest
    ? new Date(latest.scanned_at).toLocaleTimeString('th-TH', {
        timeZone: 'Asia/Bangkok',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '--:--'

  return (
    <main className="relative flex min-h-[100dvh] flex-1 flex-col overflow-hidden rounded-[clamp(26px,9cqw,40px)] bg-white [container-type:inline-size]">
      <section className="relative h-[92cqw] flex-none overflow-hidden bg-[#DDF6FC]">
        <Image
          src="/qrsa/home-coast.png"
          alt=""
          fill
          priority
          sizes="(max-width: 430px) 100vw, 430px"
          className="object-fill"
        />

        <motion.div initial={reduce ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduce ? 0 : .24 }} className="absolute left-[8cqw] top-[13cqw] z-10 flex items-center gap-[5cqw]">
          {userInfo?.picture_url ? (
            <img
              src={userInfo.picture_url}
              alt=""
              className="h-[20cqw] w-[20cqw] rounded-full bg-[#CFEFE9] object-cover"
            />
          ) : (
            <div className="grid h-[20cqw] w-[20cqw] place-items-center rounded-full bg-[#BDEBE1] text-[#0D5964]">
              <UserRound className="h-[11cqw] w-[11cqw]" />
            </div>
          )}
          <h1 className="max-w-[61cqw] truncate text-[clamp(23px,8cqw,34px)] font-bold leading-none tracking-[-.02em] text-[#102A36]">
            สวัสดี, {name}
          </h1>
        </motion.div>
      </section>

      <section className="relative z-10 -mt-[8cqw] flex flex-1 flex-col rounded-t-[11cqw] bg-white px-[6cqw] pb-[30cqw] pt-[16cqw] shadow-[0_-8px_24px_rgba(20,83,100,.04)]">
        <motion.div initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduce ? 0 : .36, delay: reduce ? 0 : .05, ease: [.22, 1, .36, 1] }} className="pointer-events-none absolute -top-[25cqw] left-1/2 w-[69cqw] -translate-x-1/2">
          <Image src="/qrsa/home-turtle-peek.png" alt="" width={1774} height={887} priority className="h-auto w-full" />
        </motion.div>

        <AnimatePresence mode="wait" initial={false}>
        {tab === 'home' ? (
          <motion.div key="home" initial={reduce ? false : { opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -3 }} transition={{ duration: reduce ? 0 : .18 }}>
            <motion.button
              type="button"
              onClick={() => router.push('/scan')}
              whileHover={reduce ? undefined : { y: -1 }}
              whileTap={reduce ? undefined : { scale: .98 }}
              className="flex h-[25cqw] w-full items-center justify-center gap-[5cqw] rounded-[7cqw] bg-gradient-to-b from-[#227A7B] to-[#075763] text-[clamp(20px,7cqw,30px)] font-bold text-white shadow-[0_8px_18px_rgba(13,89,100,.18)]"
            >
              <ScanLine className="h-[11cqw] w-[11cqw]" strokeWidth={2.2} />
              เปิดกล้องสแกน
            </motion.button>

            <motion.div initial={reduce ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduce ? 0 : .22, delay: reduce ? 0 : .05 }} className="mt-[8cqw] rounded-[7cqw] border border-[#DDEBED] bg-white p-[3cqw] shadow-[0_5px_15px_rgba(20,83,100,.08)]">
              <h2 className="px-[2cqw] pb-[2cqw] text-[clamp(17px,6cqw,25px)] font-bold text-[#142F3A]">เช็กเข้าล่าสุด</h2>
              <div className="flex h-[28cqw] items-center rounded-[6cqw] bg-gradient-to-r from-[#E5F7F2] to-[#F0FAF8] px-[7cqw]">
                <CalendarDays className="h-[13cqw] w-[13cqw] text-[#2B9C7B]" strokeWidth={2.2} />
                <div className="mx-[6cqw] h-[15cqw] w-px bg-[#CFE7E2]" />
                <div className="text-left leading-tight text-[#102A36]">
                  <div className="text-[clamp(16px,5.5cqw,23px)] font-bold">เช็กเข้า</div>
                  <time className="text-[clamp(25px,9cqw,38px)] font-bold tabular-nums">{latestTime}</time>
                </div>
              </div>
            </motion.div>
          </motion.div>
        ) : (
          <motion.div key="history" initial={reduce ? false : { opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -3 }} transition={{ duration: reduce ? 0 : .18 }} className="min-h-[65cqw]">
            <h2 className="mb-[5cqw] flex items-center gap-2 text-[clamp(20px,7cqw,29px)] font-bold"><History />ประวัติ</h2>
            <div className="space-y-3">
              {records.length === 0 ? (
                <p className="py-10 text-center text-[#5E737B]">ยังไม่มีประวัติการเช็กชื่อ</p>
              ) : records.map(record => (
                <div key={record.id} className="rounded-2xl border border-[#DDEBED] bg-[#F4FBFA] px-4 py-3">
                  <div className="font-semibold">{record.session?.title}</div>
                  <div className="flex items-center gap-1 text-sm text-[#5E737B]"><Clock3 size={15} />{new Date(record.scanned_at).toLocaleString('th-TH')}</div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
        </AnimatePresence>
      </section>

      <nav className="absolute inset-x-0 bottom-0 z-20 flex h-[29cqw] items-center justify-around rounded-t-[7cqw] border-t border-[#DDEBED] bg-white px-[5cqw] shadow-[0_-5px_16px_rgba(20,83,100,.07)]">
        <motion.button whileTap={reduce ? undefined : { scale: .96 }} type="button" onClick={() => setTab('home')} className={`relative flex h-full flex-1 flex-col items-center justify-center gap-1 ${tab === 'home' ? 'text-[#16766E]' : 'text-[#637A83]'}`}>
          <Home className="h-[8cqw] w-[8cqw]" fill={tab === 'home' ? 'currentColor' : 'none'} />
          <span className="text-[clamp(13px,4.8cqw,19px)] font-bold">หน้าแรก</span>
          {tab === 'home' && <motion.span layoutId="home-nav-active" className="absolute bottom-[2cqw] h-[1cqw] w-[20cqw] rounded-full bg-[#16766E]" />}
        </motion.button>
        <motion.button whileTap={reduce ? undefined : { scale: .96 }} type="button" onClick={() => router.push('/history')} className="flex h-full flex-1 flex-col items-center justify-center gap-1 text-[#637A83]">
          <History className="h-[8cqw] w-[8cqw]" />
          <span className="text-[clamp(13px,4.8cqw,19px)] font-semibold">ประวัติ</span>
        </motion.button>
        <motion.button whileTap={reduce ? undefined : { scale: .96 }} type="button" onClick={() => router.push('/account')} className="flex h-full flex-1 flex-col items-center justify-center gap-1 text-[#637A83]">
          <UserRound className="h-[8cqw] w-[8cqw]" />
          <span className="text-[clamp(13px,4.8cqw,19px)] font-semibold">บัญชี</span>
        </motion.button>
      </nav>
    </main>
  )
}
