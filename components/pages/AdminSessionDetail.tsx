'use client'

import { useCallback, useState, useEffect, useRef, use, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { QrsaPanel, QrsaSkeleton, QrsaSwap, BackToTopFAB } from '@/components/qrsa/qrsa-motion'
import { ArrowLeft, Users, ToggleLeft, ToggleRight, Clock, Search } from 'lucide-react'

interface SessionInfo {
  id: string
  title: string
  date: string
  is_active: boolean
  qr_interval_seconds: number
  event: { title: string }
}

interface AttendanceEntry {
  id: string
  scanned_at: string
  station_id: string
  member: { full_name: string; position: string; college: { name: string } }
  user: { display_name: string }
}

const thTime = new Intl.DateTimeFormat('th-TH', {
  timeZone: 'Asia/Bangkok',
  timeStyle: 'short',
})

const ease = [0.22, 1, 0.36, 1] as const

export default function AdminSessionDetail({ paramsPromise }: { paramsPromise: Promise<{ sessionId: string }> }) {
  const { sessionId } = use(paramsPromise)
  const reduce = useReducedMotion()
  const router = useRouter()
  const [session, setSession] = useState<SessionInfo | null>(null)
  const [entries, setEntries] = useState<AttendanceEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [toggling, setToggling] = useState(false)
  const [search, setSearch] = useState('')
  const [, startTransition] = useTransition()

  const initialized = useRef(false)
  const knownIds = useRef(new Set<string>())

  const loadData = useCallback(async () => {
    const [sRes, aRes] = await Promise.all([
      fetch(`/api/sessions/${sessionId}`).then(r => r.json()),
      fetch(`/api/admin/attendance?session_id=${sessionId}`).then(r => r.json()),
    ])
    setSession(sRes)
    const all: AttendanceEntry[] = aRes ?? []

    if (!initialized.current) {
      initialized.current = true
      all.forEach(e => knownIds.current.add(e.id))
      setEntries(all)
      setLoading(false)
      return
    }

    const newOnes = all.filter(e => !knownIds.current.has(e.id))
    if (newOnes.length > 0) {
      newOnes.forEach(e => knownIds.current.add(e.id))
      setEntries(prev => [...newOnes, ...prev])
    }
    setLoading(false)
  }, [sessionId])

  useEffect(() => { queueMicrotask(loadData) }, [loadData])

  useEffect(() => {
    const interval = window.setInterval(loadData, 3000)
    return () => window.clearInterval(interval)
  }, [loadData])

  const toggleActive = async () => {
    if (!session) return
    setToggling(true)
    await fetch(`/api/sessions/${sessionId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_active: !session.is_active }),
    })
    setSession(s => s ? { ...s, is_active: !s.is_active } : null)
    setToggling(false)
  }

  const filtered = search
    ? entries.filter(e =>
        e.member?.full_name?.includes(search) ||
        e.member?.college?.name?.includes(search)
      )
    : entries

  return (
    <div className="flex flex-col flex-1 pb-8">
      <div className="relative overflow-hidden bg-[#E3F6F4] px-5 pb-5 pt-8 text-[#142F3A]">
        <Image src="/qrsa/radio.webp" alt="" width={130} height={130} className="absolute right-1 top-2 h-28 w-28 object-contain opacity-90" />
        <div className="relative z-10 mb-4 flex items-center gap-3 pr-20">
          <button onClick={() => router.push('/admin/events')} className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
            <ArrowLeft size={16} />
          </button>
          {loading ? (
            <div className="space-y-1">
              <QrsaSkeleton className="h-5 w-32 bg-white/20" />
              <QrsaSkeleton className="h-3 w-24 bg-white/20" />
            </div>
          ) : (
            <div>
              <div className="font-bold">{session?.title}</div>
              <div className="text-xs opacity-70">{session?.event?.title} · {session?.date}</div>
            </div>
          )}
        </div>

        {/* Stats */}
        <div className="flex gap-3">
          <div className="flex-1 bg-white/15 rounded-xl p-3 text-center">
            <div className="text-2xl font-bold">
              <QrsaSwap stateKey={String(entries.length)}>{entries.length}</QrsaSwap>
            </div>
            <div className="text-xs opacity-70">เช็กชื่อแล้ว</div>
          </div>
          <div className="flex-1 bg-white/15 rounded-xl p-3 text-center">
            <div className="text-sm font-semibold flex items-center justify-center gap-1">
              <Clock size={12} />
              {session?.qr_interval_seconds}s
            </div>
            <div className="text-xs opacity-70">QR interval</div>
          </div>
          <div className="flex-1 bg-white/15 rounded-xl p-3 flex flex-col items-center justify-center gap-1">
            <button onClick={toggleActive} disabled={toggling} className="flex items-center gap-1">
              {session?.is_active
                ? <ToggleRight size={22} className="text-[#A8DED6]" />
                : <ToggleLeft size={22} className="text-white/40" />
              }
            </button>
            <div className="text-xs opacity-70">{session?.is_active ? 'เปิดอยู่' : 'ปิดแล้ว'}</div>
          </div>
        </div>
      </div>

      <div className="space-y-3 px-5 py-5">
        {/* Search + count */}
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#4A6B75]" />
            <input
              className="w-full rounded-xl border border-[#DDEEF0] bg-white py-2.5 pl-9 pr-4 text-sm outline-none focus:border-[#0D5964]"
              placeholder="ค้นหาชื่อ, วิทยาลัย..."
              value={search}
              onChange={e => startTransition(() => setSearch(e.target.value))}
            />
          </div>
          <div className="flex items-center gap-1.5 text-xs text-[#4A6B75] flex-shrink-0">
            <Users size={13} />
            <QrsaSwap stateKey={String(filtered.length)}>
              <span>{filtered.length}</span>
            </QrsaSwap>
            {search ? ` / ${entries.length}` : ' คน'}
          </div>
        </div>

        {loading ? (
          <div className="space-y-2">{[1,2,3].map(i => <QrsaSkeleton key={i} className="h-14" />)}</div>
        ) : filtered.length === 0 ? (
          <p className="text-center text-sm text-[#4A6B75] py-8">
            {search ? 'ไม่พบรายชื่อที่ตรงกัน' : 'ยังไม่มีการเช็กชื่อ'}
          </p>
        ) : (
          <div className="space-y-1.5">
            <AnimatePresence initial={false}>
              {filtered.map((entry, i) => (
                <motion.div
                  key={entry.id}
                  layout
                  initial={reduce ? false : { opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: reduce ? 0 : 0.22, ease }}
                >
                  <div className="bg-white rounded-xl border border-[#DDEEF0] px-3 py-2.5 flex items-center gap-3">
                    <div className="text-xs text-[#4A6B75] w-6 flex-shrink-0 font-mono tabular-nums">
                      {entries.length - entries.indexOf(entry)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">
                        {entry.member?.full_name ?? entry.user?.display_name}
                      </div>
                      <div className="text-xs text-[#4A6B75] truncate">
                        {entry.member?.college?.name}
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <div className="text-xs font-mono text-[#0D5964] font-semibold">
                        {thTime.format(new Date(entry.scanned_at))}
                      </div>
                      <div className="text-xs text-[#4A6B75]">สถานี {entry.station_id}</div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      <BackToTopFAB bottomOffset={8} />
    </div>
  )
}
