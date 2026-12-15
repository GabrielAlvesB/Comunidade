import type { Metadata } from "next"
import { Suspense } from "react"

import { TopicView } from "@/components/topics/topic-view"

export const metadata: Metadata = { title: "Assunto" }

export default function TopicPage() {
  return (
    <Suspense>
      <TopicView />
    </Suspense>
  )
}
