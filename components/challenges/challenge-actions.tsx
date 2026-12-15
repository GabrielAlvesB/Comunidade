"use client"

import { ExternalLink, LockKeyhole, Play, Send } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { useAccess } from "@/hooks/use-access"
import { useAction } from "@/hooks/use-action"
import { PLAN_NAME } from "@/lib/access"
import type { Challenge, PaidTier } from "@/lib/mock/types"
import { challengeService } from "@/lib/services"
import type { ChallengeStatus } from "@/lib/services/challenges"
import { useUi } from "@/lib/store/ui-store"
import { SubmitSolutionDialog } from "./submit-solution-dialog"

export function ChallengeActions({
  challenge,
  status,
  userId,
  size = "sm",
}: {
  challenge: Challenge
  status: ChallengeStatus
  userId: string
  size?: "sm" | "default" | "lg"
}) {
  const { run, pending } = useAction()
  const access = useAccess("challenge", challenge)
  const openCheckout = useUi((s) => s.openCheckout)

  if (status === "concluido") {
    return (
      <Button size={size} variant="outline" asChild>
        <a href={challenge.submissions[userId]?.url} target="_blank" rel="noreferrer">
          <ExternalLink /> Ver minha solução
        </a>
      </Button>
    )
  }
  if (status === "encerrado") {
    return (
      <Button size={size} variant="secondary" disabled>
        Prazo encerrado
      </Button>
    )
  }
  // Challenges are for subscribers (Pro or higher). The checkout turns a plan
  // request into the upgrade-promotion flow for people who already subscribe.
  if (!access.allowed) {
    return (
      <Button
        size={size}
        variant="outline"
        onClick={() => openCheckout({ type: "plan", tier: access.required as PaidTier, cycle: "monthly" })}
        aria-label={`Desbloquear o desafio ${challenge.title} com o plano ${PLAN_NAME[access.required]}`}
      >
        <LockKeyhole /> Exclusivo {PLAN_NAME[access.required]}+
      </Button>
    )
  }
  if (status === "em-andamento") {
    return (
      <SubmitSolutionDialog
        challenge={challenge}
        trigger={
          <Button size={size}>
            <Send /> Enviar solução
          </Button>
        }
      />
    )
  }
  return (
    <Button size={size} disabled={pending} onClick={() => run(() => challengeService.joinChallenge(challenge.id), { success: "Bora! Desafio iniciado 💪" })}>
      {pending ? <Spinner /> : <Play />} Participar
    </Button>
  )
}
