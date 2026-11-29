'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { QrsaHeader, qrsaButtonClass, qrsaCardClass } from '@/components/qrsa/qrsa-layout'
import type { Session } from '@/lib/types'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { QrsaButton, QrsaPanel } from '@/components/qrsa/qrsa-motion'
import { ChevronDown } from 'lucide-react'

interface SessionWithEvent extends Omit<Session, 'event'> {
  event: { title: string; date_start: string; date_end: string }
  attendance_count: number
}

export default function StaffSessionsPage() {
  const reduce = useReducedMotion()
  const router = useRouter()
  const [sessions, setSessions] = useState<SessionWithEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [offline, setOffline] = useState(false)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [station, setStation] = useState(1)

  const load = () => {
    setLoading(true)
    setOffline(false)
    fetch('/api/sessions/active')
      .then(r => { if (!r.ok) throw new Error(); return r.json() })
      .then(data => setSessions(Array.isArray(data) ? data : []))
      .catch(() => setOffline(true))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    const saved = localStorage.getItem('qrsa_station')
    queueMicrotask(() => {
      if (saved) setStation(parseInt(saved, 10) || 1)
      void load()
    })
  }, [])

  if (loading) {
    return (
      <main className="qrsa-design min-h-[100dvh] flex-1 bg-[#F3FAFC] pb-[84px] text-[#142F3A]">
        <QrsaHeader eyebrow="เจ้าหน้าที่" title="QR สถานี" subtitle="รอสักครู่" />
        <div className="space-y-3 px-5 py-5">
          {[1, 2].map(i => <div key={i} className="h-20 animate-pulse rounded-[20px] bg-[#DCECEF]" />)}
        </div>
      </main>
    )
  }

  if (offline) {
    return (
      <main className="qrsa-design flex min-h-[100dvh] flex-1 flex-col items-center justify-center bg-[#EEF5F6] px-6 pb-[84px] text-center text-[#142F3A]">
        <h1 className="text-3xl font-bold">เชื่อมต่อไม่ได้</h1>
        <p className="mt-2 text-[#52717B]">ตรวจสอบอินเทอร์เน็ตแล้วลองอีกครั้ง</p>
        <Image src="/qrsa/offline.webp" alt="" width={220} height={220} className="my-8 h-52 w-52 object-contain" />
        <button onClick={load} className={qrsaButtonClass}>ลองอีกครั้ง</button>
      </main>
    )
  }

  if (!sessions.length) {
    return (
      <main className="qrsa-design flex min-h-[100dvh] flex-1 flex-col items-center justify-center bg-[#E8F7F4] px-6 pb-[84px] text-center text-[#142F3A]">
        <h1 className="text-3xl font-bold">ยังไม่มีรอบที่เปิดอยู่</h1>
        <p className="mt-2 text-[#52717B]">เมื่อผู้ดูแลเปิดรอบ รายการจะแสดงที่นี่</p>
        <Image src="/qrsa/empty.webp" alt="" width={220} height={220} className="my-8 h-52 w-52 object-contain" />
        <button onClick={load} className={qrsaButtonClass}>โหลดข้อมูลใหม่</button>
      </main>
    )
  }

  return (
    <main className="qrsa-design min-h-[100dvh] flex-1 bg-[#F3FAFC] pb-[84px] text-[#142F3A]">
      <QrsaHeader eyebrow="เจ้าหน้าที่" title="QR สถานี" subtitle="เลือกรอบที่ต้องการเปิด" art="/qrsa/station.webp" />
      <div className="space-y-3 px-5 py-5">
        {sessions.map(session => {
          const isOpen = expandedId === session.id
          return (
            <div key={session.id}>
              <QrsaPanel>
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : session.id)}
                  className="w-full text-left"
                  aria-expanded={isOpen}
                >
                  <section className={qrsaCardClass}>
                    <div className="flex items-start gap-3">
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-lg font-bold">{session.title}</h3>
                        <p className="mt-0.5 truncate text-sm text-[#52717B]">{session.event?.title}</p>
                        <p className="mt-1 text-xs text-[#8AACB5]">QR หมุนทุก {session.qr_interval_seconds} วินาที</p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-2">
                        <span className="rounded-full bg-[#D6F0EA] px-3 py-1 text-sm font-bold text-[#0D6670]">
                          {session.attendance_count} คน
                        </span>
                        <motion.div
                          animate={{ rotate: isOpen ? 180 : 0 }}
                          transition={{ duration: reduce ? 0 : .2 }}
                        >
                          <ChevronDown className="h-5 w-5 text-[#8AACB5]" />
                        </motion.div>
                      </div>
                    </div>
                  </section>
                </button>
              </QrsaPanel>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    key="picker"
                    initial={reduce ? false : { opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: reduce ? 0 : .22, ease: [.22, 1, .36, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="mt-2 rounded-[20px] bg-white px-4 pb-4 pt-3 shadow-sm">
                      <p className="mb-3 text-sm font-bold text-[#142F3A]">เลือกสถานีของคุณ</p>
                      <div className="grid grid-cols-5 gap-2">
                        {Array.from({ length: 20 }, (_, i) => i + 1).map(n => (
                          <motion.button
                            key={n}
                            type="button"
                            onClick={() => setStation(n)}
                            aria-pressed={station === n}
                            whileTap={reduce ? undefined : { scale: .9 }}
                            animate={{ scale: station === n ? 1.06 : 1 }}
                            className={`aspect-square min-h-10 rounded-full text-sm font-bold transition-colors ${
                              station === n ? 'bg-[#0D6670] text-white' : 'bg-[#EEF5F6] text-[#0D6670]'
                            }`}
                          >
                            {n}
                          </motion.button>
                        ))}
                      </div>
                      <QrsaButton
                        onClick={() => {
                          localStorage.setItem('qrsa_station', String(station))
                          localStorage.setItem('qrsa_qr_url', `/staff/${session.id}/station/${station}`)
                          router.push(`/staff/${session.id}/station/${station}`)
                        }}
                        className={`${qrsaButtonClass} mt-4`}
                      >
                        เปิด QR สถานี {station}
                      </QrsaButton>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )
        })}
      </div>
    </main>
  )
}
