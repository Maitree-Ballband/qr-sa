'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { QrsaPanel, QrsaButton, QrsaStatus, QrsaSkeleton, Khram } from '@/components/qrsa/qrsa-motion'
import { ArrowLeft, Building2, ChevronDown, ChevronUp, FileText, MapPin, Upload, Users } from 'lucide-react'

interface PreviewMember { seq_no: number; full_name: string; position: string }
interface PreviewCollege { college: string; count: number; members: PreviewMember[] }
interface PreviewProvince { province: string; colleges: PreviewCollege[] }
interface PreviewData {
  total_colleges: number
  total_members: number
  provinces: PreviewProvince[]
}
interface ImportResult {
  success: boolean
  colleges?: number
  new_members?: number
  updated_members?: number
  provinces?: string[]
  error?: string
}

type Step = 'upload' | 'parsing' | 'preview' | 'importing' | 'done' | 'error'

const ease = [0.22, 1, 0.36, 1] as const

function CollegePreviewRow({ college }: { college: PreviewCollege }) {
  const [open, setOpen] = useState(false)
  const reduce = useReducedMotion()
  return (
    <div className="rounded-xl border border-[#DDEEF0] overflow-hidden">
      <button
        onClick={() => setOpen(v => !v)}
        className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left"
      >
        <div className="flex items-center gap-2 min-w-0">
          <Building2 size={14} className="flex-shrink-0 text-[#4A6B75]" />
          <span className="text-sm font-medium text-[#142F3A] truncate">{college.college}</span>
        </div>
        <div className="flex flex-shrink-0 items-center gap-2">
          <span className="rounded-full bg-[#DDF6F5] px-2 py-0.5 text-xs font-bold text-[#0D5964]">
            {college.count} คน
          </span>
          {open ? <ChevronUp size={14} className="text-[#4A6B75]" /> : <ChevronDown size={14} className="text-[#4A6B75]" />}
        </div>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={reduce ? false : { height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.18, ease }}
            className="overflow-hidden border-t border-[#F3FAFC]"
          >
            <div className="bg-[#F9FDFD] px-3 py-2 space-y-1">
              {college.members.map(m => (
                <div key={m.seq_no} className="flex items-baseline gap-2 py-0.5">
                  <span className="w-5 flex-shrink-0 text-right text-xs text-[#A0BAC0] tabular-nums">{m.seq_no}</span>
                  <span className="flex-1 min-w-0 text-xs text-[#142F3A] truncate">{m.full_name}</span>
                  <span className="flex-shrink-0 text-[11px] text-[#4A6B75] truncate max-w-[100px]">{m.position}</span>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default function AdminImportPage() {
  const router = useRouter()
  const fileRef = useRef<HTMLInputElement>(null)
  const reduce = useReducedMotion()

  const [step, setStep] = useState<Step>('upload')
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<PreviewData | null>(null)
  const [result, setResult] = useState<ImportResult | null>(null)
  const [errorMsg, setErrorMsg] = useState('')

  const handleFile = async (f: File) => {
    setFile(f)
    setStep('parsing')
    setErrorMsg('')

    const formData = new FormData()
    formData.append('file', f)

    const res = await fetch('/api/import/preview', { method: 'POST', body: formData })
    const data = await res.json()

    if (!res.ok || data.error) {
      setErrorMsg(data.error ?? 'ไม่สามารถอ่านไฟล์ได้')
      setStep('error')
    } else {
      setPreview(data)
      setStep('preview')
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const f = e.dataTransfer.files?.[0]
    if (f?.name.toLowerCase().endsWith('.docx')) handleFile(f)
  }

  const handleImport = async () => {
    if (!file) return
    setStep('importing')

    const formData = new FormData()
    formData.append('file', file)

    const res = await fetch('/api/import', { method: 'POST', body: formData })
    const data = await res.json()

    if (!res.ok || data.error) {
      setErrorMsg(data.error ?? 'นำเข้าไม่สำเร็จ')
      setStep('error')
    } else {
      setResult(data)
      setStep('done')
    }
  }

  const reset = () => {
    setStep('upload')
    setFile(null)
    setPreview(null)
    setResult(null)
    setErrorMsg('')
    if (fileRef.current) fileRef.current.value = ''
  }

  return (
    <div className="flex flex-col flex-1 pb-8">
      <div className="relative min-h-[159px] overflow-hidden bg-[#E3F6F4] px-5 pb-7 pt-8 text-[#142F3A]">
        <Image src="/qrsa/upload.webp" alt="" width={140} height={140} className="absolute -bottom-2 right-3 h-32 w-32 object-contain" />
        <div className="relative z-10 flex items-center gap-3">
          <button
            onClick={() => step === 'preview' ? reset() : router.push('/admin')}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-white/20"
          >
            <ArrowLeft size={16} />
          </button>
          <div>
            <h1 className="text-3xl font-bold">นำเข้าข้อมูล</h1>
            <p className="text-xs opacity-70">
              {step === 'upload' && 'อัปโหลดไฟล์ Word รายชื่อผู้เข้าร่วม'}
              {step === 'parsing' && 'กำลังอ่านไฟล์...'}
              {step === 'preview' && `พบ ${preview?.total_colleges} วิทยาลัย · ${preview?.total_members} คน`}
              {step === 'importing' && 'กำลังนำเข้าข้อมูล...'}
              {step === 'done' && 'นำเข้าเสร็จสิ้น'}
              {step === 'error' && 'เกิดข้อผิดพลาด'}
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-4 px-5 py-5">

        {/* ── Step: Upload ── */}
        {step === 'upload' && (
          <>
            <div
              onDrop={handleDrop}
              onDragOver={e => e.preventDefault()}
              onClick={() => fileRef.current?.click()}
              className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-[#A8DED6] bg-white px-6 py-10 text-center hover:bg-[#F3FAFC] transition-colors"
            >
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#DDF6F5]">
                <Upload size={28} className="text-[#0D5964]" />
              </div>
              <div>
                <div className="text-sm font-semibold text-[#142F3A]">คลิกหรือลากไฟล์มาวาง</div>
                <div className="mt-0.5 text-xs text-[#4A6B75]">รองรับไฟล์ .docx เท่านั้น · สูงสุด 10 MB</div>
              </div>
              <input
                ref={fileRef}
                type="file"
                accept=".docx"
                onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f) }}
                className="hidden"
              />
            </div>

            {/* Format guide */}
            <div className="rounded-2xl border border-[#F5EDD5] bg-[#FFF8E8] p-4">
              <div className="mb-2 text-sm font-semibold text-[#142F3A]">รูปแบบไฟล์ที่รองรับ</div>
              <ul className="space-y-1 text-xs text-[#5A6A5B]">
                <li className="flex items-start gap-1.5"><span className="mt-0.5 text-[#A07B30]">•</span>ไฟล์ .docx ที่มีตารางรายชื่อ (ได้ทั้ง 1 จังหวัดหรือหลายจังหวัดในไฟล์เดียว)</li>
                <li className="flex items-start gap-1.5"><span className="mt-0.5 text-[#A07B30]">•</span>แต่ละตารางมีหัว: (จังหวัด X) ชื่อวิทยาลัย</li>
                <li className="flex items-start gap-1.5"><span className="mt-0.5 text-[#A07B30]">•</span>คอลัมน์ข้อมูล: ที่ | ชื่อ-นามสกุล | ตำแหน่ง (คอลัมน์เพิ่มเติมจะถูกข้าม)</li>
                <li className="flex items-start gap-1.5"><span className="mt-0.5 text-[#A07B30]">•</span>ระบบอ่านจังหวัดและวิทยาลัยจากไฟล์อัตโนมัติ — ไม่ต้องกรอกเอง</li>
              </ul>
            </div>
          </>
        )}

        {/* ── Step: Parsing ── */}
        {step === 'parsing' && (
          <div className="space-y-3">
            <div className="flex items-center gap-3 rounded-2xl border border-[#DDEEF0] bg-white px-4 py-3">
              <FileText size={18} className="flex-shrink-0 text-[#0D5964]" />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-[#142F3A] truncate">{file?.name}</div>
                <div className="text-xs text-[#4A6B75]">{file ? (file.size / 1024).toFixed(1) + ' KB' : ''}</div>
              </div>
              <QrsaStatus busy><span className="text-xs text-[#4A6B75]">กำลังอ่าน...</span></QrsaStatus>
            </div>
            {[1,2,3].map(i => <QrsaSkeleton key={i} className="h-14" />)}
          </div>
        )}

        {/* ── Step: Preview ── */}
        {step === 'preview' && preview && (
          <>
            {/* File row */}
            <div className="flex items-center gap-3 rounded-2xl border border-[#DDEEF0] bg-white px-4 py-3">
              <FileText size={18} className="flex-shrink-0 text-[#0D5964]" />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-[#142F3A] truncate">{file?.name}</div>
                <div className="text-xs text-[#4A6B75]">{file ? (file.size / 1024).toFixed(1) + ' KB' : ''}</div>
              </div>
              <button onClick={reset} className="text-xs text-[#E16A5D] font-medium flex-shrink-0">เปลี่ยนไฟล์</button>
            </div>

            {/* Summary chips */}
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-2xl border border-[#DDEEF0] bg-white p-3 text-center">
                <div className="text-[22px] font-bold text-[#0D5964]">{preview.provinces.length}</div>
                <div className="text-[11px] text-[#4A6B75]">จังหวัด</div>
              </div>
              <div className="rounded-2xl border border-[#DDEEF0] bg-white p-3 text-center">
                <div className="text-[22px] font-bold text-[#0D5964]">{preview.total_colleges}</div>
                <div className="text-[11px] text-[#4A6B75]">วิทยาลัย</div>
              </div>
              <div className="rounded-2xl border border-[#DDEEF0] bg-white p-3 text-center">
                <div className="text-[22px] font-bold text-[#0D5964]">{preview.total_members}</div>
                <div className="text-[11px] text-[#4A6B75]">รายชื่อ</div>
              </div>
            </div>

            {/* Province + college list */}
            <QrsaPanel>
              <div className="rounded-2xl border border-[#DDEEF0] bg-white overflow-hidden">
                <div className="border-b border-[#DDEEF0] px-4 py-3 text-sm font-semibold text-[#142F3A]">
                  ตรวจสอบข้อมูลก่อนนำเข้า
                </div>
                <div className="space-y-0 divide-y divide-[#F3FAFC]">
                  {preview.provinces.map(prov => (
                    <div key={prov.province} className="px-4 py-3">
                      <div className="mb-2 flex items-center gap-1.5">
                        <MapPin size={13} className="flex-shrink-0 text-[#0D5964]" />
                        <span className="text-xs font-semibold text-[#0D5964] uppercase tracking-wide">
                          จังหวัด{prov.province}
                        </span>
                        <span className="ml-auto text-xs text-[#4A6B75]">
                          {prov.colleges.reduce((s, c) => s + c.count, 0)} คน
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        {prov.colleges.map(col => (
                          <CollegePreviewRow key={col.college} college={col} />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </QrsaPanel>

            {/* Confirm button */}
            <QrsaButton
              onClick={handleImport}
              className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#0D5964] font-semibold text-white text-base"
            >
              <Users size={18} />
              นำเข้า {preview.total_members} รายชื่อ
            </QrsaButton>
            <button onClick={reset} className="w-full text-center text-sm text-[#4A6B75]">ยกเลิก</button>
          </>
        )}

        {/* ── Step: Importing ── */}
        {step === 'importing' && (
          <div className="flex flex-col items-center gap-4 py-16">
            <QrsaStatus busy>
              <span className="text-sm text-[#4A6B75]">กำลังนำเข้า {preview?.total_members} รายชื่อ กรุณารอสักครู่...</span>
            </QrsaStatus>
          </div>
        )}

        {/* ── Step: Done ── */}
        {step === 'done' && result && (
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease }}
          >
            <QrsaPanel>
              <div className="rounded-2xl border border-[#A8DED6] bg-[#F0FAF8] p-5">
                <div className="flex items-start gap-4">
                  <Khram state="success" className="w-16 flex-shrink-0" />
                  <div className="flex-1">
                    <div className="text-base font-bold text-[#0D5964]">นำเข้าสำเร็จ!</div>
                    <div className="mt-2 space-y-1 text-sm text-[#4A6B75]">
                      <div className="flex items-center gap-2">
                        <MapPin size={13} className="text-[#0D5964]" />
                        <span>{result.provinces?.join(', ')}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Building2 size={13} className="text-[#0D5964]" />
                        <span>{result.colleges} วิทยาลัย</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Users size={13} className="text-[#0D5964]" />
                        <span>เพิ่มใหม่ {result.new_members} คน · อัปเดต {result.updated_members} คน</span>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="mt-4 flex gap-2">
                  <QrsaButton
                    onClick={reset}
                    className="flex-1 h-11 rounded-xl bg-[#0D5964] text-white text-sm font-medium"
                  >
                    นำเข้าไฟล์ต่อไป
                  </QrsaButton>
                  <QrsaButton
                    onClick={() => router.push('/admin/members')}
                    className="flex-1 h-11 rounded-xl border border-[#A8DED6] bg-white text-sm font-medium text-[#0D5964]"
                  >
                    ดูรายชื่อ
                  </QrsaButton>
                </div>
              </div>
            </QrsaPanel>
          </motion.div>
        )}

        {/* ── Step: Error ── */}
        {step === 'error' && (
          <QrsaPanel>
            <div className="rounded-2xl border border-[#FCE4DE] bg-[#FFF8F7] p-5">
              <div className="flex items-start gap-3">
                <Khram state="help" className="w-12 flex-shrink-0" />
                <div>
                  <div className="font-semibold text-[#C0392B]">เกิดข้อผิดพลาด</div>
                  <div className="mt-1 text-sm text-[#A05050]">{errorMsg}</div>
                </div>
              </div>
              <button
                onClick={reset}
                className="mt-4 w-full rounded-xl border border-[#DDEEF0] bg-white py-2.5 text-sm font-medium text-[#4A6B75]"
              >
                ลองใหม่
              </button>
            </div>
          </QrsaPanel>
        )}
      </div>
    </div>
  )
}
