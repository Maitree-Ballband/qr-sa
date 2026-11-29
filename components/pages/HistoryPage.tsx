'use client'

import { useEffect, useMemo, useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { QrsaHeader, UserBottomNav, qrsaCardClass } from '@/components/qrsa/qrsa-layout'
import { QrsaButton, QrsaPanel, QrsaStagger, QrsaStaggerItem, BackToTopFAB } from '@/components/qrsa/qrsa-motion'
import { ChevronDown } from 'lucide-react'

interface AttendanceRecord {
  id: string
  scanned_at: string
  session: { title: string; event: { title: string } }
}

const GROUPS_PER_PAGE = 5

export default function HistoryPage() {
  const router = useRouter()
  const [records, setRecords] = useState<AttendanceRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [offline, setOffline] = useState(false)
  const [groupPage, setGroupPage] = useState(1)

  const load = () => {
    setLoading(true)
    setOffline(false)
    fetch('/api/attendance/history')
      .then(response => {
        if (!response.ok) throw new Error()
        return response.json()
      })
      .then(data => setRecords(Array.isArray(data) ? data : []))
      .catch(() => setOffline(true))
      .finally(() => setLoading(false))
  }

  useEffect(() => { queueMicrotask(load) }, [])

  const groups = useMemo(() => {
    const grouped = new Map<string, AttendanceRecord[]>()
    records.forEach(record => {
      const label = new Intl.DateTimeFormat('th-TH', { timeZone: 'Asia/Bangkok', day: 'numeric', month: 'long' }).format(new Date(record.scanned_at))
      grouped.set(label, [...(grouped.get(label) ?? []), record])
    })
    return Array.from(grouped.entries())
  }, [records])

  return (
    <main className="qrsa-design min-h-[100dvh] flex-1 bg-[#F3FAFC] pb-24 text-[#142F3A]">
      <QrsaHeader eyebrow="ผู้เข้าร่วม" title="ประวัติการเช็กชื่อ" subtitle="เรียงตามเวลาล่าสุด" art="/qrsa/journal.webp" />

      {loading ? (
        <div className="space-y-4 px-5 py-5" aria-busy="true">
          {[1, 2, 3].map(item => <div key={item} className="h-24 animate-pulse rounded-[20px] bg-[#DCECEF]" />)}
        </div>
      ) : offline ? (
        <section className="flex flex-col items-center px-6 py-16 text-center">
          <h2 className="text-3xl font-bold">เชื่อมต่อไม่ได้</h2>
          <p className="mt-2 text-[#52717B]">ตรวจสอบอินเทอร์เน็ตแล้วลองอีกครั้ง</p>
          <Image src="/qrsa/offline.webp" alt="" width={220} height={220} className="my-8 h-48 w-48 object-contain" />
          <QrsaButton onClick={load} className="min-h-12 w-full rounded-2xl bg-[#0D6670] font-bold text-white">ลองอีกครั้ง</QrsaButton>
        </section>
      ) : records.length === 0 ? (
        <section className="flex flex-col items-center px-6 py-14 text-center">
          <h2 className="text-3xl font-bold">ยังไม่มีรายการ</h2>
          <p className="mt-2 text-[#52717B]">รายการที่บันทึกแล้วจะแสดงที่นี่</p>
          <Image src="/qrsa/empty.webp" alt="" width={230} height={230} className="my-8 h-48 w-48 object-contain" />
          <QrsaButton onClick={() => router.push('/home')} className="min-h-12 w-full rounded-2xl bg-[#0D6670] font-bold text-white">กลับหน้าหลัก</QrsaButton>
        </section>
      ) : (() => {
        const visibleGroups = groups.slice(0, groupPage * GROUPS_PER_PAGE)
        const hasMoreGroups = groups.length > visibleGroups.length
        return (
          <div className="space-y-5 px-5 py-5">
            <QrsaStagger className="space-y-5">
              {visibleGroups.map(([date, items]) => (
                <QrsaStaggerItem key={date}><section className="space-y-2">
                  <h2 className="px-1 text-xl font-bold">{date}</h2>
                  {items.map(record => (
                    <QrsaPanel key={record.id} interactive><article className={qrsaCardClass}>
                      <h3 className="text-lg font-bold">{record.session?.title}</h3>
                      <div className="mt-1 flex items-center justify-between gap-3 text-sm text-[#52717B]">
                        <span className="truncate">{record.session?.event?.title}</span>
                        <time className="flex-none font-semibold tabular-nums">
                          {new Date(record.scanned_at).toLocaleTimeString('th-TH', { timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit' })}
                        </time>
                      </div>
                    </article></QrsaPanel>
                  ))}
                </section></QrsaStaggerItem>
              ))}
            </QrsaStagger>

            {hasMoreGroups && (
              <QrsaButton
                onClick={() => setGroupPage(p => p + 1)}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[#CFE1E4] bg-white py-3 text-sm font-medium text-[#0D6670]"
              >
                <ChevronDown size={16} />
                แสดงเพิ่ม ({groups.length - visibleGroups.length} วัน)
              </QrsaButton>
            )}

            <BackToTopFAB bottomOffset={76} />
          </div>
        )
      })()}

      <UserBottomNav current="history" />
    </main>
  )
}

