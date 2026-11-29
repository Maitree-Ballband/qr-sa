'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { QrsaCollapse, QrsaPanel, QrsaButton, QrsaStatus, QrsaSkeleton, Khram, BackToTopFAB } from '@/components/qrsa/qrsa-motion'
import { ArrowLeft, Calendar, ChevronDown, ChevronUp, Plus, Trash2, ToggleLeft, ToggleRight } from 'lucide-react'
import type { Event, Session } from '@/lib/types'

interface SessionWithCount extends Session {
  attendance_count: number
}

interface EventWithSessions extends Event {
  sessions: SessionWithCount[]
}

const ease = [0.22, 1, 0.36, 1] as const

function SessionRow({
  session,
  onToggle,
  onDelete,
  toggling,
}: {
  session: SessionWithCount
  onToggle: () => void
  onDelete: () => void
  toggling: boolean
}) {
  const [confirmDelete, setConfirmDelete] = useState(false)
  const reduce = useReducedMotion()

  return (
    <div className="flex items-center justify-between gap-2 border-b border-[#F3FAFC] px-4 py-3 last:border-0">
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium text-[#142F3A] truncate">{session.title}</div>
        <div className="text-xs text-[#4A6B75]">
          {session.date} · {session.attendance_count} คน · QR {session.qr_interval_seconds} วิ
        </div>
      </div>

      <div className="flex flex-shrink-0 items-center gap-1.5">
        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
          session.is_active ? 'bg-[#A8DED6] text-[#0D5964]' : 'bg-[#DDEEF0] text-[#4A6B75]'
        }`}>
          {session.is_active ? 'เปิด' : 'ปิด'}
        </span>

        <QrsaButton
          onClick={onToggle}
          disabled={toggling}
          aria-label={session.is_active ? 'ปิด Session' : 'เปิด Session'}
          className="flex h-10 w-10 items-center justify-center rounded-xl text-[#0D5964]"
        >
          {toggling
            ? <QrsaStatus busy><span className="sr-only">กำลังอัปเดต</span></QrsaStatus>
            : session.is_active
              ? <ToggleRight size={22} />
              : <ToggleLeft size={22} className="text-[#A0BAC0]" />
          }
        </QrsaButton>

        <AnimatePresence mode="wait" initial={false}>
          {confirmDelete ? (
            <motion.div
              key="confirm"
              initial={reduce ? false : { opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 8 }}
              transition={{ duration: 0.15, ease }}
              className="flex items-center gap-1"
            >
              {session.attendance_count > 0 ? (
                <span className="text-[11px] text-[#E16A5D] font-medium">มี {session.attendance_count} คน</span>
              ) : (
                <>
                  <button
                    onClick={() => { onDelete(); setConfirmDelete(false) }}
                    className="rounded-lg bg-[#FCE4DE] px-2.5 py-1.5 text-[11px] font-semibold text-[#C0392B]"
                  >
                    ยืนยันลบ
                  </button>
                  <button
                    onClick={() => setConfirmDelete(false)}
                    className="rounded-lg border border-[#DDEEF0] px-2 py-1.5 text-[11px] text-[#4A6B75]"
                  >
                    ยกเลิก
                  </button>
                </>
              )}
            </motion.div>
          ) : (
            <motion.button
              key="trash"
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.1 }}
              onClick={() => setConfirmDelete(true)}
              aria-label="ลบรอบนี้"
              className="flex h-10 w-10 items-center justify-center rounded-xl text-[#C0BAB8] hover:bg-red-50 hover:text-[#E16A5D]"
            >
              <Trash2 size={16} />
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

function EventCard({
  event,
  defaultOpen,
  onToggleSession,
  onDeleteSession,
  onDeleteEvent,
  onAddSession,
  toggling,
  showNewSession,
  sessionForm,
  setSessionForm,
  submitting,
}: {
  event: EventWithSessions
  defaultOpen: boolean
  onToggleSession: (id: string, current: boolean) => void
  onDeleteSession: (id: string) => void
  onDeleteEvent: () => void
  onAddSession: (e: React.FormEvent) => void
  toggling: string | null
  showNewSession: boolean
  sessionForm: { title: string; date: string; start_time: string; end_time: string; qr_interval_seconds: number }
  setSessionForm: React.Dispatch<React.SetStateAction<{ title: string; date: string; start_time: string; end_time: string; qr_interval_seconds: number }>>
  submitting: boolean
}) {
  const [open, setOpen] = useState(defaultOpen)
  const [confirmDeleteEvent, setConfirmDeleteEvent] = useState(false)
  const reduce = useReducedMotion()
  const hasAttendance = event.sessions.some(s => s.attendance_count > 0)
  const totalAttendance = event.sessions.reduce((s, sess) => s + sess.attendance_count, 0)
  const activeCount = event.sessions.filter(s => s.is_active).length

  const inputClass = "w-full rounded-xl border border-[#DDEEF0] bg-white px-4 py-3 text-sm outline-none focus:border-[#0D5964]"

  return (
    <div className="rounded-2xl border border-[#DDEEF0] bg-white overflow-hidden">
      {/* Event header */}
      <button
        onClick={() => setOpen(v => !v)}
        className="flex w-full items-start gap-3 px-4 py-4 text-left"
      >
        <div className="mt-0.5 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-[#DDF6F5] text-[#0D5964]">
          <Calendar size={17} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="font-semibold text-[#142F3A] leading-snug">{event.title}</div>
          <div className="mt-0.5 text-xs text-[#4A6B75]">
            {event.date_start} ถึง {event.date_end}
          </div>
          <div className="mt-1 flex flex-wrap gap-1.5">
            <span className="rounded-full bg-[#DDEEF0] px-2 py-0.5 text-[11px] font-medium text-[#4A6B75]">
              {event.sessions.length} รอบ
            </span>
            {totalAttendance > 0 && (
              <span className="rounded-full bg-[#DDF7EA] px-2 py-0.5 text-[11px] font-medium text-[#168C61]">
                {totalAttendance} คนเช็กแล้ว
              </span>
            )}
            {activeCount > 0 && (
              <span className="rounded-full bg-[#A8DED6] px-2 py-0.5 text-[11px] font-semibold text-[#0D5964]">
                {activeCount} รอบเปิดอยู่
              </span>
            )}
          </div>
        </div>
        <div className="ml-1 flex-shrink-0 text-[#4A6B75]">
          {open ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </div>
      </button>

      {/* Collapsible body */}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={reduce ? false : { height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.22, ease }}
            className="overflow-hidden"
          >
            <div className="border-t border-[#F3FAFC]">
              {/* Description */}
              {event.description && (
                <p className="px-4 pb-3 pt-2 text-xs text-[#4A6B75]">{event.description}</p>
              )}

              {/* Sessions */}
              {event.sessions.length === 0 ? (
                <div className="px-4 py-3 text-xs text-[#A0BAC0]">ยังไม่มีรอบ</div>
              ) : (
                <div>
                  {event.sessions.map(session => (
                    <SessionRow
                      key={session.id}
                      session={session}
                      onToggle={() => onToggleSession(session.id, session.is_active)}
                      onDelete={() => onDeleteSession(session.id)}
                      toggling={toggling === session.id}
                    />
                  ))}
                </div>
              )}

              {/* Add session form / button */}
              {showNewSession ? (
                <form onSubmit={onAddSession} className="border-t border-[#DDEEF0] p-4 space-y-2.5">
                  <h4 className="text-sm font-semibold text-[#142F3A]">เพิ่มรอบใหม่</h4>
                  <input
                    className={inputClass}
                    placeholder="ชื่อรอบ เช่น Day 1 - Opening *"
                    value={sessionForm.title}
                    onChange={e => setSessionForm(f => ({ ...f, title: e.target.value }))}
                    required
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-xs text-[#4A6B75]">วันที่</label>
                      <input type="date" className={inputClass} value={sessionForm.date} onChange={e => setSessionForm(f => ({ ...f, date: e.target.value }))} required />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-[#4A6B75]">QR หมุนทุก (วินาที)</label>
                      <input type="number" min={15} max={300} className={inputClass} value={sessionForm.qr_interval_seconds} onChange={e => setSessionForm(f => ({ ...f, qr_interval_seconds: parseInt(e.target.value) }))} />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-xs text-[#4A6B75]">เวลาเริ่ม</label>
                      <input type="time" className={inputClass} value={sessionForm.start_time} onChange={e => setSessionForm(f => ({ ...f, start_time: e.target.value }))} />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-[#4A6B75]">เวลาสิ้นสุด</label>
                      <input type="time" className={inputClass} value={sessionForm.end_time} onChange={e => setSessionForm(f => ({ ...f, end_time: e.target.value }))} />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <QrsaButton type="submit" busy={submitting} className="flex-1 h-10 rounded-xl bg-[#0D5964] text-white text-sm font-medium">
                      {submitting ? <QrsaStatus busy>บันทึก...</QrsaStatus> : 'บันทึก'}
                    </QrsaButton>
                    <button type="button" onClick={() => setSessionForm(f => ({ ...f, title: '' }))} className="px-3 h-10 rounded-xl border border-[#DDEEF0] text-sm text-[#4A6B75]">ยกเลิก</button>
                  </div>
                </form>
              ) : (
                <button
                  onClick={onAddSession as unknown as React.MouseEventHandler}
                  className="flex w-full items-center justify-center gap-1.5 border-t border-[#DDEEF0] py-3 text-sm font-medium text-[#0D5964] hover:bg-[#F3FAFC]"
                >
                  <Plus size={15} /> เพิ่มรอบ
                </button>
              )}

              {/* Delete event */}
              <div className="border-t border-[#F3FAFC] px-4 py-3">
                <AnimatePresence mode="wait" initial={false}>
                  {confirmDeleteEvent ? (
                    <motion.div
                      key="confirm"
                      initial={reduce ? false : { opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 4 }}
                      transition={{ duration: 0.15, ease }}
                      className="rounded-xl border border-[#FCE4DE] bg-[#FFF8F7] p-3 text-sm"
                    >
                      {hasAttendance ? (
                        <div className="text-[#C0392B]">
                          <div className="font-semibold">ไม่สามารถลบได้</div>
                          <div className="mt-0.5 text-xs">มีรายการเช็กชื่อ {totalAttendance} รายการในงานนี้</div>
                          <button onClick={() => setConfirmDeleteEvent(false)} className="mt-2 text-xs text-[#4A6B75] underline">ปิด</button>
                        </div>
                      ) : (
                        <div>
                          <div className="font-semibold text-[#C0392B]">ลบงาน &ldquo;{event.title}&rdquo;?</div>
                          <div className="mt-0.5 text-xs text-[#4A6B75]">จะลบ {event.sessions.length} รอบที่อยู่ในงานนี้ด้วย ไม่สามารถกู้คืนได้</div>
                          <div className="mt-2.5 flex gap-2">
                            <button
                              onClick={() => { onDeleteEvent(); setConfirmDeleteEvent(false) }}
                              className="flex-1 rounded-xl bg-[#C0392B] py-2 text-xs font-semibold text-white"
                            >
                              ลบถาวร
                            </button>
                            <button
                              onClick={() => setConfirmDeleteEvent(false)}
                              className="rounded-xl border border-[#DDEEF0] px-4 py-2 text-xs text-[#4A6B75]"
                            >
                              ยกเลิก
                            </button>
                          </div>
                        </div>
                      )}
                    </motion.div>
                  ) : (
                    <motion.button
                      key="btn"
                      initial={reduce ? false : { opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.1 }}
                      onClick={() => setConfirmDeleteEvent(true)}
                      className="flex items-center gap-1.5 text-xs text-[#C0BAB8] hover:text-[#E16A5D]"
                    >
                      <Trash2 size={13} /> ลบงานนี้
                    </motion.button>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default function AdminEventsPage() {
  const router = useRouter()
  const [events, setEvents] = useState<EventWithSessions[]>([])
  const [loading, setLoading] = useState(true)
  const [showNewEvent, setShowNewEvent] = useState(false)
  const [showNewSessionFor, setShowNewSessionFor] = useState<string | null>(null)
  const [form, setForm] = useState({ title: '', description: '', date_start: '', date_end: '' })
  const [sessionForm, setSessionForm] = useState({ title: '', date: '', start_time: '', end_time: '', qr_interval_seconds: 30 })
  const [submitting, setSubmitting] = useState(false)
  const [toggling, setToggling] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const loadEvents = () => {
    setLoading(true)
    fetch('/api/admin/events')
      .then(r => r.json())
      .then(setEvents)
      .finally(() => setLoading(false))
  }

  useEffect(() => { queueMicrotask(loadEvents) }, [])

  useEffect(() => {
    fetch('/api/admin/settings')
      .then(r => r.ok ? r.json() : null)
      .then(s => {
        if (s?.default_qr_interval_seconds) {
          setSessionForm(f => ({ ...f, qr_interval_seconds: s.default_qr_interval_seconds }))
        }
      })
      .catch(() => undefined)
  }, [])

  const createEvent = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    const res = await fetch('/api/admin/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    if (!res.ok) {
      const data = await res.json()
      setError(data.error ?? 'สร้าง Event ไม่สำเร็จ')
    } else {
      setShowNewEvent(false)
      setForm({ title: '', description: '', date_start: '', date_end: '' })
      loadEvents()
    }
    setSubmitting(false)
  }

  const createSession = async (e: React.FormEvent, eventId: string) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    const res = await fetch('/api/admin/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...sessionForm, event_id: eventId }),
    })
    if (!res.ok) {
      const data = await res.json()
      setError(data.error ?? 'สร้างรอบไม่สำเร็จ')
    } else {
      setShowNewSessionFor(null)
      setSessionForm(f => ({ ...f, title: '', date: '', start_time: '', end_time: '' }))
      loadEvents()
    }
    setSubmitting(false)
  }

  const toggleSession = async (sessionId: string, currentState: boolean) => {
    setToggling(sessionId)
    await fetch(`/api/sessions/${sessionId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_active: !currentState }),
    })
    setEvents(evs => evs.map(ev => ({
      ...ev,
      sessions: ev.sessions.map(s => s.id === sessionId ? { ...s, is_active: !currentState } : s),
    })))
    setToggling(null)
  }

  const deleteSession = async (sessionId: string) => {
    const res = await fetch(`/api/admin/sessions/${sessionId}`, { method: 'DELETE' })
    if (res.ok) {
      setEvents(evs => evs.map(ev => ({ ...ev, sessions: ev.sessions.filter(s => s.id !== sessionId) })))
    } else {
      const data = await res.json()
      setError(data.error ?? 'ลบรอบไม่สำเร็จ')
    }
  }

  const deleteEvent = async (eventId: string) => {
    const res = await fetch(`/api/admin/events/${eventId}`, { method: 'DELETE' })
    if (res.ok) {
      setEvents(evs => evs.filter(ev => ev.id !== eventId))
    } else {
      const data = await res.json()
      setError(data.error ?? 'ลบ Event ไม่สำเร็จ')
    }
  }

  const inputClass = "w-full rounded-xl border border-[#DDEEF0] bg-white px-4 py-3 text-sm outline-none focus:border-[#0D5964]"

  return (
    <div className="flex flex-col flex-1 pb-10">
      <div className="relative min-h-[159px] overflow-hidden bg-[#E3F6F4] px-5 pb-7 pt-8 text-[#142F3A]">
        <Image src="/qrsa/calendar.webp" alt="" width={140} height={140} className="absolute -bottom-2 right-3 h-32 w-32 object-contain" />
        <div className="relative z-10 flex items-center gap-3">
          <button onClick={() => router.push('/admin')} className="flex h-11 w-11 items-center justify-center rounded-full bg-white/20">
            <ArrowLeft size={16} />
          </button>
          <div>
            <h1 className="text-3xl font-bold">งานและรอบ</h1>
            <p className="text-xs opacity-70">สร้างงานและจัดการรอบเช็กชื่อ</p>
          </div>
        </div>
      </div>

      <div className="space-y-4 px-5 py-5">
        {/* Error banner */}
        {error && (
          <div className="rounded-xl border border-[#FCE4DE] bg-[#FFF8F7] px-4 py-3 text-sm text-[#C0392B]">
            {error}
            <button onClick={() => setError(null)} className="ml-3 text-xs underline opacity-70">ปิด</button>
          </div>
        )}

        {/* Create event button */}
        <QrsaButton
          onClick={() => { setShowNewEvent(true); setError(null) }}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0D5964] font-medium text-white"
        >
          <Plus size={18} /> สร้าง Event ใหม่
        </QrsaButton>

        {/* New event form */}
        <QrsaCollapse show={showNewEvent}>
          <QrsaPanel>
            <form onSubmit={createEvent} className="rounded-2xl border border-[#DDEEF0] bg-white p-5 space-y-3">
              <h3 className="font-semibold text-[#142F3A]">Event ใหม่</h3>
              <input className={inputClass} placeholder="ชื่องาน *" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} required />
              <input className={inputClass} placeholder="รายละเอียด" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-xs text-[#4A6B75]">วันเริ่ม</label>
                  <input type="date" className={inputClass} value={form.date_start} onChange={e => setForm(f => ({ ...f, date_start: e.target.value }))} required />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#4A6B75]">วันสิ้นสุด</label>
                  <input type="date" className={inputClass} value={form.date_end} onChange={e => setForm(f => ({ ...f, date_end: e.target.value }))} required />
                </div>
              </div>
              <div className="flex gap-2">
                <QrsaButton type="submit" busy={submitting} className="flex-1 h-11 rounded-xl bg-[#0D5964] font-medium text-white">
                  {submitting ? <QrsaStatus busy>บันทึก...</QrsaStatus> : 'บันทึก'}
                </QrsaButton>
                <button type="button" onClick={() => setShowNewEvent(false)} className="h-11 rounded-xl border border-[#DDEEF0] px-4 text-sm text-[#4A6B75]">
                  ยกเลิก
                </button>
              </div>
            </form>
          </QrsaPanel>
        </QrsaCollapse>

        {/* Events list */}
        {loading ? (
          <div className="space-y-3">{[1, 2].map(i => <QrsaSkeleton key={i} className="h-24" />)}</div>
        ) : events.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-14">
            <Khram state="empty" className="w-28" />
            <p className="text-sm text-[#4A6B75]">ยังไม่มี Event กดสร้างใหม่ด้านบน</p>
          </div>
        ) : (
          <div className="space-y-3">
            {events.map((event, idx) => (
              <EventCard
                key={event.id}
                event={event}
                defaultOpen={idx === 0}
                onToggleSession={(id, current) => toggleSession(id, current)}
                onDeleteSession={deleteSession}
                onDeleteEvent={() => deleteEvent(event.id)}
                onAddSession={
                  showNewSessionFor === event.id
                    ? (e: React.FormEvent) => createSession(e, event.id)
                    : (e: unknown) => {
                        const ev = e as React.MouseEvent
                        ev.preventDefault?.()
                        setShowNewSessionFor(event.id)
                        setError(null)
                      }
                }
                toggling={toggling}
                showNewSession={showNewSessionFor === event.id}
                sessionForm={sessionForm}
                setSessionForm={setSessionForm}
                submitting={submitting}
              />
            ))}
          </div>
        )}
      </div>

      <BackToTopFAB bottomOffset={76} />
    </div>
  )
}
