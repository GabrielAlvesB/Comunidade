"use client"

import { Ban, ClipboardList, Images, PackageCheck, Scale } from "lucide-react"
import { useState } from "react"

import { BadgeMedal } from "@/components/shared/badge-medal"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { useRequiredUser } from "@/hooks/use-current-user"
import type { Challenge } from "@/lib/mock/types"
import { getChallengeStatus } from "@/lib/services/challenges"
import { useDb } from "@/lib/store/db-store"
import { ChallengeActions } from "./challenge-actions"
import { deadlineLabel } from "./challenge-card"
import { DifficultyBadge } from "./challenge-meta"

/** Full brief of a challenge: what to do, how to deliver, rules, restrictions and examples. */
export function ChallengeDetailsDialog({ challenge, trigger }: { challenge: Challenge; trigger: React.ReactNode }) {
  const user = useRequiredUser()
  const badge = useDb((s) => (challenge.badgeId ? s.badges.find((b) => b.id === challenge.badgeId) : undefined))
  const [zoom, setZoom] = useState<string | null>(null)
  const status = getChallengeStatus(challenge, user.id)

  return (
    <Dialog>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[94svh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-1.5">
            <DifficultyBadge difficulty={challenge.difficulty} />
            {challenge.season && <Badge className="border-0 bg-pink-500/15 text-pink-600 dark:text-pink-400">🎉 {challenge.season}</Badge>}
            <span className="font-mono text-sm font-semibold text-lime">+{challenge.xp} XP</span>
          </div>
          <DialogTitle className="text-xl">{challenge.title}</DialogTitle>
          <DialogDescription>{deadlineLabel(challenge.deadline)}</DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          <Section icon={ClipboardList} title="O que fazer" text={challenge.description} />
          <Section icon={PackageCheck} title="Forma de entrega" text={challenge.deliverable} />
          <Section icon={Scale} title="Funcionamento" text={challenge.rules} />
          {challenge.restrictions && <Section icon={Ban} title="Restrições" text={challenge.restrictions} />}

          {challenge.exampleImages.length > 0 && (
            <section className="space-y-2">
              <h3 className="flex items-center gap-2 text-sm font-semibold">
                <Images className="size-4 text-primary" aria-hidden /> Exemplos de entrega
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {challenge.exampleImages.map((src, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setZoom(src)}
                    className="overflow-hidden rounded-lg border outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label={`Ampliar exemplo ${i + 1}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- data URLs from uploads */}
                    <img src={src} alt={`Exemplo de entrega ${i + 1}`} className="aspect-video w-full object-cover" />
                  </button>
                ))}
              </div>
            </section>
          )}

          {badge && (
            <section className="flex items-center gap-4 rounded-xl border border-dashed border-pink-500/40 bg-pink-500/5 p-4">
              <BadgeMedal badge={badge} locked={!user.badges.includes(badge.id)} />
              <div className="min-w-0">
                <p className="text-xs font-medium tracking-wide text-pink-600 uppercase dark:text-pink-400">Conquista {badge.season ? "sazonal" : "do desafio"}</p>
                <p className="font-semibold">{badge.name}</p>
                <p className="text-sm text-muted-foreground">{badge.description}</p>
              </div>
            </section>
          )}

          <div className="flex justify-end">
            <ChallengeActions challenge={challenge} status={status} userId={user.id} size="default" />
          </div>
        </div>

        {zoom && (
          <Dialog open onOpenChange={(open) => !open && setZoom(null)}>
            <DialogContent className="sm:max-w-4xl">
              <DialogTitle className="sr-only">Exemplo de entrega ampliado</DialogTitle>
              {/* eslint-disable-next-line @next/next/no-img-element -- data URLs from uploads */}
              <img src={zoom} alt="Exemplo de entrega ampliado" className="w-full rounded-lg" />
            </DialogContent>
          </Dialog>
        )}
      </DialogContent>
    </Dialog>
  )
}

function Section({ icon: Icon, title, text }: { icon: typeof Ban; title: string; text: string }) {
  return (
    <section className="space-y-1">
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <Icon className="size-4 text-primary" aria-hidden /> {title}
      </h3>
      <p className="text-sm whitespace-pre-line text-muted-foreground">{text}</p>
    </section>
  )
}
