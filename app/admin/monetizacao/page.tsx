import type { Metadata } from "next"

import { MonetizationView } from "@/components/admin/monetization/monetization-view"

export const metadata: Metadata = { title: "Monetização" }

export default function AdminMonetizationPage() {
  return <MonetizationView />
}
