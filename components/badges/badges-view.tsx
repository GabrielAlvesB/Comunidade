"use client"

import { Award, PartyPopper } from "lucide-react"
import Link from "next/link"
import { useShallow } from "zustand/react/shallow"

import { PageHeader } from "@/components/shared/page-header"
import { Progress } from "@/components/ui/progress"
import { useRequiredUser } from "@/hooks/use-current-user"
import { useDb } from "@/lib/store/db-store"
import { BadgeGrid } from "./badge-grid"

export function BadgesView() {
  const user = useRequiredUser()
  const badges = useDb((s) => s.badges)
  const seasonal = useDb(useShallow((s) => s.badges.filter((b) => b.challengeId || b.season)))
  const regular = badges.filter((b) => !seasonal.includes(b))
  const unlocked = user.badges.filter((id) => badges.some((b) => b.id === id)).length
  const percent = badges.length ? Math.round((unlocked / badges.length) * 100) : 0

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="gamificação"
        title="Conquistas"
        description="Desbloqueie conquistas participando da comunidade. As bloqueadas mostram como conquistá-las."
      />
      <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 sm:flex-row sm:items-center sm:gap-6">
        <div className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
            <Award className="size-5" aria-hidden />
          </span>
          <div>
            <p className="text-lg font-semibold tabular-nums">
              {unlocked} de {badges.length}
            </p>
            <p className="text-xs text-muted-foreground">conquistas desbloqueadas</p>
          </div>
        </div>
        <div className="flex flex-1 items-center gap-3">
          <Progress value={percent} aria-label="Conquistas desbloqueadas" className="h-2" indicatorClassName="bg-gradient-to-r from-amber-400 to-lime" />
          <span className="font-mono text-sm text-muted-foreground">{percent}%</span>
        </div>
      </div>

      {seasonal.length > 0 && (
        <section aria-labelledby="seasonal-title" className="space-y-3 rounded-2xl border border-pink-500/30 bg-linear-to-br from-pink-500/10 via-transparent to-transparent p-4 sm:p-5">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 id="seasonal-title" className="flex items-center gap-2 text-base font-semibold">
                <PartyPopper className="size-4 text-pink-500" aria-hidden /> Conquistas sazonais
              </h2>
              <p className="text-sm text-muted-foreground">Edição limitada: só ganha quem concluir o desafio da temporada dentro do prazo.</p>
            </div>
            <Link href="/desafios" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
              Ver desafios →
            </Link>
          </div>
          <BadgeGrid badges={seasonal} unlockedIds={user.badges} />
        </section>
      )}

      <BadgeGrid badges={regular} unlockedIds={user.badges} />
    </div>
  )
}
