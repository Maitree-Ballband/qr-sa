'use client'

import { useState, useEffect, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { QrsaButton, QrsaPanel, QrsaSkeleton, QrsaSwap, BackToTopFAB } from '@/components/qrsa/qrsa-motion'
import { ArrowLeft, ChevronDown, Search } from 'lucide-react'
import type { User, UserRole } from '@/lib/types'

interface UserWithMember extends User {
  member?: { full_name: string; college: { name: string } } | null
}

const roleLabel: Record<UserRole, string> = {
  super_admin: 'Admin',
  staff: 'Staff',
  user: 'User',
}

const roleColor: Record<UserRole, string> = {
  super_admin: 'bg-[#0D5964] text-white',
  staff: 'bg-[#A8DED6] text-[#0D5964]',
  user: 'bg-[#DDEEF0] text-[#4A6B75]',
}

const roleOrder: Record<UserRole, number> = { super_admin: 0, staff: 1, user: 2 }

const PAGE_SIZE = 50

type TabRole = 'all' | UserRole

export default function AdminUsersPage() {
  const router = useRouter()
  const [users, setUsers] = useState<UserWithMember[]>([])
  const [loading, setLoading] = useState(true)
  const [rawSearch, setRawSearch] = useState('')
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState<TabRole>('all')
  const [updating, setUpdating] = useState<string | null>(null)
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [page, setPage] = useState(1)
  const [, startTransition] = useTransition()

  const loadUsers = () => {
    setLoading(true)
    Promise.all([fetch('/api/admin/users'), fetch('/api/me')])
      .then(async ([usersRes, meRes]) => {
        if (!usersRes.ok || !meRes.ok) throw new Error('โหลดข้อมูลสิทธิ์ไม่สำเร็จ')
        const [usersData, meData] = await Promise.all([usersRes.json(), meRes.json()])
        const sorted = [...usersData].sort((a: UserWithMember, b: UserWithMember) => roleOrder[a.role] - roleOrder[b.role])
        setUsers(sorted)
        setCurrentUserId(meData.id)
      })
      .catch(err => setNotice({ type: 'error', text: err.message }))
      .finally(() => setLoading(false))
  }

  useEffect(() => { queueMicrotask(loadUsers) }, [])
  useEffect(() => { queueMicrotask(() => setPage(1)) }, [search, tab])

  const changeRole = async (userId: string, newRole: UserRole) => {
    if (userId === currentUserId) return
    if (newRole === 'super_admin') {
      const confirmed = window.confirm('ยืนยันการให้สิทธิ์ Admin บัญชีนี้จะจัดการระบบและกำหนดสิทธิ์ผู้อื่นได้ทั้งหมด')
      if (!confirmed) return
    }
    setUpdating(userId)
    setNotice(null)
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: newRole }),
      })
      const result = await res.json()
      if (!res.ok) throw new Error(result.error || 'เปลี่ยนสิทธิ์ไม่สำเร็จ')
      setUsers(cur => {
        const updated = cur.map(u => u.id === userId ? { ...u, role: newRole } : u)
        return [...updated].sort((a, b) => roleOrder[a.role] - roleOrder[b.role])
      })
      setNotice({ type: 'success', text: 'อัปเดตสิทธิ์แล้ว ผู้ใช้จะเข้าสู่หน้าตามสิทธิ์ใหม่ในการล็อกอินครั้งถัดไป' })
    } catch (err) {
      setNotice({ type: 'error', text: err instanceof Error ? err.message : 'เปลี่ยนสิทธิ์ไม่สำเร็จ' })
    } finally {
      setUpdating(null)
    }
  }

  const counts: Record<TabRole, number> = {
    all: users.length,
    super_admin: users.filter(u => u.role === 'super_admin').length,
    staff: users.filter(u => u.role === 'staff').length,
    user: users.filter(u => u.role === 'user').length,
  }

  const filtered = users.filter(u => {
    if (tab !== 'all' && u.role !== tab) return false
    if (!search) return true
    return (
      u.display_name.toLowerCase().includes(search.toLowerCase()) ||
      (u.member?.full_name ?? '').includes(search) ||
      (u.member?.college?.name ?? '').includes(search)
    )
  })
  const paged = filtered.slice(0, page * PAGE_SIZE)
  const hasMore = filtered.length > paged.length
  const animate = paged.length <= 30

  const tabs: { key: TabRole; label: string }[] = [
    { key: 'all', label: 'ทั้งหมด' },
    { key: 'super_admin', label: 'Admin' },
    { key: 'staff', label: 'Staff' },
    { key: 'user', label: 'User' },
  ]

  return (
    <div className="flex flex-col flex-1 pb-8">
      <div className="relative min-h-[159px] overflow-hidden bg-[#E3F6F4] px-5 pb-7 pt-8 text-[#142F3A]">
        <Image src="/qrsa/shield.webp" alt="" width={140} height={140} className="absolute -bottom-2 right-3 h-32 w-32 object-contain" />
        <div className="relative z-10 flex items-center gap-3">
          <button onClick={() => router.push('/admin')} className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
            <ArrowLeft size={16} />
          </button>
          <div>
            <h1 className="text-3xl font-bold">จัดการสิทธิ์</h1>
            <p className="text-xs opacity-70">กำหนดสิทธิ์ Staff และ Admin</p>
          </div>
        </div>
      </div>

      <div className="space-y-3 px-5 py-5">

        {/* Role tabs */}
        <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
          {tabs.map(t => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`flex-shrink-0 flex items-center gap-1.5 h-8 rounded-full px-3.5 text-xs font-medium transition-colors ${
                tab === t.key
                  ? 'bg-[#0D5964] text-white'
                  : 'bg-white border border-[#DDEEF0] text-[#4A6B75]'
              }`}
            >
              {t.label}
              {!loading && (
                <span className={`text-[10px] font-semibold ${tab === t.key ? 'opacity-70' : 'text-[#0D5964]'}`}>
                  {counts[t.key]}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#4A6B75]" />
          <input
            type="text"
            placeholder="ค้นหาชื่อจริง, ชื่อ LINE, วิทยาลัย..."
            value={rawSearch}
            onChange={e => {
              setRawSearch(e.target.value)
              startTransition(() => setSearch(e.target.value))
            }}
            className="w-full rounded-xl border border-[#DDEEF0] bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-[#0D5964]"
          />
        </div>

        {/* Count */}
        <div className="flex items-center gap-1.5 text-xs text-[#4A6B75] min-h-[20px]">
          {!loading && (
            <>
              <QrsaSwap stateKey={String(filtered.length)}>
                <span className="font-semibold text-[#142F3A]">{filtered.length}</span>
              </QrsaSwap>
              <span>คน</span>
              {filtered.length !== users.length && <span>· จาก {users.length} ทั้งหมด</span>}
              {hasMore && <span className="text-[#0D5964]">· แสดง {paged.length}</span>}
            </>
          )}
        </div>

        {notice && (
          <div
            role="status"
            className={`rounded-xl border px-4 py-3 text-sm ${
              notice.type === 'success'
                ? 'border-[#A8DED6] bg-[#EFFAF8] text-[#0D5964]'
                : 'border-[#F4B8B8] bg-[#FFF4F4] text-[#9B2C2C]'
            }`}
          >
            {notice.text}
          </div>
        )}

        {loading ? (
          <div className="space-y-3">{[1,2,3,4].map(i => <QrsaSkeleton key={i} className="h-20" />)}</div>
        ) : filtered.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#4A6B75]">
            {search ? 'ไม่พบคนที่ตรงกับการค้นหา' : 'ไม่มีผู้ใช้ในกลุ่มนี้'}
          </div>
        ) : (
          <>
            <div className="space-y-3">
              {paged.map(user => {
                const hasIdentity = !!user.member?.full_name
                const displayName = user.member?.full_name ?? user.display_name
                const subName = hasIdentity ? user.display_name : null
                const college = user.member?.college?.name ?? null

                const card = (
                  <div className="bg-white rounded-2xl border border-[#DDEEF0] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {user.picture_url
                          ? <img src={user.picture_url} alt="" className="w-10 h-10 rounded-full flex-shrink-0 object-cover" />
                          : <div className="w-10 h-10 rounded-full bg-[#DDEEF0] flex-shrink-0 flex items-center justify-center text-[#4A6B75] font-bold text-sm">{displayName[0]}</div>
                        }
                        <div className="min-w-0">
                          <div className="font-medium text-sm truncate">{displayName}</div>
                          {subName && (
                            <div className="text-[11px] text-[#8AADB5] truncate">LINE: {subName}</div>
                          )}
                          <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                            {college
                              ? <span className="text-xs text-[#4A6B75] truncate">{college}</span>
                              : <span className="text-[11px] bg-[#FFF4E0] text-[#B45309] px-1.5 py-0.5 rounded-full">ยังไม่ระบุตัวตน</span>
                            }
                            {user.id === currentUserId && (
                              <span className="text-[11px] font-medium text-[#0D5964]">· บัญชีของคุณ</span>
                            )}
                          </div>
                        </div>
                      </div>
                      <QrsaSwap stateKey={user.role}>
                        <span className={`block text-xs px-2.5 py-1 rounded-full font-semibold flex-shrink-0 ${roleColor[user.role]}`}>{roleLabel[user.role]}</span>
                      </QrsaSwap>
                    </div>
                    <div className="flex gap-2 mt-3">
                      {(['user', 'staff', 'super_admin'] as UserRole[]).map(role => (
                        <QrsaButton
                          key={role}
                          onClick={() => changeRole(user.id, role)}
                          disabled={user.id === currentUserId || user.role === role || updating === user.id}
                          className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                            user.role === role ? roleColor[role] : 'border border-[#DDEEF0] text-[#4A6B75] hover:border-[#0D5964]'
                          } disabled:cursor-default`}
                        >
                          {roleLabel[role]}
                        </QrsaButton>
                      ))}
                    </div>
                    {user.id === currentUserId && (
                      <p className="mt-2 text-[11px] text-[#6B7F87]">ไม่สามารถเปลี่ยนสิทธิ์บัญชีที่กำลังใช้งานได้</p>
                    )}
                  </div>
                )
                return animate
                  ? <QrsaPanel key={user.id}>{card}</QrsaPanel>
                  : <div key={user.id}>{card}</div>
              })}
            </div>

            {hasMore && (
              <QrsaButton
                onClick={() => setPage(p => p + 1)}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl border border-[#DDEEF0] bg-white py-3 text-sm font-medium text-[#0D5964]"
              >
                <ChevronDown size={16} />
                แสดงเพิ่ม ({filtered.length - paged.length} คน)
              </QrsaButton>
            )}
          </>
        )}
      </div>

      <BackToTopFAB bottomOffset={76} />
    </div>
  )
}
