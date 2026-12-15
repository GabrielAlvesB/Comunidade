import type { Metadata } from "next"

import { BadgesView } from "@/components/badges/badges-view"

export const metadata: Metadata = { title: "Conquistas" }

export default function BadgesPage() {
  return <BadgesView />
}
