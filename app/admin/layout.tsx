import type { Metadata } from "next"

import { AdminShell } from "@/components/admin/admin-shell"
import { AppShell } from "@/components/layout/app-shell"

export const metadata: Metadata = { title: { default: "Administração", template: "%s · Admin · Hora de Codar" } }

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell>
      <AdminShell>{children}</AdminShell>
    </AppShell>
  )
}
