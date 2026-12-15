"use client"

import Link from "next/link"

import { Progress } from "@/components/ui/progress"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useRequiredUser } from "@/hooks/use-current-user"
import { getLevelInfo } from "@/lib/gamification"
import { cn, formatNumber } from "@/lib/utils"

export function XpProgress({ className }: { className?: string }) {
  const user = useRequiredUser()
  const info = getLevelInfo(user.xp)

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Link
          href="/perfil"
          aria-label={`Nível ${info.level}, ${formatNumber(user.xp)} de ${formatNumber(info.nextLevelXp)} XP`}
          className={cn("flex items-center gap-2.5 rounded-lg px-2 py-1 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50", className)}
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-lime font-mono text-xs font-bold text-lime-foreground">
            {info.level}
          </span>
          <span className="hidden w-36 flex-col gap-1 lg:flex">
            <span className="flex items-center justify-between font-mono text-[11px] text-muted-foreground">
              <span>Nível {info.level}</span>
              <span className="tabular-nums">
                {formatNumber(user.xp)}/{formatNumber(info.nextLevelXp)}
              </span>
            </span>
            <Progress value={info.progress} aria-label="Progresso de XP" className="h-1.5" indicatorClassName="bg-gradient-to-r from-primary to-lime" />
          </span>
        </Link>
      </TooltipTrigger>
      <TooltipContent>
        {info.title} · faltam {formatNumber(info.xpToNext)} XP para o nível {info.level + 1}
      </TooltipContent>
    </Tooltip>
  )
}
