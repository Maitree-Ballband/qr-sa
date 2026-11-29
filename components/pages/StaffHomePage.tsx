'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { QrsaHeader, qrsaButtonClass, qrsaCardClass } from '@/components/qrsa/qrsa-layout'
import type { Session } from '@/lib/types'
import { QrsaPanel } from '@/components/qrsa/qrsa-motion'

interface SessionWithEvent extends Omit<Session, 'event'> {
  event: { title: string; date_start: string; date_end: string }
  attendance_count: number
}

export default function StaffHomePage() {
  const [sessions, setSessions] = useState<SessionWithEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [offline, setOffline] = useState(false)

  const load = () => {
    setLoading(true)
    setOffline(false)
    fetch('/api/sessions/active', { signal: AbortSignal.timeout(10_000) })
      .then(r => { if (!r.ok) throw new Error(); return r.json() })
      .then(data => setSessions(Array.isArray(data) ? data : []))
      .catch(() => setOffline(true))
      .finally(() => setLoading(false))
  }

  useEffect(() => { queueMicrotask(load) }, [])

  if (loading) {
    return (
      <main className="qrsa-design min-h-[100dvh] flex-1 bg-[#F3FAFC] pb-[84px] text-[#142F3A]" aria-busy="true">
        <QrsaHeader title="ภาพรวม" subtitle="รอสักครู่" />
        <div className="space-y-3 px-5 py-5">{[1, 2].map(i => <div key={i} className="h-20 animate-pulse rounded-[20px] bg-[#DCECEF]" />)}</div>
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

  const dateLabel = new Date(sessions[0].date).toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric' })

  return (
    <main className="qrsa-design min-h-[100dvh] flex-1 bg-[#F3FAFC] pb-[84px] text-[#142F3A]">
      <QrsaHeader title="ภาพรวม" subtitle={dateLabel} art="/qrsa/station.webp" />
      <div className="space-y-3 px-5 py-5">
        <h2 className="px-1 text-sm font-bold text-[#52717B]">รอบที่กำลังดำเนินการ</h2>
        {sessions.map(session => (
          <QrsaPanel key={session.id}>
            <section className={qrsaCardClass}>
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-bold">{session.title}</h3>
                  <p className="mt-0.5 truncate text-sm text-[#52717B]">{session.event?.title}</p>
                </div>
                <div className="shrink-0 text-right">
                  <span className="rounded-full bg-[#D6F0EA] px-3 py-1 text-sm font-bold text-[#0D6670]">
                    {session.attendance_count} คน
                  </span>
                  <p className="mt-1 text-xs text-[#8AACB5]">เช็กชื่อแล้ว</p>
                </div>
              </div>
            </section>
          </QrsaPanel>
        ))}
      </div>
    </main>
  )
}
