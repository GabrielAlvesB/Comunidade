"use client"

import { MessagesSquare, Swords, Trophy, Zap } from "lucide-react"
import Link from "next/link"
import { useShallow } from "zustand/react/shallow"

import { StaggerItem, Stagger } from "@/components/shared/motion"
import { StatCard } from "@/components/shared/stat-card"
import { Progress } from "@/components/ui/progress"
import { useRequiredUser } from "@/hooks/use-current-user"
import { getLevelInfo } from "@/lib/gamification"
import { computeRanking } from "@/lib/services/ranking"
import { useDb } from "@/lib/store/db-store"
import { formatNumber } from "@/lib/utils"

export function SummaryCards() {
  const user = useRequiredUser()
  const level = getLevelInfo(user.xp)
  const { topics, challenges, users } = useDb(useShallow((s) => ({ topics: s.topics, challenges: s.challenges, users: s.users })))

  const joined = topics.filter((t) => t.memberIds.includes(user.id) && t.status !== "archived").length
  const completed = challenges.filter((c) => c.submissions[user.id]).length
  const position = computeRanking(users, "monthly").find((e) => e.user.id === user.id)?.position

  const cards = [
    {
      href: "/perfil",
      node: (
        <StatCard icon={Zap} label="Nível e XP" tone="lime" value={<>Nível {level.level}</>} hint={`${formatNumber(user.xp)} XP · ${level.title}`}>
          <Progress value={level.progress} aria-label="Progresso para o próximo nível" className="h-1.5" indicatorClassName="bg-gradient-to-r from-primary to-lime" />
        </StatCard>
      ),
    },
    {
      href: "/assuntos",
      node: <StatCard icon={MessagesSquare} label="Assuntos" value={joined} hint={joined === 1 ? "assunto que você participa" : "assuntos que você participa"} />,
    },
    {
      href: "/desafios",
      node: <StatCard icon={Swords} label="Desafios concluídos" tone="sky" value={completed} hint="Continue praticando!" />,
    },
    {
      href: "/ranking",
      node: (
        <StatCard
          icon={Trophy}
          label="Ranking do mês"
          tone="amber"
          value={position ? `#${position}` : "—"}
          hint={`${formatNumber(user.monthlyXp)} XP este mês`}
        />
      ),
    },
  ]

  return (
    <Stagger className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {cards.map((card) => (
        <StaggerItem key={card.href}>
          <Link href={card.href} className="block h-full rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&>[data-slot=card]]:h-full">
            {card.node}
          </Link>
        </StaggerItem>
      ))}
    </Stagger>
  )
}
