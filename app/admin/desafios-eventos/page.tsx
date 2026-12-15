import type { Metadata } from "next"

import { ChallengesEventsView } from "@/components/admin/challenges-events/challenges-events-view"

export const metadata: Metadata = { title: "Desafios e eventos" }

export default function AdminChallengesEventsPage() {
  return <ChallengesEventsView />
}
