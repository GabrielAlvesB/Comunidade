import type { Metadata } from "next"

import { VipHighlightsView } from "@/components/admin/vip/vip-highlights-view"

export const metadata: Metadata = { title: "Área VIP" }

export default function AdminVipPage() {
  return <VipHighlightsView />
}
