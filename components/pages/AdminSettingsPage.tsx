'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Check, LogOut } from 'lucide-react'
import { qrsaButtonClass, qrsaCardClass, qrsaFieldClass } from '@/components/qrsa/qrsa-layout'
import { QrsaButton, QrsaPanel, QrsaSwap } from '@/components/qrsa/qrsa-motion'

export default function AdminSettingsPage() {
  const router = useRouter()
  const [qrAge, setQrAge] = useState('30')
  const [timezone, setTimezone] = useState('Asia/Bangkok')
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch('/api/admin/settings')
      .then(response => {
        if (!response.ok) throw new Error('โหลดการตั้งค่าไม่สำเร็จ')
        return response.json()
      })
      .then(value => {
        setQrAge(String(value.default_qr_interval_seconds))
        setTimezone(value.timezone)
      })
      .catch(cause => setError(cause instanceof Error ? cause.message : 'โหลดการตั้งค่าไม่สำเร็จ'))
  }, [])

  const save = async () => {
    setError('')
    const response = await fetch('/api/admin/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ default_qr_interval_seconds: Number(qrAge), timezone }),
    })
    if (!response.ok) {
      const result = await response.json()
      setError(result.error ?? 'บันทึกการตั้งค่าไม่สำเร็จ')
      return
    }
    setSaved(true)
    window.setTimeout(() => setSaved(false), 1800)
  }

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.replace('/')
    router.refresh()
  }

  return (
    <div className="flex flex-1 flex-col pb-8">
      <header className="relative min-h-[159px] overflow-hidden bg-[#E3F6F4] px-5 pb-7 pt-8 text-[#142F3A]">
        <Image src="/qrsa/shield.webp" alt="" width={140} height={140} className="absolute -bottom-2 right-3 h-32 w-32 object-contain" />
        <div className="relative z-10 flex items-center gap-3">
          <button type="button" onClick={() => router.push('/admin')} className="flex min-h-12 min-w-12 items-center justify-center rounded-full bg-white/70" aria-label="กลับ">
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="text-3xl font-bold">ตั้งค่าระบบ</h1>
            <p className="text-sm text-[#4A6B75]">ค่ามาตรฐานของ QRsa</p>
          </div>
        </div>
      </header>

      <div className="space-y-4 px-5 py-5">
        <QrsaPanel><section className={`${qrsaCardClass} space-y-4`}>
          <div>
            <label htmlFor="qr-age" className="mb-1.5 block text-sm font-bold text-[#142F3A]">อายุ QR เริ่มต้น (วินาที)</label>
            <input id="qr-age" type="number" min="15" max="300" value={qrAge} onChange={event => setQrAge(event.target.value)} className={qrsaFieldClass} />
          </div>
          <div>
            <label htmlFor="timezone" className="mb-1.5 block text-sm font-bold text-[#142F3A]">เขตเวลา</label>
            <select id="timezone" value={timezone} onChange={event => setTimezone(event.target.value)} className={qrsaFieldClass}>
              <option value="Asia/Bangkok">Asia/Bangkok (UTC+7)</option>
            </select>
          </div>
        </section></QrsaPanel>

        <QrsaButton type="button" onClick={save} className={qrsaButtonClass}>
          <QrsaSwap stateKey={saved ? 'saved' : 'idle'}>{saved ? <span className="flex items-center"><Check className="mr-2 h-5 w-5" />บันทึกแล้ว</span> : 'บันทึกการตั้งค่า'}</QrsaSwap>
        </QrsaButton>
        {saved && (
          <div role="status" className="flex items-center gap-2 rounded-2xl bg-[#D6F0EA] px-4 py-3 text-sm font-semibold text-[#0D5964]">
            <Check className="h-4 w-4 shrink-0" /> บันทึกการตั้งค่าเรียบร้อยแล้ว
          </div>
        )}
        {error && <p role="alert" className="text-sm font-semibold text-[#B0473E]">{error}</p>}
        <button type="button" onClick={logout} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-[#C9D3D8] font-bold text-[#526F79]">
          <LogOut className="h-5 w-5" /> ออกจากระบบ
        </button>
      </div>
    </div>
  )
}
