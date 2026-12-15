"use client"

import { Lightbulb } from "lucide-react"

import { BadgeMedal } from "@/components/shared/badge-medal"
import { Stagger, StaggerItem } from "@/components/shared/motion"
import { Card } from "@/components/ui/card"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import type { Badge } from "@/lib/mock/types"
import { cn } from "@/lib/utils"

/** Grid of badges. Locked ones are greyed out and show how to unlock them. */
export function BadgeGrid({ badges, unlockedIds, compact = false }: { badges: Badge[]; unlockedIds: string[]; compact?: boolean }) {
  const sorted = [...badges].sort((a, b) => Number(unlockedIds.includes(b.id)) - Number(unlockedIds.includes(a.id)))

  if (compact) {
    return (
      <div className="flex flex-wrap gap-2">
        {sorted.map((badge) => {
          const locked = !unlockedIds.includes(badge.id)
          return (
            <Tooltip key={badge.id}>
              <TooltipTrigger asChild>
                <button type="button" className="rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50" aria-label={`${badge.name}${locked ? " (bloqueada)" : ""}`}>
                  <BadgeMedal badge={badge} locked={locked} size="sm" />
                </button>
              </TooltipTrigger>
              <TooltipContent className="max-w-56">
                <div className="space-y-0.5">
                  <p className="font-semibold">{badge.name}</p>
                  <p className="opacity-80">{locked ? `Como desbloquear: ${badge.hint}` : badge.description}</p>
                </div>
              </TooltipContent>
            </Tooltip>
          )
        })}
      </div>
    )
  }

  return (
    <Stagger className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {sorted.map((badge) => {
        const locked = !unlockedIds.includes(badge.id)
        return (
          <StaggerItem key={badge.id}>
            <Card className={cn("h-full flex-row items-start gap-4 px-4", locked && "bg-card/50")}>
              <BadgeMedal badge={badge} locked={locked} size="lg" />
              <div className="min-w-0 space-y-1">
                <p className={cn("font-semibold", locked && "text-muted-foreground")}>{badge.name}</p>
                {locked ? (
                  <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
                    <Lightbulb className="mt-0.5 size-3.5 shrink-0 text-amber-500" aria-hidden />
                    <span>
                      <span className="sr-only">Bloqueada. Como desbloquear: </span>
                      {badge.hint}
                    </span>
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground">{badge.description}</p>
                )}
              </div>
            </Card>
          </StaggerItem>
        )
      })}
    </Stagger>
  )
}
