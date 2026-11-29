'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { QrsaHeader, qrsaButtonClass, qrsaCardClass } from '@/components/qrsa/qrsa-layout'
import { QrsaButton, QrsaPanel, QrsaStagger, QrsaStaggerItem } from '@/components/qrsa/qrsa-motion'
import { LogOut } from 'lucide-react'

interface UserInfo {
  display_name: string
  picture_url?: string
  member?: { full_name: string; position?: string; college: { name: string } }
}

export default function AccountPage() {
  const router = useRouter()
  const [user, setUser] = useState<UserInfo | null>(null)

  useEffect(() => {
    fetch('/api/me').then(response => response.json()).then(setUser).catch(() => undefined)
  }, [])

  const name = user?.member?.full_name ?? user?.display_name ?? 'ผู้ใช้งาน'
  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.replace('/')
    router.refresh()
  }

  return (
    <main className="qrsa-design min-h-[100dvh] flex-1 bg-[#F3FAFC] text-[#142F3A]">
      <div className="relative">
        <QrsaHeader eyebrow="ผู้เข้าร่วม" title="บัญชีของฉัน" subtitle="ข้อมูลบัญชี LINE ที่ผูกไว้" />
        {user?.picture_url ? (
          <img src={user.picture_url} alt="" className="absolute bottom-6 right-5 h-24 w-24 rounded-full object-cover" />
        ) : (
          <Image src="/qrsa/avatar.webp" alt="" width={128} height={128} className="absolute bottom-5 right-4 h-28 w-28 object-contain" />
        )}
      </div>
      <QrsaStagger className="space-y-3 px-5 py-5">
        <QrsaStaggerItem><QrsaPanel interactive><section className={qrsaCardClass}>
          <h2 className="text-xl font-bold">{name}</h2>
          <p className="mt-1 text-[#52717B]">{user?.member?.college?.name ?? 'ยังไม่ได้ระบุวิทยาลัย'}</p>
        </section></QrsaPanel></QrsaStaggerItem>
        <QrsaStaggerItem><QrsaPanel interactive><section className={qrsaCardClass}>
          <h2 className="text-xl font-bold">สถานะบัญชี</h2>
          <p className="mt-1 text-[#52717B]">{user?.member ? 'ผูกรายชื่อแล้ว' : 'ยังไม่ได้ผูกรายชื่อ'}</p>
        </section></QrsaPanel></QrsaStaggerItem>
        <QrsaStaggerItem><QrsaButton type="button" onClick={() => router.push('/home')} className={qrsaButtonClass}>กลับหน้าหลัก</QrsaButton></QrsaStaggerItem>
        <QrsaStaggerItem><button type="button" onClick={logout} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-[#C9D3D8] font-bold text-[#526F79]"><LogOut className="h-5 w-5" /> ออกจากระบบ</button></QrsaStaggerItem>
      </QrsaStagger>
    </main>
  )
}

