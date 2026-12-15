import type { Metadata } from "next"

import { PricingView } from "@/components/billing/pricing-view"

export const metadata: Metadata = { title: "Planos" }

export default function PlansPage() {
  return <PricingView />
}
