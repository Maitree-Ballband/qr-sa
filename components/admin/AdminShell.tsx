'use client'

import { AdminBottomNav } from '@/components/qrsa/qrsa-layout'

export default function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="qrsa-design mx-auto flex min-h-[100dvh] w-full max-w-[430px] flex-col overflow-x-hidden bg-[#F3FAFC] shadow-[0_0_42px_rgba(20,83,100,.09)]">
      <main className="min-h-[100dvh] flex-1 pb-[84px]">{children}</main>
      <AdminBottomNav />
    </div>
  )
}
