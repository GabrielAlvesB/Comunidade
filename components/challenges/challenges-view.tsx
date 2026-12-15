"use client"

import { CircleCheck, Hourglass, LockKeyhole, Swords, Zap } from "lucide-react"
import { useMemo, useState } from "react"

import { EmptyState } from "@/components/shared/empty-state"
import { Stagger, StaggerItem } from "@/components/shared/motion"
import { PageHeader } from "@/components/shared/page-header"
import { StatCard } from "@/components/shared/stat-card"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { useRequiredUser } from "@/hooks/use-current-user"
import { useNow } from "@/hooks/use-now"
import { useQuery } from "@/hooks/use-query"
import { CHALLENGE_MIN_PLAN, hasPlan } from "@/lib/access"
import { useUi } from "@/lib/store/ui-store"
import { challengeService } from "@/lib/services"
import { getChallengeStatus, type ChallengeStatus } from "@/lib/services/challenges"
import { formatNumber } from "@/lib/utils"
import { ChallengeCard } from "./challenge-card"

type TabValue = ChallengeStatus | "todos"

const TABS: Array<{ value: TabValue; label: string }> = [
  { value: "disponivel", label: "Disponíveis" },
  { value: "em-andamento", label: "Em andamento" },
  { value: "concluido", label: "Concluídos" },
  { value: "todos", label: "Todos" },
]

export function ChallengesView() {
  const user = useRequiredUser()
  const now = useNow()
  const openCheckout = useUi((s) => s.openCheckout)
  const { data, isLoading } = useQuery("challenges", challengeService.listChallenges)
  const [tab, setTab] = useState<TabValue>("disponivel")

  const withStatus = useMemo(() => (data ?? []).map((challenge) => ({ challenge, status: getChallengeStatus(challenge, user.id) })), [data, user.id])
  const filtered = withStatus.filter(({ status }) => tab === "todos" || status === tab)
  const count = (status: ChallengeStatus) => withStatus.filter((c) => c.status === status).length
  const xpEarned = withStatus.filter((c) => c.status === "concluido").reduce((total, c) => total + c.challenge.xp, 0)

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="pratique" title="Desafios" description="Desafios de código semanais para colocar a mão na massa, ganhar XP e montar seu portfólio." />

      {!hasPlan(user, CHALLENGE_MIN_PLAN, now) && (
        <div className="flex flex-col gap-4 rounded-2xl border border-primary/30 bg-linear-to-r from-primary/10 via-transparent to-transparent p-5 sm:flex-row sm:items-center">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-violet-600 to-fuchsia-500 text-white">
            <LockKeyhole className="size-5" />
          </span>
          <div className="flex-1 space-y-0.5">
            <p className="font-semibold">Desafios são exclusivos para assinantes Pro ou superior</p>
            <p className="text-sm text-muted-foreground">Assine para participar, ganhar XP, desbloquear as conquistas sazonais e receber feedback das entregas.</p>
          </div>
          <Button onClick={() => openCheckout({ type: "plan", tier: CHALLENGE_MIN_PLAN, cycle: "monthly" })}>Assinar Pro</Button>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard icon={Hourglass} label="Em andamento" tone="sky" value={isLoading ? "–" : count("em-andamento")} />
        <StatCard icon={CircleCheck} label="Concluídos" tone="lime" value={isLoading ? "–" : count("concluido")} />
        <StatCard icon={Zap} label="XP ganho em desafios" tone="amber" value={isLoading ? "–" : `${formatNumber(xpEarned)} XP`} />
      </div>

      <Tabs value={tab} onValueChange={(value) => setTab(value as TabValue)}>
        <TabsList className="w-full overflow-x-auto sm:w-fit">
          {TABS.map((item) => (
            <TabsTrigger key={item.value} value={item.value}>
              {item.label}
              {item.value !== "todos" && !isLoading && <span className="ml-1 font-mono text-xs text-muted-foreground">{count(item.value as ChallengeStatus)}</span>}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-72 rounded-xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Swords}
          title={tab === "concluido" ? "Nenhum desafio concluído ainda" : tab === "em-andamento" ? "Nenhum desafio em andamento" : "Nenhum desafio disponível"}
          description={tab === "concluido" ? "Envie sua primeira solução e ganhe XP!" : "Novos desafios chegam toda semana."}
        />
      ) : (
        <Stagger key={tab} className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map(({ challenge }) => (
            <StaggerItem key={challenge.id}>
              <ChallengeCard challenge={challenge} />
            </StaggerItem>
          ))}
        </Stagger>
      )}
    </div>
  )
}
