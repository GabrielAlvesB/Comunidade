import type { Metadata } from "next"
import { Suspense } from "react"

import { PostView } from "@/components/topics/post-view"

export const metadata: Metadata = { title: "Discussão" }

export default function PostPage() {
  return (
    <Suspense>
      <PostView />
    </Suspense>
  )
}
