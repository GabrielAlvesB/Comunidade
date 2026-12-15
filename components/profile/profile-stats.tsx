"use client"

import { Award, CalendarDays, HeartHandshake, MessageSquareText, Swords, Zap } from "lucide-react"

import { BadgeGrid } from "@/components/badges/badge-grid"
import { ActivityHeatmap } from "@/components/shared/activity-heatmap"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { getLevelInfo } from "@/lib/gamification"
import type { User } from "@/lib/mock/types"
import { useDb } from "@/lib/store/db-store"
import { formatNumber } from "@/lib/utils"

export function ProfileStats({ user }: { user: User }) {
  const badges = useDb((s) => s.badges)
  const completed = useDb((s) => s.challenges.filter((c) => c.submissions[user.id]).length)
  const level = getLevelInfo(user.xp)

  const stats = [
    { icon: Zap, label: "XP total", value: formatNumber(user.xp), className: "text-lime" },
    { icon: Award, label: "Conquistas", value: `${user.badges.length}/${badges.length}`, className: "text-amber-500" },
    { icon: MessageSquareText, label: "Posts", value: formatNumber(user.postsCount), className: "text-primary" },
    { icon: Swords, label: "Desafios", value: formatNumber(completed), className: "text-sky-500" },
    { icon: HeartHandshake, label: "Ajudou", value: formatNumber(user.helpedCount), className: "text-pink-500" },
    { icon: CalendarDays, label: "Streak", value: `${user.streak} dias`, className: "text-orange-400" },
  ]

  return (
    <div className="space-y-4">
      <Card className="gap-4 px-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-sm text-muted-foreground">Nível {level.level}</p>
            <p className="text-lg font-semibold">{level.title}</p>
          </div>
          <p className="font-mono text-sm text-muted-foreground">
            {formatNumber(user.xp)} / {formatNumber(level.nextLevelXp)} XP
          </p>
        </div>
        <Progress value={level.progress} aria-label="Progresso de nível" className="h-2" indicatorClassName="bg-gradient-to-r from-primary to-lime" />
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {stats.map(({ icon: Icon, label, value, className }) => (
            <div key={label} className="rounded-xl border bg-muted/30 p-3">
              <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Icon className={`size-3.5 ${className}`} aria-hidden /> {label}
              </dt>
              <dd className="mt-1 text-lg font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <div className="grid gap-4 xl:grid-cols-[1fr_auto]">
        <Card className="min-w-0 gap-3 px-5">
          <CardHeader className="px-0">
            <CardTitle className="text-sm">Atividade</CardTitle>
          </CardHeader>
          <CardContent className="px-0">
            <ActivityHeatmap seed={user.id} streak={user.streak} />
          </CardContent>
        </Card>
        <Card className="gap-3 px-5 xl:w-80">
          <CardHeader className="px-0">
            <CardTitle className="text-sm">Conquistas</CardTitle>
          </CardHeader>
          <CardContent className="px-0">
            <BadgeGrid badges={badges} unlockedIds={user.badges} compact />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
