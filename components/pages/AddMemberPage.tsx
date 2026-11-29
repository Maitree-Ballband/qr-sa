'use client'

import { FormEvent, useEffect, useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { QrsaHeader, qrsaButtonClass, qrsaFieldClass } from '@/components/qrsa/qrsa-layout'
import { QrsaButton } from '@/components/qrsa/qrsa-motion'
import { motion, useReducedMotion } from 'motion/react'

interface Province { id: string; name: string }
interface College { id: string; name: string }

const NAME_PREFIXES = ['นาย', 'นางสาว', 'นาง', 'เด็กชาย', 'เด็กหญิง', 'ดร.', 'ผศ.', 'รศ.', 'ศ.', 'ว่าที่ร้อยตรี', 'อื่นๆ']

export default function AddMemberPage() {
  const reduce = useReducedMotion()
  const router = useRouter()
  const [provinces, setProvinces] = useState<Province[]>([])
  const [colleges, setColleges] = useState<College[]>([])
  const [provinceId, setProvinceId] = useState('')
  const [collegeId, setCollegeId] = useState('')
  const [namePrefix, setNamePrefix] = useState('นาย')
  const [fullName, setFullName] = useState('')
  const [position, setPosition] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')
  const [qrUrl, setQrUrl] = useState('/staff')

  // For new college
  const [newCollegeName, setNewCollegeName] = useState('')
  const [showNewCollege, setShowNewCollege] = useState(false)

  useEffect(() => {
    fetch('/api/provinces').then(r => r.json()).then(data => setProvinces(Array.isArray(data) ? data : []))
    const saved = localStorage.getItem('qrsa_qr_url')
    if (saved) queueMicrotask(() => setQrUrl(saved))
  }, [])

  useEffect(() => {
    if (!provinceId) return
    fetch(`/api/colleges?province_id=${provinceId}`)
      .then(r => r.json())
      .then(data => setColleges(Array.isArray(data) ? data : []))
  }, [provinceId])

  const resolveCollege = async (): Promise<string | null> => {
    // If creating new college
    if (showNewCollege) {
      if (!newCollegeName.trim()) { setError('กรุณากรอกชื่อวิทยาลัย'); return null }
      const res = await fetch('/api/colleges', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ province_id: provinceId, name: newCollegeName.trim() }),
      })
      if (!res.ok) { const d = await res.json(); setError(d.error ?? 'สร้างวิทยาลัยไม่สำเร็จ'); return null }
      const col = await res.json()
      return col.id
    }
    return collegeId || null
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!provinceId || !fullName.trim()) return
    setSubmitting(true)
    setError('')
    try {
      const resolvedCollegeId = await resolveCollege()
      if (!resolvedCollegeId) { setSubmitting(false); return }

      const response = await fetch('/api/members', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          college_id: resolvedCollegeId,
          name_prefix: namePrefix !== 'อื่นๆ' ? namePrefix : '',
          full_name: fullName.trim(),
          position: position.trim(),
        }),
      })
      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error ?? 'เพิ่มรายชื่อไม่สำเร็จ')
      }
      setSuccess(true)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'เพิ่มรายชื่อไม่สำเร็จ')
    } finally {
      setSubmitting(false)
    }
  }

  if (success) {
    return (
      <main className="qrsa-design flex min-h-[100dvh] flex-1 flex-col items-center bg-[#E8F7F4] px-5 pb-[84px] pt-[20vh] text-center text-[#142F3A]">
        <h1 className="text-4xl font-bold">เพิ่มรายชื่อแล้ว</h1>
        <p className="mt-3 text-lg text-[#52717B]">
          {namePrefix !== 'อื่นๆ' ? namePrefix : ''} {fullName}
        </p>
        <p className="mt-1 text-sm text-[#52717B]">สามารถผูกบัญชี LINE ได้แล้ว</p>
        <motion.div initial={reduce ? false : { opacity: 0, scale: .9, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: reduce ? 0 : .36, ease: [.22, 1, .36, 1] }} className="my-10 h-64 w-64"><Image src="/qrsa/success.webp" alt="" width={260} height={260} className="h-full w-full object-contain" /></motion.div>
        <QrsaButton onClick={() => { setSuccess(false); setFullName(''); setPosition(''); setNewCollegeName(''); }} className={qrsaButtonClass}>
          เพิ่มคนถัดไป
        </QrsaButton>
        <button onClick={() => router.push(qrUrl)} className="mt-3 min-h-12 w-full font-bold text-[#0D6670]">
          {qrUrl !== '/staff' ? 'กลับสถานี QR' : 'กลับไปรอบที่เปิดอยู่'}
        </button>
      </main>
    )
  }

  return (
    <main className="qrsa-design min-h-[100dvh] flex-1 bg-[#F3FAFC] pb-[84px] text-[#142F3A]">
      <QrsaHeader eyebrow="เจ้าหน้าที่" title="เพิ่มผู้เข้าร่วม" subtitle="ลงทะเบียนหน้างาน" art="/qrsa/pass.webp" />
      <form onSubmit={submit} className="space-y-4 px-5 py-5">

        {/* Province */}
        <label className="block font-bold">จังหวัด
          <select value={provinceId} onChange={e => { setProvinceId(e.target.value); setCollegeId(''); setShowNewCollege(false) }} required className={`${qrsaFieldClass} mt-2`}>
            <option value="">เลือกจังหวัด</option>
            {provinces.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>

        {/* College */}
        {provinceId && !showNewCollege && (
          <label className="block font-bold">วิทยาลัย
            <select value={collegeId} onChange={e => setCollegeId(e.target.value)} required={!showNewCollege} disabled={!provinceId} className={`${qrsaFieldClass} mt-2 disabled:opacity-50`}>
              <option value="">เลือกวิทยาลัย</option>
              {colleges.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <button type="button" onClick={() => { setShowNewCollege(true); setCollegeId('') }}
              className="mt-1 text-sm font-normal text-[#0D5964] underline underline-offset-2">
              + วิทยาลัยไม่อยู่ในรายการ
            </button>
          </label>
        )}

        {/* New college input */}
        {provinceId && showNewCollege && (
          <label className="block font-bold">ชื่อวิทยาลัย (ใหม่)
            <input value={newCollegeName} onChange={e => setNewCollegeName(e.target.value)} required placeholder="พิมพ์ชื่อวิทยาลัยเต็ม" className={`${qrsaFieldClass} mt-2`} />
            <button type="button" onClick={() => { setShowNewCollege(false); setNewCollegeName('') }}
              className="mt-1 text-sm font-normal text-[#0D5964] underline underline-offset-2">
              ← เลือกจากรายการแทน
            </button>
          </label>
        )}

        {/* Name prefix */}
        <label className="block font-bold">คำนำหน้า
          <select value={namePrefix} onChange={e => setNamePrefix(e.target.value)} className={`${qrsaFieldClass} mt-2`}>
            {NAME_PREFIXES.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </label>

        {/* Full name */}
        <label className="block font-bold">ชื่อ–นามสกุล
          <input
            value={fullName}
            onChange={e => setFullName(e.target.value)}
            required
            placeholder="ชื่อ นามสกุล (ไม่ต้องใส่คำนำหน้า)"
            className={`${qrsaFieldClass} mt-2`}
          />
          {/* Preview */}
          {fullName.trim() && (
            <span className="mt-1 block text-sm text-[#4A6B75]">
              แสดงผล: <strong>{namePrefix !== 'อื่นๆ' ? namePrefix : ''} {fullName.trim()}</strong>
            </span>
          )}
        </label>

        {/* Position */}
        <label className="block font-bold">ตำแหน่ง
          <input value={position} onChange={e => setPosition(e.target.value)} placeholder="เช่น ครู, นักศึกษา, ผู้อำนวยการ" className={`${qrsaFieldClass} mt-2`} />
        </label>

        <p className="rounded-2xl bg-[#FFF2DA] p-4 text-sm">
          หลังเพิ่มแล้ว ผู้เข้าร่วมสามารถเลือกชื่อของตนเองในหน้ายืนยันรายชื่อได้ทันที
        </p>

        {error && <p role="alert" className="text-sm font-semibold text-[#B0473E]">{error}</p>}

        <QrsaButton
          type="submit"
          disabled={submitting || !provinceId || (!collegeId && !showNewCollege) || !fullName.trim()}
          className={qrsaButtonClass}
        >
          {submitting ? 'กำลังเพิ่ม...' : 'เพิ่มผู้เข้าร่วม'}
        </QrsaButton>
        <button type="button" onClick={() => router.back()} className="min-h-12 w-full font-bold text-[#0D6670]">ยกเลิก</button>
      </form>
    </main>
  )
}
