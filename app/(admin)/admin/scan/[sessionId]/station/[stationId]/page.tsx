import AdminQRDisplay from '@/components/pages/AdminQRDisplay'

export default function QRDisplayPage({
  params,
}: {
  params: Promise<{ sessionId: string; stationId: string }>
}) {
  return <AdminQRDisplay paramsPromise={params} />
}
