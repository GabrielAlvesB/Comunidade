"use client"

import { ExternalLink } from "lucide-react"
import Link from "next/link"

import { CertificatesManager } from "@/components/certificates/certificates-manager"
import { FadeIn } from "@/components/shared/motion"
import { PageHeader } from "@/components/shared/page-header"
import { Button } from "@/components/ui/button"
import { useRequiredUser } from "@/hooks/use-current-user"
import { ProfileForm } from "./profile-form"
import { ProfileStats } from "./profile-stats"

export function ProfileView() {
  const user = useRequiredUser()

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="sua conta"
        title="Meu perfil"
        description="Edite como você aparece na comunidade. As mudanças ficam salvas neste navegador (demo)."
        actions={
          <Button variant="outline" asChild>
            <Link href={`/u/${user.username}`}>
              <ExternalLink /> Ver perfil público
            </Link>
          </Button>
        }
      />
      <FadeIn>
        <section aria-labelledby="stats-title" className="space-y-3">
          <h2 id="stats-title" className="text-base font-semibold">
            Estatísticas
          </h2>
          <ProfileStats user={user} />
        </section>
      </FadeIn>
      <FadeIn delay={0.03}>
        <section aria-labelledby="certificates-title" className="space-y-3">
          <h2 id="certificates-title" className="text-base font-semibold">
            Certificados
          </h2>
          <CertificatesManager />
        </section>
      </FadeIn>
      <FadeIn delay={0.05}>
        <section aria-labelledby="edit-title" className="space-y-3">
          <h2 id="edit-title" className="text-base font-semibold">
            Editar perfil
          </h2>
          {/* key resets the form if the active account changes (role switch) */}
          <ProfileForm key={user.id} user={user} />
        </section>
      </FadeIn>
    </div>
  )
}
