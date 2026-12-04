import * as React from 'react'

import { LabsTabsNav } from './labs-tabs-nav'

export default function BenchLabsLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-[calc(100vh-60px)] bg-[#0D0919] text-[#F5F2F9]">
      <LabsTabsNav />
      {children}
    </div>
  )
}
