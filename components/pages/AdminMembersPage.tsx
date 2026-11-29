'use client'

import { useState, useEffect, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { QrsaPanel, QrsaButton, QrsaSkeleton, QrsaSwap, Khram, BackToTopFAB } from '@/components/qrsa/qrsa-motion'
import { ArrowLeft, Plus, Search, Pencil, Trash2, Upload, ChevronDown } from 'lucide-react'

interface Province { id: string; name: string }
interface College { id: string; name: string }
interface Member {
  id: string
  seq_no?: number
  full_name: string
  position?: string
  user_id?: string
  is_walk_in: boolean
  college: { id: string; name: string; province: { name: string } }
}

const PAGE_SIZE = 50

export default function AdminMembersPage() {
  const router = useRouter()
  const [provinces, setProvinces] = useState<Province[]>([])
  const [colleges, setColleges] = useState<College[]>([])
  const [members, setMembers] = useState<Member[]>([])
  const [filters, setFilters] = useState({ province_id: '', college_id: '', search: '' })
  const [rawSearch, setRawSearch] = useState('')
  const [loading, setLoading] = useState(false)
  const [editing, setEditing] = useState<Member | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [page, setPage] = useState(1)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [, startTransition] = useTransition()

  useEffect(() => {
    fetch('/api/provinces').then(r => r.json()).then(setProvinces)
  }, [])

  useEffect(() => {
    if (!filters.province_id) return
    fetch(`/api/colleges?province_id=${filters.province_id}`).then(r => r.json()).then(setColleges)
  }, [filters.province_id])

  useEffect(() => {
    queueMicrotask(() => {
      setLoading(true)
      setPage(1)
      const params = new URLSearchParams()
      if (filters.college_id) params.set('college_id', filters.college_id)
      fetch(`/api/admin/members?${params}`)
        .then(r => r.json())
        .then(setMembers)
        .finally(() => setLoading(false))
    })
  }, [filters.college_id])

  // Reset page when search changes
  useEffect(() => { queueMicrotask(() => setPage(1)) }, [filters.search])

  const filtered = members.filter(m =>
    !filters.search || m.full_name.includes(filters.search)
  )
  const paged = filtered.slice(0, page * PAGE_SIZE)
  const hasMore = filtered.length > paged.length
  // Only animate list items when count is small enough to look good
  const animate = paged.length <= 30

  const deleteMember = async (id: string) => {
    await fetch(`/api/admin/members/${id}`, { method: 'DELETE' })
    setMembers(ms => ms.filter(m => m.id !== id))
    setConfirmDeleteId(null)
  }

  const updateMember = async () => {
    if (!editing) return
    setSubmitting(true)
    await fetch(`/api/admin/members/${editing.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ full_name: editing.full_name, position: editing.position }),
    })
    setMembers(ms => ms.map(m => m.id === editing.id ? { ...m, ...editing } : m))
    setEditing(null)
    setSubmitting(false)
  }

  const inputClass = "w-full rounded-xl border border-[#DDEEF0] bg-white px-4 py-3 text-sm outline-none focus:border-[#0D5964]"

  const MemberRow = ({ m }: { m: Member }) => (
    editing?.id === m.id ? (
      <div className="bg-white rounded-2xl border border-[#0D5964] p-4 space-y-2">
        <input className={inputClass} value={editing.full_name} onChange={e => setEditing(ed => ed ? { ...ed, full_name: e.target.value } : null)} />
        <input className={inputClass} value={editing.position ?? ''} onChange={e => setEditing(ed => ed ? { ...ed, position: e.target.value } : null)} placeholder="ตำแหน่ง" />
        <div className="flex gap-2">
          <QrsaButton onClick={updateMember} busy={submitting} className="flex-1 h-9 rounded-xl bg-[#0D5964] text-white text-sm">บันทึก</QrsaButton>
          <button onClick={() => setEditing(null)} className="px-3 h-9 rounded-xl border border-[#DDEEF0] text-sm text-[#4A6B75]">ยกเลิก</button>
        </div>
      </div>
    ) : (
      <div className="bg-white rounded-2xl border border-[#DDEEF0] px-4 py-3 flex items-center gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-sm font-medium truncate">{m.full_name}</span>
            {m.is_walk_in && <span className="text-xs bg-[#FFF2DA] text-[#B45309] px-1.5 py-0.5 rounded-full flex-shrink-0">walk-in</span>}
            {m.user_id && <span className="text-xs bg-[#A8DED6] text-[#0D5964] px-1.5 py-0.5 rounded-full flex-shrink-0">✓ ลงทะเบียน</span>}
          </div>
          <div className="text-xs text-[#4A6B75] truncate">{m.position} · {m.college?.name}</div>
        </div>
        <div className="flex gap-1 flex-shrink-0">
          {confirmDeleteId === m.id ? (
            <>
              <QrsaButton onClick={() => deleteMember(m.id)} className="h-9 px-3 rounded-xl bg-red-500 text-white text-xs font-medium">ยืนยันลบ</QrsaButton>
              <button onClick={() => setConfirmDeleteId(null)} className="h-9 px-2 rounded-xl border border-[#DDEEF0] text-xs text-[#4A6B75]">ยกเลิก</button>
            </>
          ) : (
            <>
              <QrsaButton onClick={() => setEditing(m)} aria-label="แก้ไข" className="min-w-[44px] min-h-[44px] rounded-xl bg-[#F3FAFC] flex items-center justify-center text-[#0D5964]">
                <Pencil size={15} />
              </QrsaButton>
              <QrsaButton onClick={() => setConfirmDeleteId(m.id)} aria-label="ลบ" className="min-w-[44px] min-h-[44px] rounded-xl bg-red-50 flex items-center justify-center text-red-500">
                <Trash2 size={15} />
              </QrsaButton>
            </>
          )}
        </div>
      </div>
    )
  )

  return (
    <div className="flex flex-col flex-1 pb-8">
      <div className="relative min-h-[159px] overflow-hidden bg-[#E3F6F4] px-5 pb-7 pt-8 text-[#142F3A]">
        <Image src="/qrsa/members.webp" alt="" width={140} height={140} className="absolute -bottom-2 right-2 h-32 w-32 object-contain" />
        <div className="relative z-10 flex items-center gap-3">
          <button onClick={() => router.push('/admin')} className="min-w-[48px] min-h-[48px] rounded-full bg-white/20 flex items-center justify-center">
            <ArrowLeft size={16} />
          </button>
          <div>
            <h1 className="text-3xl font-bold">จัดการสมาชิก</h1>
            <p className="text-xs opacity-70">ดู แก้ไข เพิ่ม ลบ รายชื่อผู้เข้าร่วม</p>
          </div>
        </div>
      </div>

      <div className="space-y-3 px-5 py-5">
        {/* Filters */}
        <div className="flex gap-2">
          <select value={filters.province_id} onChange={e => { setFilters(f => ({ ...f, province_id: e.target.value, college_id: '' })); setColleges([]) }} className={`${inputClass} flex-1`}>
            <option value="">ทุกจังหวัด</option>
            {provinces.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        {colleges.length > 0 && (
          <select value={filters.college_id} onChange={e => setFilters(f => ({ ...f, college_id: e.target.value }))} className={inputClass}>
            <option value="">ทุกวิทยาลัย</option>
            {colleges.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        )}
        <div className="relative">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#4A6B75]" />
          <input
            className={`${inputClass} pl-10`}
            placeholder="ค้นหาชื่อ..."
            value={rawSearch}
            onChange={e => {
              setRawSearch(e.target.value)
              startTransition(() => setFilters(f => ({ ...f, search: e.target.value })))
            }}
          />
        </div>

        {/* Add button */}
        <div className="flex gap-2">
          <button onClick={() => router.push('/admin/add-member')} className="flex flex-1 items-center justify-center gap-1.5 h-10 rounded-xl border-2 border-dashed border-[#A8DED6] text-[#0D5964] font-medium text-sm">
            <Plus size={15} /> เพิ่มสมาชิก / Walk-in
          </button>
          <button onClick={() => router.push('/admin/import')} className="flex items-center gap-1.5 h-10 px-3 rounded-xl bg-[#F3FAFC] border border-[#DDEEF0] text-[#0D5964] text-sm">
            <Upload size={15} /> นำเข้า
          </button>
        </div>

        {/* Count */}
        <div className="flex items-center gap-1.5 text-xs text-[#4A6B75] min-h-[20px]">
          {!loading && (
            <>
              <QrsaSwap stateKey={String(filtered.length)}>
                <span className="font-semibold text-[#142F3A]">{filtered.length}</span>
              </QrsaSwap>
              <span>รายชื่อ</span>
              {filtered.length !== members.length && <span className="text-[#4A6B75]">· จาก {members.length} ทั้งหมด</span>}
              {hasMore && <span className="text-[#0D5964]">· แสดง {paged.length}</span>}
            </>
          )}
        </div>

        {/* List */}
        {loading ? (
          <div className="space-y-2">{[1,2,3,4].map(i => <QrsaSkeleton key={i} className="h-16" />)}</div>
        ) : filtered.length === 0 ? (
          <div className="py-10 flex flex-col items-center gap-3">
            <Khram state="empty" className="w-28" />
            <p className="text-sm text-[#4A6B75]">ไม่พบรายชื่อที่ตรงกับเงื่อนไข</p>
          </div>
        ) : (
          <>
            <div className="space-y-2">
              {paged.map((m, i) =>
                animate ? (
                  <QrsaPanel key={m.id}><MemberRow m={m} /></QrsaPanel>
                ) : (
                  <div key={m.id}><MemberRow m={m} /></div>
                )
              )}
            </div>

            {hasMore && (
              <QrsaButton
                onClick={() => setPage(p => p + 1)}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl border border-[#DDEEF0] bg-white py-3 text-sm font-medium text-[#0D5964]"
              >
                <ChevronDown size={16} />
                แสดงเพิ่ม ({filtered.length - paged.length} รายการ)
              </QrsaButton>
            )}
          </>
        )}
      </div>

      <BackToTopFAB bottomOffset={76} />
    </div>
  )
}
