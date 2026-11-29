'use client'

import { useState, useEffect, useTransition } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { QrsaPanel, QrsaButton, QrsaSkeleton, QrsaSwap, Khram, BackToTopFAB } from '@/components/qrsa/qrsa-motion'
import { CalendarDays, CheckCircle2, ChevronDown, ChevronRight, ChevronUp, Clock3, Filter, Printer, Settings, Smartphone, UserRoundX, Users } from 'lucide-react'
import { UserAvatar } from '@/components/qrsa/UserAvatar'

interface DashboardStats {
  total_members: number
  total_checked: number
  total_absent: number
  walk_in_count: number
}

interface AttendanceRow {
  id: string
  session_id: string
  scanned_at: string
  member: { full_name: string; is_walk_in: boolean; college: { name: string } } | null
}

interface SessionOption {
  id: string
  title: string
  date: string
  is_active?: boolean
  attendance_count?: number
  event: { title: string }
}

const ease = [0.22, 1, 0.36, 1] as const

export default function AdminDashboard() {
  const reduce = useReducedMotion()
  const router = useRouter()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [sessions, setSessions] = useState<SessionOption[]>([])
  const [attendance, setAttendance] = useState<AttendanceRow[]>([])
  const [userCount, setUserCount] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [fetchError, setFetchError] = useState(false)
  const [filterOpen, setFilterOpen] = useState(false)

  const [filterDate, setFilterDate] = useState('')
  const [filterCollege, setFilterCollege] = useState('')
  const [filterSession, setFilterSession] = useState('')
  const [, startTransition] = useTransition()

  useEffect(() => {
    Promise.all([
      fetch('/api/admin/stats').then(r => r.json()),
      fetch('/api/admin/sessions').then(r => r.json()),
      fetch('/api/admin/attendance').then(r => r.json()),
      fetch('/api/admin/users').then(r => r.json()).catch(() => []),
    ]).then(([s, sess, att, users]) => {
      setStats(s)
      setSessions(sess ?? [])
      setAttendance(att ?? [])
      setUserCount(Array.isArray(users) ? users.length : null)
    }).catch(() => setFetchError(true))
      .finally(() => setLoading(false))
  }, [])

  const colleges = Array.from(new Set(
    attendance.map(a => a.member?.college?.name).filter(Boolean)
  )) as string[]

  const filtered = attendance.filter(a => {
    if (filterCollege && a.member?.college?.name !== filterCollege) return false
    if (filterSession && a.session_id !== filterSession) return false
    if (filterDate && new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok' }).format(new Date(a.scanned_at)) !== filterDate) return false
    return true
  })

  const fmtTime = (iso: string) =>
    new Date(iso).toLocaleTimeString('th-TH', { timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit' })

  const hasFilter = !!(filterDate || filterCollege || filterSession)
  const totalMembers = stats?.total_members ?? 0
  const totalChecked = stats?.total_checked ?? 0

  // Session display logic
  const todayBkk = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok' }).format(new Date())
  const activeSessions = sessions.filter(s => s.is_active)
  const upcomingSessions = sessions
    .filter(s => !s.is_active && s.date >= todayBkk)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 2)

  // When filter active: show sessions that match
  const filterSessionObj = filterSession ? sessions.find(s => s.id === filterSession) : null
  const filterDateSessions = filterDate ? sessions.filter(s => s.date === filterDate) : []

  if (fetchError) {
    return (
      <div className="flex flex-col flex-1 items-center justify-center gap-4 py-20">
        <Khram state="offline" className="w-36" />
        <p className="text-sm text-[#4A6B75]">ไม่สามารถโหลดข้อมูลได้</p>
        <QrsaButton onClick={() => window.location.reload()} className="h-11 px-6 rounded-xl bg-[#0D5964] text-white text-sm font-medium">
          ลองอีกครั้ง
        </QrsaButton>
      </div>
    )
  }

  return (
    <div className="flex flex-col flex-1 pb-10">
      {/* Header */}
      <div className="flex flex-col bg-[#E3F6F4] px-5 pb-5 pt-8">
        <div className="flex items-center justify-between">
          <Image src="/qrsa/logo.png" alt="QRsa คิวอาสา" width={90} height={36} className="h-9 w-auto object-contain" priority />
          <div className="flex items-center gap-2">
            <button onClick={() => router.push('/admin/settings')} aria-label="ตั้งค่าระบบ" className="flex h-9 w-9 items-center justify-center rounded-full border border-[#BBD7D8] bg-white">
              <Settings size={15} className="text-[#0D5964]" />
            </button>
            <UserAvatar />
          </div>
        </div>
        <h1 className="mt-4 text-[26px] font-bold tracking-tight text-[#142F3A]">สรุปการเช็กชื่อ</h1>
      </div>

      <div className="px-5 py-4 space-y-4">

        {/* ── Stat cards (minimal palette) ── */}
        {loading ? (
          <div className="grid grid-cols-2 gap-3">
            {[1,2,3,4].map(i => <QrsaSkeleton key={i} className="h-[88px]" />)}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {/* เช็กเข้า */}
            <div className="rounded-2xl border border-[#C9E9E5] bg-[#EEF9F8] p-3.5">
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#4A6B75]">
                <CheckCircle2 size={13} className="text-[#0D7265]" />เช็กเข้า
              </div>
              <div className="text-[28px] font-bold leading-none text-[#0D5964]">
                <QrsaSwap stateKey={String(totalChecked)}>{totalChecked.toLocaleString()}</QrsaSwap>
              </div>
              <div className="mt-1 text-xs text-[#5A8A85]">จาก {totalMembers} คน</div>
            </div>

            {/* ยังไม่เช็ก */}
            <div className="rounded-2xl border border-[#D8E2E4] bg-[#F2F6F7] p-3.5">
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#4A6B75]">
                <UserRoundX size={13} className="text-[#5A7D87]" />ยังไม่เช็ก
              </div>
              <div className="text-[28px] font-bold leading-none text-[#142F3A]">
                <QrsaSwap stateKey={String(stats?.total_absent ?? 0)}>{(stats?.total_absent ?? 0).toLocaleString()}</QrsaSwap>
              </div>
              <div className="mt-1 text-xs text-[#4A6B75]">รายชื่อที่ค้างอยู่</div>
            </div>

            {/* ผู้ใช้ระบบ */}
            <div className="rounded-2xl border border-[#D8E2E4] bg-[#F2F6F7] p-3.5">
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#4A6B75]">
                <Smartphone size={13} className="text-[#5A7D87]" />ผู้ใช้ระบบ
              </div>
              <div className="text-[28px] font-bold leading-none text-[#142F3A]">
                <QrsaSwap stateKey={String(userCount ?? '...')}>
                  {userCount !== null ? userCount.toLocaleString() : '—'}
                </QrsaSwap>
              </div>
              <div className="mt-1 text-xs text-[#4A6B75]">ลงทะเบียน LINE</div>
            </div>

            {/* Walk-in */}
            <div className="rounded-2xl border border-[#D8E2E4] bg-[#F2F6F7] p-3.5">
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#4A6B75]">
                <Clock3 size={13} className="text-[#5A7D87]" />Walk-in
              </div>
              <div className="text-[28px] font-bold leading-none text-[#142F3A]">
                <QrsaSwap stateKey={String(stats?.walk_in_count ?? 0)}>{(stats?.walk_in_count ?? 0).toLocaleString()}</QrsaSwap>
              </div>
              <div className="mt-1 text-xs text-[#4A6B75]">ไม่อยู่ในรายชื่อ</div>
            </div>
          </div>
        )}

        {/* ── Session context panel ── */}
        {!loading && (
          <div className="rounded-2xl border border-[#DDEEF0] bg-white overflow-hidden">
            {hasFilter ? (
              /* Filter active: show matched session(s) details */
              <div className="px-4 py-3">
                <div className="mb-2 text-xs font-semibold text-[#4A6B75] uppercase tracking-wide">รอบที่กรอง</div>
                {filterSessionObj ? (
                  <button
                    onClick={() => router.push(`/admin/sessions/${filterSessionObj.id}`)}
                    className="flex w-full items-center gap-3 rounded-xl bg-[#F3FAFC] px-3 py-2.5 text-left"
                  >
                    <span className={`h-2 w-2 flex-shrink-0 rounded-full ${filterSessionObj.is_active ? 'bg-[#059669] animate-pulse' : 'bg-[#A0BAC0]'}`} />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-[#142F3A] truncate">{filterSessionObj.title}</div>
                      <div className="text-xs text-[#4A6B75]">
                        {filterSessionObj.date} · {filtered.length} คนเช็กแล้ว
                        {filterSessionObj.is_active && <span className="ml-2 font-medium text-[#059669]">กำลังดำเนินการ</span>}
                      </div>
                    </div>
                    <ChevronRight size={15} className="flex-shrink-0 text-[#4A6B75]" />
                  </button>
                ) : filterDate && filterDateSessions.length > 0 ? (
                  <div className="space-y-1.5">
                    {filterDateSessions.map(s => (
                      <button
                        key={s.id}
                        onClick={() => router.push(`/admin/sessions/${s.id}`)}
                        className="flex w-full items-center gap-3 rounded-xl bg-[#F3FAFC] px-3 py-2.5 text-left"
                      >
                        <span className={`h-2 w-2 flex-shrink-0 rounded-full ${s.is_active ? 'bg-[#059669] animate-pulse' : 'bg-[#A0BAC0]'}`} />
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-semibold text-[#142F3A] truncate">{s.title}</div>
                          <div className="text-xs text-[#4A6B75]">
                            {s.is_active ? <span className="font-medium text-[#059669]">กำลังดำเนินการ</span> : 'ปิดแล้ว'}
                          </div>
                        </div>
                        <ChevronRight size={15} className="flex-shrink-0 text-[#4A6B75]" />
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#4A6B75]">กำลังกรองตามวิทยาลัย</p>
                )}
              </div>
            ) : activeSessions.length > 0 ? (
              /* No filter + has active: show active sessions */
              <div className="px-4 py-3">
                <div className="mb-2 text-xs font-semibold text-[#4A6B75] uppercase tracking-wide">รอบที่กำลังดำเนินการ</div>
                <div className="space-y-1.5">
                  {activeSessions.map(s => (
                    <button
                      key={s.id}
                      onClick={() => router.push(`/admin/sessions/${s.id}`)}
                      className="flex w-full items-center gap-3 rounded-xl bg-[#EEF9F8] px-3 py-2.5 text-left"
                    >
                      <span className="h-2 w-2 flex-shrink-0 rounded-full bg-[#059669] animate-pulse" />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold text-[#142F3A] truncate">{s.title}</div>
                        <div className="text-xs text-[#059669] font-medium">{s.date} · กำลังเปิดรับเช็กชื่อ</div>
                      </div>
                      <ChevronRight size={15} className="flex-shrink-0 text-[#4A6B75]" />
                    </button>
                  ))}
                </div>
              </div>
            ) : upcomingSessions.length > 0 ? (
              /* No filter + no active: show upcoming */
              <div className="px-4 py-3">
                <div className="mb-2 text-xs font-semibold text-[#4A6B75] uppercase tracking-wide">รอบที่กำลังจะมาถึง</div>
                <div className="space-y-1.5">
                  {upcomingSessions.map(s => (
                    <button
                      key={s.id}
                      onClick={() => router.push(`/admin/sessions/${s.id}`)}
                      className="flex w-full items-center gap-3 rounded-xl bg-[#F3FAFC] px-3 py-2.5 text-left"
                    >
                      <CalendarDays size={15} className="flex-shrink-0 text-[#4A6B75]" />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold text-[#142F3A] truncate">{s.title}</div>
                        <div className="text-xs text-[#4A6B75]">{s.date}</div>
                      </div>
                      <ChevronRight size={15} className="flex-shrink-0 text-[#4A6B75]" />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              /* No sessions at all */
              <div className="px-4 py-3 text-xs text-[#A0BAC0]">ยังไม่มีรอบที่กำหนดไว้</div>
            )}
          </div>
        )}

        {/* ── Filter bar (collapsible) ── */}
        <div className="rounded-2xl border border-[#DDEEF0] bg-white overflow-hidden">
          <button
            onClick={() => setFilterOpen(v => !v)}
            className="flex w-full items-center justify-between px-4 py-3 text-sm font-semibold text-[#142F3A]"
          >
            <div className="flex items-center gap-2">
              <Filter size={15} className="text-[#0D5964]" />
              <span>กรองข้อมูล</span>
              {hasFilter && (
                <span className="rounded-full bg-[#0D5964] px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {[filterDate, filterCollege, filterSession].filter(Boolean).length}
                </span>
              )}
            </div>
            {filterOpen ? <ChevronUp size={16} className="text-[#4A6B75]" /> : <ChevronDown size={16} className="text-[#4A6B75]" />}
          </button>

          <AnimatePresence initial={false}>
            {filterOpen && (
              <motion.div
                initial={reduce ? false : { height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: reduce ? 0 : 0.2, ease }}
                className="overflow-hidden"
              >
                <div className="space-y-2.5 border-t border-[#DDEEF0] px-4 pb-4 pt-3">
                  <div className="flex items-center gap-2 rounded-xl border border-[#DDEEF0] bg-[#F9FDFD] px-3 py-2">
                    <CalendarDays size={14} className="text-[#0D5964] flex-shrink-0" />
                    <input
                      type="date"
                      value={filterDate}
                      onChange={e => startTransition(() => setFilterDate(e.target.value))}
                      className="flex-1 text-sm text-[#142F3A] outline-none bg-transparent"
                    />
                  </div>
                  <select
                    value={filterCollege}
                    onChange={e => startTransition(() => setFilterCollege(e.target.value))}
                    className="w-full rounded-xl border border-[#DDEEF0] bg-[#F9FDFD] px-3 py-2 text-sm text-[#142F3A] outline-none"
                  >
                    <option value="">ทุกวิทยาลัย</option>
                    {colleges.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <select
                    value={filterSession}
                    onChange={e => startTransition(() => setFilterSession(e.target.value))}
                    className="w-full rounded-xl border border-[#DDEEF0] bg-[#F9FDFD] px-3 py-2 text-sm text-[#142F3A] outline-none"
                  >
                    <option value="">ทุกรอบ</option>
                    {sessions.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
                  </select>
                  {hasFilter && (
                    <button
                      onClick={() => startTransition(() => { setFilterDate(''); setFilterCollege(''); setFilterSession('') })}
                      className="text-xs font-medium text-[#E16A5D]"
                    >
                      ล้างตัวกรอง
                    </button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* ── Attendance table ── */}
        <QrsaPanel>
          <div className="rounded-2xl border border-[#DDEEF0] bg-white overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#DDEEF0] px-4 py-3">
              <div className="flex items-center gap-2">
                <Users size={15} className="text-[#0D5964]" />
                <span className="text-sm font-semibold text-[#142F3A]">รายการเช็กชื่อ</span>
                <QrsaSwap stateKey={String(filtered.length)}>
                  <span className="rounded-full bg-[#DDF6F5] px-2 py-0.5 text-xs font-bold text-[#0D5964]">{filtered.length}</span>
                </QrsaSwap>
              </div>
              <QrsaButton
                onClick={() => router.push('/admin/reports')}
                className="flex items-center gap-1.5 rounded-xl bg-[#0D5964] px-3 py-2 text-xs font-semibold text-white"
              >
                <Printer size={13} />
                พิมพ์
              </QrsaButton>
            </div>

            <div className="grid grid-cols-[2rem_1fr_auto_auto] gap-2 border-b border-[#DDEEF0] bg-[#F3FAFC] px-4 py-2 text-xs font-semibold text-[#4A6B75]">
              <span>#</span>
              <span>ชื่อ-สกุล / วิทยาลัย</span>
              <span>เวลา</span>
              <span>สถานะ</span>
            </div>

            {loading ? (
              <div className="p-4 space-y-2">
                {[1,2,3,4,5].map(i => <QrsaSkeleton key={i} className="h-10" />)}
              </div>
            ) : filtered.length === 0 ? (
              <div className="py-14 flex flex-col items-center gap-3">
                <Khram state="empty" className="w-24" />
                <p className="text-sm text-[#4A6B75]">ยังไม่มีรายการเช็กชื่อ</p>
              </div>
            ) : (
              <>
                {filtered.slice(0, 100).map((row, idx) => (
                  <div
                    key={row.id}
                    className={`grid grid-cols-[2rem_1fr_auto_auto] items-center gap-2 border-b border-[#F3FAFC] px-4 py-3 last:border-0 ${idx % 2 === 0 ? 'bg-white' : 'bg-[#F9FDFD]'}`}
                  >
                    <span className="text-xs text-[#4A6B75] font-mono tabular-nums">{idx + 1}</span>
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate text-[#142F3A]">{row.member?.full_name ?? '—'}</div>
                      <div className="text-xs text-[#4A6B75] truncate">{row.member?.college?.name ?? '—'}</div>
                    </div>
                    <span className="text-xs text-[#142F3A] tabular-nums">{fmtTime(row.scanned_at)}</span>
                    <span>
                      {row.member?.is_walk_in
                        ? <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#F3EFDF] text-[#8A6800]">Walk-in</span>
                        : <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#DFF2EE] text-[#0D7265]">เข้า</span>
                      }
                    </span>
                  </div>
                ))}

                {filtered.length > 100 && (
                  <div className="border-t border-[#DDEEF0] px-4 py-3 text-center text-xs text-[#4A6B75]">
                    แสดง 100 จาก{' '}
                    <QrsaSwap stateKey={String(filtered.length)}>
                      <span className="font-semibold text-[#0D5964]">{filtered.length}</span>
                    </QrsaSwap>
                    {' '}รายการ —{' '}
                    <button onClick={() => router.push('/admin/reports')} className="text-[#0D5964] underline">ดูรายงานเต็ม</button>
                  </div>
                )}
              </>
            )}
          </div>
        </QrsaPanel>
      </div>

      <BackToTopFAB bottomOffset={76} />
    </div>
  )
}
