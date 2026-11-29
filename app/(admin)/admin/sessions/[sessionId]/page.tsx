import AdminSessionDetail from '@/components/pages/AdminSessionDetail'

export default function SessionDetail({ params }: { params: Promise<{ sessionId: string }> }) {
  return <AdminSessionDetail paramsPromise={params} />
}
