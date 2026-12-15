"use client"

import { Crown, Medal, Trophy } from "lucide-react"
import { motion } from "motion/react"
import Link from "next/link"
import { useState } from "react"

import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useRequiredUser } from "@/hooks/use-current-user"
import { useQuery } from "@/hooks/use-query"
import { getLevelInfo } from "@/lib/gamification"
import { rankingService } from "@/lib/services"
import type { RankingEntry, RankingPeriod } from "@/lib/services/ranking"
import { cn, formatNumber } from "@/lib/utils"

const PERIOD_LABEL: Record<RankingPeriod, string> = { weekly: "Semanal", monthly: "Mensal", all: "Geral" }

export function RankingView() {
  const user = useRequiredUser()
  const [period, setPeriod] = useState<RankingPeriod>("weekly")
  const { data, isLoading } = useQuery(`ranking:${period}`, () => rankingService.getLeaderboard(period))

  const podium = data?.slice(0, 3) ?? []
  const rest = data?.slice(3) ?? []
  const me = data?.find((e) => e.user.id === user.id)

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="leaderboard"
        title="Ranking"
        description="Ganhe XP participando: posts, respostas úteis, desafios e streak de estudos."
        actions={
          <Tabs value={period} onValueChange={(value) => setPeriod(value as RankingPeriod)}>
            <TabsList>
              {(Object.keys(PERIOD_LABEL) as RankingPeriod[]).map((value) => (
                <TabsTrigger key={value} value={value}>
                  {PERIOD_LABEL[value]}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        }
      />

      {isLoading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-3 items-end gap-3">
            <Skeleton className="h-48 rounded-xl" />
            <Skeleton className="h-60 rounded-xl" />
            <Skeleton className="h-44 rounded-xl" />
          </div>
          <Skeleton className="h-96 rounded-xl" />
        </div>
      ) : !data?.length ? (
        <EmptyState icon={Trophy} title="Ranking vazio" description="Ninguém pontuou neste período ainda." />
      ) : (
        <>
          <Podium entries={podium} currentUserId={user.id} key={period} />
          {/* overflow-visible so the "Sua posição" row can stick to the viewport bottom */}
          <Card className="gap-0 overflow-visible py-0">
            <ol aria-label={`Ranking ${PERIOD_LABEL[period].toLowerCase()}`} className="divide-y">
              {rest.map((entry, index) => (
                <motion.li
                  key={entry.user.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: Math.min(index * 0.02, 0.4) }}
                >
                  <RankingRow entry={entry} highlight={entry.user.id === user.id} />
                </motion.li>
              ))}
            </ol>
            {me && (
              <div className="sticky bottom-[4.25rem] rounded-b-xl border-t-2 border-primary/40 bg-card/95 backdrop-blur md:bottom-0">
                <p className="px-4 pt-2 font-mono text-[11px] text-primary uppercase">Sua posição</p>
                <RankingRow entry={me} highlight />
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  )
}

function RankingRow({ entry, highlight }: { entry: RankingEntry; highlight?: boolean }) {
  const level = getLevelInfo(entry.user.xp)
  return (
    <Link
      href={`/u/${entry.user.username}`}
      className={cn(
        "flex items-center gap-3 px-4 py-3 transition-colors outline-none hover:bg-muted/50 focus-visible:bg-muted",
        highlight && "bg-primary/10 hover:bg-primary/15",
      )}
    >
      <span className="w-8 text-center font-mono text-sm font-semibold text-muted-foreground tabular-nums">#{entry.position}</span>
      <UserAvatar user={entry.user} className="size-9" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">
          {entry.user.name} {highlight && <span className="text-primary">(você)</span>}
        </p>
        <p className="truncate font-mono text-xs text-muted-foreground">@{entry.user.username}</p>
      </div>
      <Badge variant="outline" className="hidden font-mono sm:inline-flex">
        Nv. {level.level}
      </Badge>
      <span className="w-24 text-right font-mono text-sm font-semibold tabular-nums">
        {formatNumber(entry.score)} <span className="text-xs font-normal text-muted-foreground">XP</span>
      </span>
    </Link>
  )
}

const PODIUM_STYLE = [
  { order: "order-2", height: "h-36 sm:h-44", ring: "ring-amber-400", bg: "from-amber-400/30", icon: Crown, iconClass: "text-amber-400", label: "1º" },
  { order: "order-1", height: "h-28 sm:h-32", ring: "ring-slate-300", bg: "from-slate-300/25", icon: Medal, iconClass: "text-slate-300", label: "2º" },
  { order: "order-3", height: "h-24 sm:h-28", ring: "ring-orange-500", bg: "from-orange-500/25", icon: Medal, iconClass: "text-orange-500", label: "3º" },
]

function Podium({ entries, currentUserId }: { entries: RankingEntry[]; currentUserId: string }) {
  return (
    <section aria-label="Pódio" className="grid grid-cols-3 items-end gap-2 sm:gap-4">
      {entries.map((entry, index) => {
        const style = PODIUM_STYLE[index]
        return (
          <motion.div
            key={entry.user.id}
            className={cn("flex flex-col items-center gap-2", style.order)}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + (2 - index) * 0.12, type: "spring", stiffness: 200, damping: 20 }}
          >
            <Link href={`/u/${entry.user.username}`} className="group flex flex-col items-center gap-1.5 rounded-xl text-center outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
              <style.icon className={cn("size-6", style.iconClass)} aria-hidden />
              <UserAvatar user={entry.user} className={cn("ring-4 ring-offset-2 ring-offset-background", style.ring, index === 0 ? "size-16 sm:size-20" : "size-12 sm:size-16")} />
              <span className="line-clamp-1 max-w-full px-1 text-xs font-semibold group-hover:text-primary sm:text-sm">
                {entry.user.name.split(" ")[0]}
                {entry.user.id === currentUserId && " (você)"}
              </span>
              <span className="font-mono text-xs text-muted-foreground">{formatNumber(entry.score)} XP</span>
            </Link>
            <div className={cn("flex w-full items-start justify-center rounded-t-xl border border-b-0 bg-gradient-to-b to-transparent pt-3", style.height, style.bg)}>
              <span className="font-mono text-2xl font-bold sm:text-3xl">{style.label}</span>
            </div>
          </motion.div>
        )
      })}
    </section>
  )
}
