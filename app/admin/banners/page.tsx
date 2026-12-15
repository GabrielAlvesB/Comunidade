import type { Metadata } from "next"

import { PromotionsView } from "@/components/admin/promotions/promotions-view"

export const metadata: Metadata = { title: "Banners e promoções" }

export default function AdminBannersPage() {
  return <PromotionsView />
}
