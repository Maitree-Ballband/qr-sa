'use client'

import { useState, useEffect, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { QrsaPanel, QrsaButton, QrsaStatus, QrsaSwap, Khram, BackToTopFAB } from '@/components/qrsa/qrsa-motion'
import { ArrowLeft, FileText, FileSpreadsheet, Filter, Search, ChevronDown } from 'lucide-react'

interface Event { id: string; title: string }
interface Session { id: string; title: string; date: string; event_id: string }
interface AttendanceRow {
  id: string
  scanned_at: string
  member: { full_name: string; position: string; college: { name: string; province: { name: string } } }
  session: { title: string; event: { title: string } }
  station_id: string
}

const thDate = new Intl.DateTimeFormat('th-TH', {
  timeZone: 'Asia/Bangkok',
  dateStyle: 'short',
  timeStyle: 'short',
})

const PREVIEW_SIZE = 50

export default function AdminReportsPage() {
  const router = useRouter()
  const [events, setEvents] = useState<Event[]>([])
  const [sessions, setSessions] = useState<Session[]>([])
  const [rows, setRows] = useState<AttendanceRow[]>([])
  const [filters, setFilters] = useState({ event_id: '', session_id: '', date_from: '', date_to: '' })
  const [loading, setLoading] = useState(false)
  const [exporting, setExporting] = useState<'pdf' | 'excel' | null>(null)
  const [searched, setSearched] = useState(false)
  const [rawResultSearch, setRawResultSearch] = useState('')
  const [resultSearch, setResultSearch] = useState('')
  const [previewPage, setPreviewPage] = useState(1)
  const [, startTransition] = useTransition()

  useEffect(() => {
    fetch('/api/admin/events').then(r => r.json()).then(data => setEvents(data ?? []))
  }, [])

  useEffect(() => {
    if (!filters.event_id) { queueMicrotask(() => setSessions([])); return }
    fetch(`/api/admin/sessions?event_id=${filters.event_id}`)
      .then(r => r.json()).then(setSessions)
  }, [filters.event_id])

  const search = async () => {
    setLoading(true)
    setSearched(true)
    setPreviewPage(1)
    setRawResultSearch('')
    setResultSearch('')
    const params = new URLSearchParams()
    if (filters.event_id) params.set('event_id', filters.event_id)
    if (filters.session_id) params.set('session_id', filters.session_id)
    if (filters.date_from) params.set('date_from', filters.date_from)
    if (filters.date_to) params.set('date_to', filters.date_to)
    const res = await fetch(`/api/admin/reports?${params}`)
    setRows(await res.json())
    setLoading(false)
  }

  const exportExcel = async () => {
    setExporting('excel')
    const { utils, writeFile } = await import('xlsx')
    const wsData = [
      ['ลำดับ', 'ชื่อ-นามสกุล', 'ตำแหน่ง', 'วิทยาลัย', 'จังหวัด', 'งาน', 'รอบ', 'เวลาเช็กชื่อ', 'สถานี'],
      ...rows.map((r, i) => [
        i + 1,
        r.member?.full_name ?? '',
        r.member?.position ?? '',
        r.member?.college?.name ?? '',
        r.member?.college?.province?.name ?? '',
        r.session?.event?.title ?? '',
        r.session?.title ?? '',
        thDate.format(new Date(r.scanned_at)),
        r.station_id ?? '',
      ])
    ]
    const ws = utils.aoa_to_sheet(wsData)
    ws['!cols'] = [4, 20, 20, 25, 12, 25, 15, 18, 6].map(w => ({ wch: w }))
    const wb = utils.book_new()
    utils.book_append_sheet(wb, ws, 'รายงานเช็กชื่อ')
    writeFile(wb, `QRsa-รายงานเช็กชื่อ-${new Date().toLocaleDateString('th-TH')}.xlsx`)
    setExporting(null)
  }

  const exportPDF = () => {
    window.print()
  }

  const inputClass = "w-full rounded-xl border border-[#DDEEF0] bg-white px-4 py-3 text-sm outline-none focus:border-[#0D5964]"

  return (
    <>
      {/* Print-only report — hidden on screen, visible when window.print() is called */}
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #qrsa-print, #qrsa-print * { visibility: visible; }
          #qrsa-print {
            position: absolute; left: 0; top: 0; width: 100%;
            font-family: 'Sarabun', 'TH Sarabun New', sans-serif; font-size: 10pt;
          }
          #qrsa-print table { width: 100%; border-collapse: collapse; }
          #qrsa-print th { background: #0d5964; color: white; padding: 5px 7px; text-align: left; font-size: 9pt; }
          #qrsa-print td { padding: 4px 7px; border-bottom: 1px solid #ddd; font-size: 9pt; }
          #qrsa-print tr:nth-child(even) td { background: #f3fafc; }
          #qrsa-print h2 { font-size: 13pt; margin: 0 0 2px; }
          #qrsa-print p { font-size: 9pt; color: #555; margin: 0 0 10px; }
        }
      `}</style>
      <div id="qrsa-print" style={{ display: 'none' }}>
        <h2>QRsa — รายงานการเช็กชื่อ</h2>
        <p>พิมพ์เมื่อ: {thDate.format(new Date())} · จำนวน: {rows.length} คน</p>
        <table>
          <thead>
            <tr>
              <th>#</th><th>ชื่อ-นามสกุล</th><th>ตำแหน่ง</th>
              <th>วิทยาลัย</th><th>จังหวัด</th><th>งาน</th><th>รอบ</th><th>เวลา</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.id}>
                <td>{i + 1}</td>
                <td>{r.member?.full_name ?? ''}</td>
                <td>{r.member?.position ?? ''}</td>
                <td>{r.member?.college?.name ?? ''}</td>
                <td>{r.member?.college?.province?.name ?? ''}</td>
                <td>{r.session?.event?.title ?? ''}</td>
                <td>{r.session?.title ?? ''}</td>
                <td>{thDate.format(new Date(r.scanned_at))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

    <div className="flex flex-col flex-1 pb-8">
      <div className="relative min-h-[159px] overflow-hidden bg-[#E3F6F4] px-5 pb-7 pt-8 text-[#142F3A]">
        <Image src="/qrsa/report.webp" alt="" width={140} height={140} className="absolute -bottom-2 right-3 h-32 w-32 object-contain" />
        <div className="relative z-10 flex items-center gap-3">
          <button onClick={() => router.push('/admin')} className="min-w-[48px] min-h-[48px] rounded-full bg-white/20 flex items-center justify-center">
            <ArrowLeft size={16} />
          </button>
          <div>
            <h1 className="text-3xl font-bold">รายงาน</h1>
            <p className="text-xs opacity-70">กรองและส่งออกข้อมูลเช็กชื่อ</p>
          </div>
        </div>
      </div>

      <div className="space-y-4 px-5 py-5">
        {/* Filters */}
        <div className="bg-white rounded-2xl border border-[#DDEEF0] p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-medium text-[#142F3A]">
            <Filter size={15} /> ตัวกรอง
          </div>

          <select value={filters.event_id} onChange={e => setFilters(f => ({ ...f, event_id: e.target.value, session_id: '' }))} className={inputClass}>
            <option value="">ทุก Event</option>
            {events.map(ev => <option key={ev.id} value={ev.id}>{ev.title}</option>)}
          </select>

          {sessions.length > 0 && (
            <select value={filters.session_id} onChange={e => setFilters(f => ({ ...f, session_id: e.target.value }))} className={inputClass}>
              <option value="">ทุก Session</option>
              {sessions.map(s => <option key={s.id} value={s.id}>{s.title} · {s.date}</option>)}
            </select>
          )}

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs text-[#4A6B75]">วันที่เริ่ม</label>
              <input type="date" className={inputClass} value={filters.date_from} onChange={e => setFilters(f => ({ ...f, date_from: e.target.value }))} />
            </div>
            <div>
              <label className="text-xs text-[#4A6B75]">วันที่สิ้นสุด</label>
              <input type="date" className={inputClass} value={filters.date_to} onChange={e => setFilters(f => ({ ...f, date_to: e.target.value }))} />
            </div>
          </div>

          <QrsaButton onClick={search} busy={loading} className="h-12 w-full rounded-xl bg-[#0D5964] text-white font-medium">
            {loading ? <QrsaStatus busy>กำลังโหลด...</QrsaStatus> : 'ค้นหา'}
          </QrsaButton>
        </div>

        {/* Results summary + export */}
        {searched && !loading && (() => {
          const filteredRows = resultSearch
            ? rows.filter(r =>
                r.member?.full_name?.includes(resultSearch) ||
                r.member?.college?.name?.includes(resultSearch) ||
                r.member?.college?.province?.name?.includes(resultSearch)
              )
            : rows
          const previewRows = filteredRows.slice(0, previewPage * PREVIEW_SIZE)
          const hasMorePreview = filteredRows.length > previewRows.length

          return (
            <QrsaPanel>
              <div className="space-y-3">
                {/* Count + export */}
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <div className="inline-block text-2xl font-bold text-[#0D5964]">
                      <QrsaSwap stateKey={String(filteredRows.length)}>{filteredRows.length}</QrsaSwap>
                    </div>
                    <span className="text-sm text-[#4A6B75] ml-2">
                      รายการ{resultSearch ? ` · กรองจาก ${rows.length}` : ''}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={exportExcel} disabled={rows.length === 0 || exporting !== null} className="flex items-center gap-1.5 h-10 px-4 rounded-xl bg-[#A8DED6] text-[#0D5964] font-medium text-sm disabled:opacity-50">
                      {exporting === 'excel' ? <QrsaStatus busy><span className="text-xs">...</span></QrsaStatus> : <><FileSpreadsheet size={15} /> Excel</>}
                    </button>
                    <button onClick={exportPDF} disabled={rows.length === 0} className="flex items-center gap-1.5 h-10 px-4 rounded-xl bg-[#0D5964] text-white font-medium text-sm disabled:opacity-50">
                      <FileText size={15} /> PDF
                    </button>
                  </div>
                </div>

                {/* Search in results */}
                {rows.length > 0 && (
                  <div className="relative">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#4A6B75]" />
                    <input
                      className="w-full rounded-xl border border-[#DDEEF0] bg-white py-2.5 pl-9 pr-4 text-sm outline-none focus:border-[#0D5964]"
                      placeholder="กรองในผลลัพธ์..."
                      value={rawResultSearch}
                      onChange={e => {
                        setRawResultSearch(e.target.value)
                        setPreviewPage(1)
                        startTransition(() => setResultSearch(e.target.value))
                      }}
                    />
                  </div>
                )}

                {/* Preview list */}
                {filteredRows.length > 0 ? (
                  <>
                    <div className="space-y-1">
                      {previewRows.map((row, i) => (
                        <div key={row.id} className="bg-white rounded-xl border border-[#DDEEF0] px-3 py-2.5 flex items-start gap-3">
                          <div className="text-xs text-[#4A6B75] w-5 flex-shrink-0 pt-0.5 tabular-nums">{i + 1}</div>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium truncate">{row.member?.full_name}</div>
                            <div className="text-xs text-[#4A6B75] truncate">{row.member?.college?.name}</div>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <div className="text-xs text-[#0D5964] font-medium">{row.session?.title}</div>
                            <div className="text-xs text-[#4A6B75] font-mono">
                              {new Date(row.scanned_at).toLocaleTimeString('th-TH', { timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit' })}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {hasMorePreview && (
                      <QrsaButton
                        onClick={() => setPreviewPage(p => p + 1)}
                        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[#DDEEF0] bg-white py-3 text-sm font-medium text-[#0D5964]"
                      >
                        <ChevronDown size={16} />
                        แสดงเพิ่ม ({filteredRows.length - previewRows.length} รายการ)
                      </QrsaButton>
                    )}
                  </>
                ) : (
                  <div className="py-10 flex flex-col items-center gap-3">
                    <Khram state="empty" className="w-24" />
                    <p className="text-sm text-[#4A6B75]">{resultSearch ? 'ไม่พบรายการที่ตรงกัน' : 'ไม่พบข้อมูลตามเงื่อนไขที่เลือก'}</p>
                  </div>
                )}
              </div>
            </QrsaPanel>
          )
        })()}

        <BackToTopFAB bottomOffset={76} />
      </div>
    </div>
    </>
  )
}
