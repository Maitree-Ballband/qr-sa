import { QrsaPage } from '@/components/qrsa/qrsa-motion'

export default function Template({ children }: { children: React.ReactNode }) {
  return <QrsaPage className="flex min-h-[100dvh] flex-col">{children}</QrsaPage>
}
