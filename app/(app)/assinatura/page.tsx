import type { Metadata } from "next"

import { SubscriptionView } from "@/components/billing/subscription-view"

export const metadata: Metadata = { title: "Minha assinatura" }

export default function SubscriptionPage() {
  return <SubscriptionView />
}
