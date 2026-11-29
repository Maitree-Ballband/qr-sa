'use client'

import { useState, useEffect, useCallback, use } from 'react'
import { useRouter } from 'next/navigation'
import { QRCodeSVG } from 'qrcode.react'
import { QrsaButton, QrsaSkeleton, Khram } from '@/components/qrsa/qrsa-motion'
import { ArrowLeft, Clock3 } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'

interface QrData {
  token: string
  expires_at: string
  interval_seconds: number
}

interface SessionInfo {
  title: string
  event: { title: string }
}

function toMMSS(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export default function AdminQRDisplay({
  paramsPromise,
}: {
  paramsPromise: Promise<{ sessionId: string; stationId: string }>
}) {
  const reduce = useReducedMotion()
  const params = use(paramsPromise)
  const { sessionId, stationId } = params
  const router = useRouter()

  const [qrData, setQrData] = useState<QrData | null>(null)
  const [sessionInfo, setSessionInfo] = useState<SessionInfo | null>(null)
  const [countdown, setCountdown] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchQR = useCallback(async () => {
    try {
      const res = await fetch('/api/qr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session_id: sessionId, station_id: stationId }),
      })
      if (!res.ok) {
        const err = await res.json()
        setError(err.error ?? 'ไม่สามารถสร้าง QR ได้')
        return
      }
      const data: QrData = await res.json()
      setQrData(data)
      setCountdown(data.interval_seconds)
      setLoading(false)
    } catch {
      setError('เกิดข้อผิดพลาด ไม่สามารถเชื่อมต่อได้')
    }
  }, [sessionId, stationId])

  useEffect(() => {
    fetch(`/api/sessions/${sessionId}`)
      .then(r => r.json())
      .then(setSessionInfo)
  }, [sessionId])

  useEffect(() => {
    let claimed = false
    const openStation = async () => {
      const response = await fetch('/api/staff/stations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'claim', session_id: sessionId, station_number: Number(stationId) }),
      })
      if (!response.ok) {
        const result = await response.json()
        setError(result.error ?? 'ไม่สามารถเปิดสถานีนี้ได้')
        setLoading(false)
        return
      }
      claimed = true
      await fetchQR()
    }
    queueMicrotask(openStation)
    return () => {
      if (!claimed) return
      void fetch('/api/staff/stations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'release', session_id: sessionId, station_number: Number(stationId) }),
        keepalive: true,
      })
    }
  }, [fetchQR, sessionId, stationId])

  useEffect(() => {
    if (!qrData) return
    const interval = setInterval(() => {
      setCountdown(c => {
        if (c <= 1) { fetchQR(); return qrData.interval_seconds }
        return c - 1
      })
    }, 1000)
    return () => clearInterval(interval)
  }, [qrData, fetchQR])

  if (error) {
    return (
      <div className="flex flex-col flex-1 items-center justify-center px-6 text-center gap-4 bg-[#F3FAFC]">
        <Khram state="offline" className="w-32" />
        <p className="text-sm text-[#4A6B75]">{error}</p>
        <QrsaButton
          onClick={() => router.push('/admin/scan')}
          className="h-12 px-6 rounded-2xl bg-[#0D5964] text-white font-medium text-sm"
        >
          กลับเลือกรอบ
        </QrsaButton>
      </div>
    )
  }

  return (
    <div className="relative flex flex-col overflow-hidden bg-white text-[#102A36] [container-type:inline-size]">
      <motion.button
        type="button"
        onClick={() => router.push('/admin/scan')}
        aria-label="กลับ"
        whileTap={reduce ? undefined : { scale: .92 }}
        className="absolute left-[4cqw] top-[4cqw] z-20 grid h-[12cqw] w-[12cqw] place-items-center text-[#102A36]"
      >
        <ArrowLeft className="h-[7cqw] w-[7cqw]" strokeWidth={2.2} />
      </motion.button>

      <div className="flex flex-1 flex-col items-center px-[7cqw] pt-[20cqw] text-center">
        <h1 className="text-[clamp(36px,12cqw,52px)] font-bold leading-none tracking-[-.04em]">เช็กเข้า</h1>
        <p className="mt-[5cqw] text-[clamp(18px,6cqw,26px)] font-bold leading-tight text-[#4A626F]">
          {sessionInfo?.event?.title ?? '...'} · {sessionInfo?.title ?? '...'}
        </p>
        <p className="mt-[2cqw] text-[clamp(13px,4cqw,18px)] text-[#8AACB5]">สถานี {stationId}</p>

        <div className="mt-[13cqw] grid h-[74cqw] w-[74cqw] place-items-center bg-white">
          {loading ? (
            <QrsaSkeleton className="h-full w-full rounded-none" />
          ) : qrData ? (
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={qrData.token}
                initial={reduce ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduce ? 0 : .1 }}
                className="h-full w-full"
              >
                <QRCodeSVG value={qrData.token} size={320} level="H" includeMargin={false} fgColor="#000000" className="h-full w-full" />
              </motion.div>
            </AnimatePresence>
          ) : null}
        </div>

        <motion.div
          animate={{ backgroundColor: countdown <= 5 ? '#FFF2DA' : '#CFF5EC' }}
          transition={{ duration: reduce ? 0 : .2 }}
          className="mt-[14cqw] flex h-[17cqw] min-w-[54cqw] items-center justify-center gap-[4cqw] rounded-full px-[8cqw] text-[#194657]"
        >
          <Clock3 className="h-[8cqw] w-[8cqw]" strokeWidth={2.5} />
          <span className="text-[clamp(24px,8cqw,34px)] font-bold leading-none tabular-nums">
            {toMMSS(countdown)}
          </span>
        </motion.div>

        <button
          onClick={() => router.push('/admin/add-member')}
          className="mt-[8cqw] rounded-full border border-[#A8DED6] bg-white px-[8cqw] py-[3cqw] text-[clamp(13px,4cqw,16px)] font-semibold text-[#0D5964]"
        >
          + เพิ่ม Walk-in
        </button>
      </div>
    </div>
  )
}
