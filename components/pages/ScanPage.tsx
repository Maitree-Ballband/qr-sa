'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { BrowserMultiFormatReader } from '@zxing/library'
import Image from 'next/image'
import { QrsaStatus, Khram, QrsaPanel, QrsaButton } from '@/components/qrsa/qrsa-motion'
import { ArrowLeft, UserRound } from 'lucide-react'
import type { ScanResult } from '@/lib/types'
import { motion, useReducedMotion } from 'motion/react'

type ScanState = 'scanning' | 'processing' | 'done' | 'camera_error'

function useClock() {
  const [time, setTime] = useState('')
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat('th-TH', { timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit' })
    const tick = () => setTime(fmt.format(new Date()))
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])
  return time
}

export default function ScanPage() {
  const reduce = useReducedMotion()
  const router = useRouter()
  const videoRef = useRef<HTMLVideoElement>(null)
  const readerRef = useRef<BrowserMultiFormatReader | null>(null)
  const [scanState, setScanState] = useState<ScanState>('scanning')
  const [result, setResult] = useState<ScanResult | null>(null)
  const [cameraError, setCameraError] = useState('')
  const processingRef = useRef(false)
  const clock = useClock()
  const confirmedTime = result?.confirmed_at
    ? new Date(result.confirmed_at).toLocaleTimeString('th-TH', {
        timeZone: 'Asia/Bangkok',
        hour: '2-digit',
        minute: '2-digit',
      })
    : clock

  const stopCamera = useCallback(() => {
    readerRef.current?.reset()
    if (videoRef.current?.srcObject) {
      const tracks = (videoRef.current.srcObject as MediaStream).getTracks()
      tracks.forEach(t => t.stop())
    }
  }, [])

  const handleScan = useCallback(async (token: string) => {
    if (processingRef.current) return
    processingRef.current = true
    stopCamera()
    setScanState('processing')
    try {
      const res = await fetch('/api/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      })
      const data: ScanResult = await res.json()
      setResult(data)
      setScanState('done')
    } catch {
      setResult({ status: 'invalid_token', reason: 'เกิดข้อผิดพลาด ไม่สามารถเชื่อมต่อได้' })
      setScanState('done')
    }
  }, [stopCamera])

  useEffect(() => {
    const reader = new BrowserMultiFormatReader()
    readerRef.current = reader
    reader.decodeFromConstraints(
      { video: { facingMode: 'environment' } },
      videoRef.current!,
      (result, err) => {
        if (result && !processingRef.current) handleScan(result.getText())
        if (err && err.name === 'NotAllowedError') {
          setCameraError('ไม่ได้รับสิทธิ์ใช้งานกล้อง กรุณาอนุญาตในการตั้งค่าเบราว์เซอร์')
          setScanState('camera_error')
        }
      }
    ).catch(e => {
      setCameraError(e.message ?? 'ไม่สามารถเปิดกล้องได้')
      setScanState('camera_error')
    })
    return () => { stopCamera() }
  }, [handleScan, stopCamera])

  const restartScan = useCallback(() => {
    processingRef.current = false
    setScanState('scanning')
    setResult(null)
    const reader = new BrowserMultiFormatReader()
    readerRef.current = reader
    reader.decodeFromConstraints(
      { video: { facingMode: 'environment' } },
      videoRef.current!,
      (r) => { if (r && !processingRef.current) handleScan(r.getText()) }
    ).catch(() => {})
  }, [handleScan])

  // Auto-reset 2s after confirmed/duplicate/error (not expired — user must get a new QR first)
  useEffect(() => {
    if (scanState !== 'done' || !result) return
    if (result.status === 'expired') return
    const timer = setTimeout(() => restartScan(), 2000)
    return () => clearTimeout(timer)
  }, [scanState, result, restartScan])

  return (
    <div className="relative flex min-h-[100dvh] flex-col overflow-hidden rounded-[clamp(20px,6vw,28px)] border-[4px] border-white bg-[#303334] [container-type:inline-size]">
      {/* Back button */}
      {scanState === 'scanning' && (
        <motion.button
          onClick={() => { stopCamera(); router.push('/home') }}
          whileTap={reduce ? undefined : { scale: .94 }}
          className="absolute left-[7cqw] top-[10cqw] z-20 flex h-[13cqw] w-[13cqw] items-center justify-center rounded-[4cqw] bg-white/95 text-[#142F3A] shadow-lg"
          aria-label="กลับ"
        >
          <ArrowLeft className="h-[7cqw] w-[7cqw]" strokeWidth={2.3} />
        </motion.button>
      )}

      {/* Camera + scan frame */}
      {scanState === 'scanning' && (
        <>
          <video
            ref={videoRef}
            className="absolute inset-0 w-full h-full object-cover"
            playsInline
            muted
          />
          {/* Dark overlay with transparent window */}
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center pb-[20cqw]">
            {/* Semi-dark mask above */}
            <div className="w-full flex-1 bg-black/30" />
            <div className="flex w-full">
              <div className="flex-1 bg-black/30" />
              <div className="relative h-[65cqw] w-[70cqw]">
                {/* White corner brackets from the supplied camera reference */}
                <span className="absolute left-0 top-0 h-[14cqw] w-[14cqw] rounded-tl-[5cqw] border-l-[5px] border-t-[5px] border-white" />
                <span className="absolute right-0 top-0 h-[14cqw] w-[14cqw] rounded-tr-[5cqw] border-r-[5px] border-t-[5px] border-white" />
                <span className="absolute bottom-0 left-0 h-[14cqw] w-[14cqw] rounded-bl-[5cqw] border-b-[5px] border-l-[5px] border-white" />
                <span className="absolute bottom-0 right-0 h-[14cqw] w-[14cqw] rounded-br-[5cqw] border-b-[5px] border-r-[5px] border-white" />
                {/* Animated scan line */}
                <span
                  className="absolute inset-x-0 h-[3px] bg-[#70FFE5] shadow-[0_0_14px_4px_rgba(66,232,212,.55)]"
                  style={{ animation: reduce ? 'none' : 'scanline 2s ease-in-out infinite', top: '50%' }}
                />
              </div>
              <div className="flex-1 bg-black/30" />
            </div>
            {/* Semi-dark mask below */}
            <div className="w-full flex-1 bg-black/30" />
          </div>

          {/* Bottom hint */}
          <div className="absolute bottom-[10cqw] left-0 right-0 z-20 px-6 text-center">
            <span className="text-[clamp(16px,5.8cqw,24px)] font-bold text-white">เล็งกล้องไปที่ QR หน้างาน</span>
          </div>
        </>
      )}

      {/* Scan line animation */}
      <style>{`
        @keyframes scanline {
          0%   { top: 10%; }
          50%  { top: 80%; }
          100% { top: 10%; }
        }
      `}</style>

      {/* Processing */}
      {scanState === 'processing' && (
        <div className="flex flex-col flex-1 items-center justify-center bg-[#F3FAFC] gap-4 px-6">
          <QrsaStatus busy>
            <span className="text-[#0D5964] font-medium">กำลังบันทึก กรุณารอ...</span>
          </QrsaStatus>
          <p className="text-xs text-[#4A6B75] text-center">อย่าปิดหน้าจอ รอจนกว่าระบบจะยืนยัน</p>
        </div>
      )}

      {/* Result — confirmed */}
      {scanState === 'done' && result?.status === 'confirmed' && result.attendance_id && (
        <div key={result.attendance_id} className="relative min-h-[100dvh] flex-1 overflow-hidden rounded-[clamp(26px,9cqw,40px)] bg-gradient-to-b from-[#F6FDFE] to-[#EEFAFC] [container-type:inline-size]">
          <motion.div initial={reduce ? false : { opacity: 0, scale: .88, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: reduce ? 0 : .36, ease: [.22, 1, .36, 1] }} className="absolute left-1/2 top-[13cqw] w-[36cqw] -translate-x-1/2">
            <Image src="/qrsa/success-check.png" alt="" width={1254} height={1254} priority className="h-auto w-full" />
          </motion.div>

          <h1 className="absolute left-0 right-0 top-[51cqw] text-center text-[clamp(31px,10.5cqw,45px)] font-bold leading-none tracking-[-.03em] text-[#102A36]">
            เช็กเข้าแล้ว
          </h1>

          <motion.div initial={reduce ? false : { opacity: 0, y: 10, scale: .97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: reduce ? 0 : .4, delay: reduce ? 0 : .06, ease: [.22, 1, .36, 1] }} className="absolute left-1/2 top-[69cqw] w-[78cqw] -translate-x-1/2">
            <Image src="/qrsa/success-turtle.png" alt="" width={1383} height={1137} priority className="h-auto w-full" />
          </motion.div>

          <div className="absolute bottom-[37cqw] left-1/2 flex h-[28cqw] w-[90cqw] -translate-x-1/2 items-center rounded-[7cqw] bg-gradient-to-r from-[#E6F7F3] to-[#F0FAF8] px-[8cqw]">
            <UserRound className="h-[13cqw] w-[13cqw] fill-[#237E72] text-[#237E72]" strokeWidth={1.7} />
            <div className="mx-[6cqw] h-[16cqw] w-px bg-[#7CCBBE]" />
            <div className="min-w-0 text-left leading-tight text-[#102A36]">
              <div className="max-w-[52cqw] truncate text-[clamp(17px,6cqw,26px)] font-bold">{result.member_name ?? ''}</div>
              <time className="text-[clamp(27px,9.5cqw,41px)] font-bold tabular-nums">{confirmedTime}</time>
            </div>
          </div>

          <p className="absolute bottom-[30cqw] left-0 right-0 text-center text-[3.5cqw] text-[#5A8C88]">สแกนคนถัดไปอัตโนมัติ...</p>
          <QrsaButton
            onClick={() => router.push('/home')}
            className="absolute bottom-[8cqw] left-1/2 flex h-[20cqw] w-[90cqw] -translate-x-1/2 items-center justify-center rounded-[7cqw] bg-gradient-to-b from-[#237A7B] to-[#075763] text-[clamp(21px,7cqw,30px)] font-bold text-white shadow-[0_8px_18px_rgba(13,89,100,.16)]"
          >
            เสร็จสิ้น
          </QrsaButton>
        </div>
      )}

      {/* Result — duplicate */}
      {scanState === 'done' && result?.status === 'duplicate' && (
        <div className="flex min-h-[100dvh] flex-1 flex-col items-center bg-[#F3FAFC] px-5 pb-8 pt-[13cqw] text-center text-[#142F3A]">
          <h1 className="text-[clamp(32px,10cqw,44px)] font-bold leading-none">เช็กชื่อแล้ว</h1>
          <p className="mt-3 text-[clamp(15px,4.8cqw,20px)] text-[#52717B]">รายการนี้ถูกบันทึกไว้ก่อนหน้านี้</p>
          <Image src="/qrsa/duplicate.webp" alt="" width={280} height={280} priority className="my-auto h-auto w-[72cqw] max-w-[280px] object-contain" />
          <div className="mb-4 flex min-h-[87px] w-full items-center rounded-[22px] border border-[#CFE1E4] bg-white px-5 text-left">
            <UserRound className="mr-4 h-10 w-10 flex-none fill-[#237E72] text-[#237E72]" strokeWidth={1.6} />
            <div className="min-w-0">
              <p className="truncate text-xl font-bold">{result.member_name ?? 'บันทึกการเช็กชื่อแล้ว'}</p>
              <p className="mt-1 text-base font-medium text-[#52717B]">รอบนี้ · {confirmedTime}</p>
            </div>
          </div>
          <p className="mb-2 text-sm text-[#52717B]">สแกนคนถัดไปอัตโนมัติ...</p>
          <QrsaButton onClick={() => router.push('/home')} className="flex min-h-[61px] w-full items-center justify-center rounded-[22px] bg-[#0D6670] text-xl font-bold text-white">
            กลับหน้าหลัก
          </QrsaButton>
        </div>
      )}

      {/* Result — expired */}
      {scanState === 'done' && result?.status === 'expired' && (
        <div className="flex min-h-[100dvh] flex-1 flex-col items-center bg-[#F3FAFC] px-5 pb-8 pt-[13cqw] text-center text-[#142F3A]">
          <h1 className="text-[clamp(32px,10cqw,44px)] font-bold leading-none">QR หมดอายุ</h1>
          <p className="mt-3 text-[clamp(15px,4.8cqw,20px)] text-[#52717B]">ขอ QR ใหม่จากเจ้าหน้าที่ แล้วลองอีกครั้ง</p>
          <Image src="/qrsa/expired.webp" alt="" width={290} height={290} priority className="my-auto h-auto w-[74cqw] max-w-[290px] object-contain" />
          <QrsaButton onClick={restartScan} className="flex min-h-[61px] w-full items-center justify-center rounded-[22px] bg-[#0D6670] text-xl font-bold text-white">
            สแกนใหม่
          </QrsaButton>
          <button type="button" onClick={() => router.push('/home')} className="mt-2 min-h-12 w-full text-lg font-bold text-[#0D6670] underline underline-offset-4">
            กลับหน้าหลัก
          </button>
        </div>
      )}

      {/* Result — expired / invalid */}
      {scanState === 'done' && result && result.status !== 'confirmed' && result.status !== 'duplicate' && result.status !== 'expired' && (
        <div className="relative min-h-[100dvh] flex-1 overflow-hidden rounded-[clamp(26px,9cqw,40px)] bg-[#E7FAFE]">
          <Image
            src="/qrsa/scan-failed-screen.png"
            alt="สแกนไม่สำเร็จ วาง QR ให้อยู่ในกรอบ แล้วลองอีกครั้ง"
            fill
            priority
            sizes="(max-width: 430px) 100vw, 430px"
            className="object-fill"
          />
          <button
            type="button"
            onClick={restartScan}
            aria-label="ลองสแกนอีกครั้ง"
            className="absolute bottom-[12.4%] left-[4.4%] z-10 h-[9.3%] w-[91.2%] rounded-[8cqw] bg-transparent"
          />
          <button
            type="button"
            onClick={() => router.push('/home')}
            aria-label="กลับหน้าหลัก"
            className="absolute bottom-[4.7%] left-1/2 z-10 h-[5.2%] w-[43%] -translate-x-1/2 bg-transparent"
          />
        </div>
      )}

      {/* Camera error */}
      {scanState === 'camera_error' && (
        <div className="flex flex-col flex-1 items-center justify-center bg-[#F3FAFC] px-6">
          <QrsaPanel>
            <div className="text-center space-y-4">
              <Khram state="help" className="w-36 mx-auto" />
              <div>
                <h2 className="text-lg font-bold text-[#B91C1C]">เปิดกล้องไม่ได้</h2>
                <p className="text-sm text-[#4A6B75] mt-1">{cameraError}</p>
              </div>
              <div className="bg-[#FFF2DA] rounded-xl p-4 text-sm text-left space-y-1">
                <p className="font-medium">วิธีแก้ไข:</p>
                <p>1. ไปที่การตั้งค่าเบราว์เซอร์</p>
                <p>2. ค้นหา &quot;สิทธิ์กล้อง&quot;</p>
                <p>3. อนุญาตการเข้าถึงกล้อง</p>
                <p>4. รีโหลดหน้านี้</p>
              </div>
              <QrsaButton
                onClick={() => router.push('/home')}
                className="h-12 w-full rounded-2xl border-2 border-[#0D5964] text-[#0D5964] font-semibold"
              >
                กลับหน้าหลัก
              </QrsaButton>
            </div>
          </QrsaPanel>
        </div>
      )}
    </div>
  )
}
