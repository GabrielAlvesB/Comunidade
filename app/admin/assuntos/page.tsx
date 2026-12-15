import type { Metadata } from "next"

import { TopicsAdminView } from "@/components/admin/topics/topics-admin-view"

export const metadata: Metadata = { title: "Assuntos" }

export default function AdminTopicsPage() {
  return <TopicsAdminView />
}
