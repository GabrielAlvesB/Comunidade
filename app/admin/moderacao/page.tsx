import type { Metadata } from "next"

import { ModerationView } from "@/components/admin/moderation-view"

export const metadata: Metadata = { title: "Moderação" }

export default function AdminModerationPage() {
  return <ModerationView />
}
