"use client"

import { formatDistanceToNowStrict } from "date-fns"
import { ptBR } from "date-fns/locale"
import { CalendarClock, Sparkles, Users } from "lucide-react"

import { PlanBadge } from "@/components/billing/plan-badge"
import { BadgeMedal } from "@/components/shared/badge-medal"
import { Badge } from "@/components/ui/badge"
import { resolveAccess } from "@/lib/access"
import { useDb } from "@/lib/store/db-store"
import { ChallengeDetailsDialog } from "./challenge-details-dialog"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { useRequiredUser } from "@/hooks/use-current-user"
import type { Challenge } from "@/lib/mock/types"
import { getChallengeStatus, participantCount } from "@/lib/services/challenges"
import { formatNumber } from "@/lib/utils"
import { ChallengeActions } from "./challenge-actions"
import { ChallengeStatusBadge, DifficultyBadge } from "./challenge-meta"

export function deadlineLabel(deadline: string) {
  const date = new Date(deadline)
  const distance = formatDistanceToNowStrict(date, { locale: ptBR })
  return date.getTime() > Date.now() ? `Termina em ${distance}` : `Encerrou há ${distance}`
}

export function ChallengeCard({ challenge }: { challenge: Challenge }) {
  const user = useRequiredUser()
  const status = getChallengeStatus(challenge, user.id)
  const badge = useDb((s) => (challenge.badgeId ? s.badges.find((b) => b.id === challenge.badgeId) : undefined))

  return (
    <Card className="h-full gap-4 transition-all hover:ring-primary/40">
      <CardHeader className="gap-3 px-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <DifficultyBadge difficulty={challenge.difficulty} />
            <PlanBadge tier={resolveAccess("challenge", challenge).minPlan} />
            {challenge.season && <Badge className="border-0 bg-pink-500/15 text-pink-600 dark:text-pink-400">🎉 {challenge.season}</Badge>}
            {challenge.weekly && (
              <Badge className="border-0 bg-primary/15 text-primary">
                <Sparkles /> Desafio da semana
              </Badge>
            )}
          </div>
          <ChallengeStatusBadge status={status} />
        </div>
        <div className="space-y-1.5">
          <h3 className="text-base leading-snug font-semibold">{challenge.title}</h3>
          <p className="line-clamp-3 text-sm text-muted-foreground">{challenge.description}</p>
        </div>
        {badge && (
          <p className="flex items-center gap-2 rounded-lg bg-pink-500/5 p-2 text-xs">
            <BadgeMedal badge={badge} size="sm" locked={!user.badges.includes(badge.id)} />
            <span>
              Vale a conquista <span className="font-semibold">{badge.name}</span>
            </span>
          </p>
        )}
        <ChallengeDetailsDialog
          challenge={challenge}
          trigger={
            <button type="button" className="w-fit text-xs font-medium text-primary underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none">
              Ver regras, entrega e exemplos →
            </button>
          }
        />
      </CardHeader>
      <CardContent className="flex flex-wrap gap-1.5 px-5">
        {challenge.tags.map((tag) => (
          <Badge key={tag} variant="outline" className="font-mono text-[11px]">
            {tag}
          </Badge>
        ))}
      </CardContent>
      <CardFooter className="mt-auto flex flex-wrap items-center justify-between gap-3 px-5">
        <div className="flex flex-col gap-1 text-xs text-muted-foreground">
          <span className="font-mono text-sm font-semibold text-lime">+{challenge.xp} XP</span>
          <span className="flex items-center gap-1">
            <CalendarClock className="size-3" aria-hidden /> {deadlineLabel(challenge.deadline)}
          </span>
          <span className="flex items-center gap-1">
            <Users className="size-3" aria-hidden /> {formatNumber(participantCount(challenge))} participantes
          </span>
        </div>
        <ChallengeActions challenge={challenge} status={status} userId={user.id} />
      </CardFooter>
    </Card>
  )
}
