import type { Metadata } from "next"
import { Suspense } from "react"

import { PublicProfileView } from "@/components/profile/public-profile-view"

export const metadata: Metadata = { title: "Perfil" }

export default function PublicProfilePage() {
  return (
    <Suspense>
      <PublicProfileView />
    </Suspense>
  )
}
