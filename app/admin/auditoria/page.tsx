import type { Metadata } from "next"

import { AuditLogView } from "@/components/admin/audit-log-view"

export const metadata: Metadata = { title: "Auditoria" }

export default function AdminAuditPage() {
  return <AuditLogView />
}
