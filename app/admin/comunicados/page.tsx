import type { Metadata } from "next"

import { AnnouncementsView } from "@/components/admin/announcements-view"

export const metadata: Metadata = { title: "Comunicados" }

export default function AdminAnnouncementsPage() {
  return <AnnouncementsView />
}
