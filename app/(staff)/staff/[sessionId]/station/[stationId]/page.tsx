import StaffQRDisplay from '@/components/pages/StaffQRDisplay'

export default function StationPage({ params }: { params: Promise<{ sessionId: string; stationId: string }> }) {
  return <StaffQRDisplay paramsPromise={params} />
}
