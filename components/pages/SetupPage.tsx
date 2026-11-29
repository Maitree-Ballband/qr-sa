'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { ArrowLeft, BatteryFull, ChevronDown, Signal, Wifi, CheckCircle2 } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'

interface Province { id: string; name: string }
interface College { id: string; name: string; province_id: string }
interface Member { id: string; full_name: string; name_prefix?: string; user_id?: string }

type Step = 'province' | 'college' | 'member' | 'confirm'

export default function SetupPage() {
  const reduce = useReducedMotion()
  const router = useRouter()

  // Data
  const [provinces, setProvinces] = useState<Province[]>([])
  const [colleges, setColleges] = useState<College[]>([])
  const [members, setMembers] = useState<Member[]>([])

  // Selections
  const [provinceId, setProvinceId] = useState('')
  const [collegeId, setCollegeId] = useState('')
  const [selectedMember, setSelectedMember] = useState<Member | null>(null)

  // Loading states
  const [loadingProvinces, setLoadingProvinces] = useState(true)
  const [loadingColleges, setLoadingColleges] = useState(false)
  const [loadingMembers, setLoadingMembers] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Step
  const [step, setStep] = useState<Step>('province')
  const [error, setError] = useState('')

  // Load provinces on mount
  useEffect(() => {
    fetch('/api/provinces')
      .then(r => r.json())
      .then(data => setProvinces(Array.isArray(data) ? data : []))
      .catch(() => setError('โหลดรายชื่อจังหวัดไม่ได้'))
      .finally(() => setLoadingProvinces(false))
  }, [])

  // Load colleges when province selected
  useEffect(() => {
    if (!provinceId) return
    queueMicrotask(() => setLoadingColleges(true))
    fetch(`/api/colleges?province_id=${provinceId}`)
      .then(r => r.json())
      .then(data => setColleges(Array.isArray(data) ? data : []))
      .catch(() => setError('โหลดรายชื่อวิทยาลัยไม่ได้'))
      .finally(() => setLoadingColleges(false))
  }, [provinceId])

  // Load members when college selected — show all unlinked (pre-reg + walk-in)
  useEffect(() => {
    if (!collegeId) return
    queueMicrotask(() => setLoadingMembers(true))
    fetch(`/api/members?college_id=${collegeId}`)
      .then(r => r.json())
      .then((data: Member[]) => setMembers(data.filter(m => !m.user_id)))
      .catch(() => setMembers([]))
      .finally(() => setLoadingMembers(false))
  }, [collegeId])

  const selectProvince = (id: string) => {
    setProvinceId(id)
    setCollegeId('')
    setSelectedMember(null)
    setError('')
    if (id) setStep('college')
  }

  const selectCollege = (id: string) => {
    setCollegeId(id)
    setSelectedMember(null)
    setError('')
    if (id) setStep('member')
  }

  const selectMember = (member: Member) => {
    setSelectedMember(member)
    setStep('confirm')
    setError('')
  }

  const handleConfirm = async () => {
    if (!selectedMember) return
    setSubmitting(true)
    setError('')
    try {
      const res = await fetch('/api/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ member_id: selectedMember.id }),
      })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error ?? 'ผูกบัญชีไม่สำเร็จ')
      }
      router.push('/home')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'เกิดข้อผิดพลาด')
      setStep('member')
    } finally {
      setSubmitting(false)
    }
  }

  const goBack = () => {
    setError('')
    if (step === 'confirm') { setStep('member'); setSelectedMember(null) }
    else if (step === 'member') { setStep('college'); setCollegeId(''); setMembers([]) }
    else if (step === 'college') { setStep('province'); setProvinceId(''); setColleges([]) }
    else router.back()
  }

  const provinceName = provinces.find(p => p.id === provinceId)?.name ?? ''
  const collegeName = colleges.find(c => c.id === collegeId)?.name ?? ''
  const displayName = selectedMember
    ? `${selectedMember.name_prefix ?? ''} ${selectedMember.full_name}`.trim()
    : ''

  return (
    <main className="relative min-h-[100dvh] flex-1 overflow-y-auto rounded-[10cqw] bg-[#FCFEFF] [container-type:inline-size]">
      {/* Status bar */}
      <div className="absolute inset-x-0 top-0 z-30 flex h-[10cqw] items-center justify-between px-[10cqw] text-[3.4cqw] font-bold text-[#101820]">
        <span>09:41</span>
        <span className="flex items-center gap-[1.2cqw]">
          <Signal className="h-[3.8cqw] w-[3.8cqw] fill-current" />
          <Wifi className="h-[3.8cqw] w-[3.8cqw]" strokeWidth={3} />
          <BatteryFull className="h-[4.5cqw] w-[5cqw] fill-current" />
        </span>
      </div>

      {/* Back button */}
      <motion.button
        type="button"
        onClick={goBack}
        aria-label="กลับ"
        whileTap={reduce ? undefined : { scale: .92 }}
        className="absolute left-[6cqw] top-[14cqw] z-30 grid h-[9cqw] w-[9cqw] place-items-center text-[#12212A]"
      >
        <ArrowLeft className="h-[6cqw] w-[6cqw]" strokeWidth={2.2} />
      </motion.button>

      {/* Illustration */}
      <Image src="/qrsa/setup-sand-wave.png" alt="" width={2172} height={724} priority
        className="absolute left-1/2 top-[26cqw] z-0 h-auto w-[100cqw] -translate-x-1/2" />
      <motion.div initial={reduce ? false : { opacity: 0, y: 8, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: reduce ? 0 : .34, ease: [.22, 1, .36, 1] }} className="absolute left-1/2 top-[12cqw] z-10 h-[42cqw] w-[62cqw] -translate-x-1/2">
        <Image src="/qrsa/setup-turtle.png" alt="" width={1536} height={1024} priority className="h-full w-full object-contain" />
      </motion.div>

      <section className="relative z-20 mx-[7cqw] mt-[62cqw] pb-[28cqw]">
        <h1 className="text-center text-[10cqw] font-bold leading-none tracking-[-.04em] text-[#102A36]">
          ยืนยันรายชื่อ
        </h1>
        {step === 'province' && (
          <p className="mt-[2.5cqw] text-center text-[4cqw] text-[#516775]">เลือกจังหวัด วิทยาลัย แล้วกดชื่อของคุณ</p>
        )}

        <div className="mt-[6cqw] space-y-[6cqw]">

          {/* STEP: Province */}
          <div>
            <label className="block text-[5cqw] font-semibold text-[#152A34]">จังหวัด</label>
            <div className="relative mt-[2.5cqw]">
              <select
                value={provinceId}
                onChange={e => selectProvince(e.target.value)}
                disabled={loadingProvinces || submitting}
                className="h-[15cqw] w-full appearance-none rounded-[4cqw] border-[1.5px] border-[#C9D3D8] bg-white px-[5cqw] pr-[13cqw] text-[5.2cqw] text-[#516775] outline-none focus:border-[#176D70]"
              >
                <option value="">{loadingProvinces ? 'กำลังโหลด...' : 'เลือกจังหวัด'}</option>
                {provinces.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute right-[5cqw] top-1/2 h-[6cqw] w-[6cqw] -translate-y-1/2 text-[#12212A]" strokeWidth={2.2} />
            </div>
          </div>

          {/* STEP: College */}
          {(step === 'college' || step === 'member' || step === 'confirm') && (
            <div>
              <label className="block text-[5cqw] font-semibold text-[#152A34]">วิทยาลัย</label>
              <div className="relative mt-[2.5cqw]">
                <select
                  value={collegeId}
                  onChange={e => selectCollege(e.target.value)}
                  disabled={loadingColleges || submitting || step === 'confirm'}
                  className="h-[15cqw] w-full appearance-none rounded-[4cqw] border-[1.5px] border-[#C9D3D8] bg-white px-[5cqw] pr-[13cqw] text-[5.2cqw] text-[#516775] outline-none focus:border-[#176D70] disabled:opacity-70"
                >
                  <option value="">{loadingColleges ? 'กำลังโหลด...' : 'เลือกวิทยาลัย'}</option>
                  {colleges.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <ChevronDown className="pointer-events-none absolute right-[5cqw] top-1/2 h-[6cqw] w-[6cqw] -translate-y-1/2 text-[#12212A]" strokeWidth={2.2} />
              </div>
              {/* วิทยาลัยไม่อยู่ในรายการ — link to contact staff */}
              {!loadingColleges && colleges.length === 0 && provinceId && (
                <p className="mt-[2cqw] text-[3.5cqw] text-[#B45309]">ไม่พบวิทยาลัยในจังหวัดนี้ — ติดต่อเจ้าหน้าที่</p>
              )}
            </div>
          )}

          {/* STEP: Select member */}
          {(step === 'member' || step === 'confirm') && (
            <div>
              <label className="block text-[5cqw] font-semibold text-[#152A34]">เลือกชื่อของคุณ</label>
              {loadingMembers ? (
                <div className="mt-[3cqw] h-[15cqw] animate-pulse rounded-[4cqw] bg-[#DDEEF0]" />
              ) : step === 'member' ? (
                <>
                  {members.length === 0 ? (
                    <div className="mt-[3cqw] rounded-[4cqw] bg-[#FFF2DA] px-[5cqw] py-[4cqw] text-[4cqw] text-[#B45309]">
                      ไม่พบชื่อของคุณในรายการ — แจ้งเจ้าหน้าที่เพื่อลงทะเบียน หรือตรวจสอบว่าเลือกวิทยาลัยถูกต้อง
                    </div>
                  ) : (
                    <div className="mt-[3cqw] space-y-[3cqw]">
                      {members.map(m => {
                        const name = `${m.name_prefix ?? ''} ${m.full_name}`.trim()
                        return (
                          <motion.button
                            key={m.id}
                            type="button"
                            onClick={() => selectMember(m)}
                            initial={reduce ? false : { opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            whileTap={reduce ? undefined : { scale: .985 }}
                            className="flex h-[15cqw] w-full items-center rounded-[4cqw] border-[1.5px] border-[#C9D3D8] bg-white px-[5cqw] text-left text-[5.2cqw] text-[#152A34] active:border-[#176D70] active:bg-[#EEF9F8]"
                          >
                            {name}
                          </motion.button>
                        )
                      })}
                    </div>
                  )}
                </>
              ) : null}
            </div>
          )}

          {/* STEP: Confirm */}
          {step === 'confirm' && selectedMember && (
            <motion.div initial={reduce ? false : { opacity: 0, y: 6, scale: .99 }} animate={{ opacity: 1, y: 0, scale: 1 }} className="rounded-[5cqw] border-2 border-[#A8DED6] bg-[#EEF9F8] p-[6cqw]">
              <p className="text-center text-[4cqw] text-[#4A6B75]">ยืนยันว่าคุณคือ</p>
              <p className="mt-[2cqw] text-center text-[7.5cqw] font-bold leading-tight text-[#0D5964]">
                {displayName}
              </p>
              <p className="mt-[1.5cqw] text-center text-[4cqw] text-[#4A6B75]">{collegeName}</p>
              <p className="mt-[1cqw] text-center text-[3.5cqw] text-[#7A9BA5]">{provinceName}</p>
            </motion.div>
          )}

          {/* Error */}
          <AnimatePresence initial={false}>{error && (
            <motion.p initial={reduce ? false : { opacity: 0, y: -3 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-center text-[3.7cqw] font-medium text-[#B45309]">{error}</motion.p>
          )}</AnimatePresence>

          {/* Confirm button */}
          {step === 'confirm' && (
            <motion.button
              type="button"
              onClick={handleConfirm}
              disabled={submitting}
              whileHover={reduce || submitting ? undefined : { y: -1 }}
              whileTap={reduce || submitting ? undefined : { scale: .98 }}
              className="flex h-[18cqw] w-full items-center justify-center gap-[3cqw] rounded-[5cqw] bg-gradient-to-b from-[#2A8882] to-[#075A64] text-[6cqw] font-bold text-white shadow-[0_8px_18px_rgba(13,89,100,.16)] disabled:opacity-55"
            >
              {submitting ? 'กำลังยืนยัน...' : (
                <><CheckCircle2 className="h-[6cqw] w-[6cqw]" strokeWidth={2.5} /> ใช่ นี่คือฉัน</>
              )}
            </motion.button>
          )}
        </div>
      </section>

      <Image src="/qrsa/setup-bottom-waves.png" alt="" width={2172} height={724} priority
        className="absolute inset-x-0 bottom-0 z-0 h-[22cqw] w-full object-cover object-top" />
      <div className="absolute bottom-[3cqw] left-1/2 z-30 h-[1.3cqw] w-[44cqw] -translate-x-1/2 rounded-full bg-[#08151A]" />
    </main>
  )
}
