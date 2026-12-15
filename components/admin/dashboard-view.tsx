"use client"

import {
  ArrowRight,
  Bell,
  CalendarPlus,
  CircleCheck,
  Clock,
  Crown,
  Info,
  Megaphone,
  MessageSquareText,
  MessagesSquare,
  Rocket,
  ShieldAlert,
  Sparkles,
  TicketPercent,
  TrendingDown,
  TrendingUp,
  Users,
  type LucideIcon,
} from "lucide-react"
import Link from "next/link"
import { useState } from "react"
import { Area, AreaChart, Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"

import { Stagger, StaggerItem } from "@/components/shared/motion"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { Skeleton } from "@/components/ui/skeleton"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useRequiredUser } from "@/hooks/use-current-user"
import { useNow } from "@/hooks/use-now"
import { useQuery } from "@/hooks/use-query"
import { formatDate, timeAgo, timeUntil } from "@/lib/dates"
import { analyticsService } from "@/lib/services"
import type { AttentionItem, AttentionTone, DashboardStats, Kpi } from "@/lib/services/analytics"
import { cn, formatCurrency, formatNumber } from "@/lib/utils"

const newStudentsConfig = { alunos: { label: "Novos alunos", color: "var(--chart-1)" } } satisfies ChartConfig
const engagementConfig = { posts: { label: "Posts", color: "var(--chart-1)" } } satisfies ChartConfig

/** Validated plan palette (see --plan-* in globals.css). */
const PLAN_COLOR = { pro: "var(--plan-pro)", vip: "var(--plan-vip)", elite: "var(--plan-elite)" } as const
/** Levels are ordered (iniciante → avançado): one hue, light → dark. */
const LEVEL_COLOR = { iniciante: "bg-violet-300 dark:bg-violet-300", intermediario: "bg-violet-500 dark:bg-violet-500", avancado: "bg-violet-800 dark:bg-violet-700" } as const

const QUICK_ACTIONS: Array<{ href: string; label: string; icon: LucideIcon }> = [
  { href: "/admin/comunicados", label: "Enviar comunicado", icon: Megaphone },
  { href: "/admin/area-vip", label: "Destaque VIP", icon: Crown },
  { href: "/admin/monetizacao", label: "Promoção de upgrade", icon: TicketPercent },
  { href: "/admin/desafios-eventos", label: "Desafio ou evento", icon: CalendarPlus },
]

function greeting(hour: number) {
  if (hour < 12) return "Bom dia"
  if (hour < 18) return "Boa tarde"
  return "Boa noite"
}

export function DashboardView() {
  const user = useRequiredUser()
  const now = useNow()
  const { data, isLoading } = useQuery("admin:dashboard", analyticsService.getDashboardStats)

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground capitalize">{formatDate(new Date(now), "EEEE, dd 'de' MMMM")}</p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {greeting(new Date(now).getHours())}, {user.name.split(" ")[0]}.
          </h1>
          <p className="text-sm text-muted-foreground">
            {data
              ? data.attention.length
                ? `Há ${data.attention.length} ${data.attention.length === 1 ? "ponto" : "pontos"} pedindo sua atenção hoje.`
                : "Tudo em dia por aqui. Bom momento para preparar a próxima novidade."
              : "Carregando o resumo da comunidade…"}
          </p>
        </div>
        <nav aria-label="Atalhos" className="flex flex-wrap gap-2">
          {QUICK_ACTIONS.map((a) => (
            <Button key={a.href + a.label} variant="outline" size="sm" asChild>
              <Link href={a.href}>
                <a.icon /> {a.label}
              </Link>
            </Button>
          ))}
        </nav>
      </header>

      {isLoading || !data ? <DashboardSkeleton /> : <DashboardContent data={data} />}
    </div>
  )
}

function DashboardContent({ data }: { data: DashboardStats }) {
  return (
    <>
      <Stagger className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {data.kpis.map((kpi, index) => (
          <StaggerItem key={kpi.id} className={cn(index === data.kpis.length - 1 && "col-span-2 lg:col-span-1")}>
            <KpiCard kpi={kpi} />
          </StaggerItem>
        ))}
      </Stagger>

      <div className="grid gap-4 xl:grid-cols-3">
        <AttentionCard items={data.attention} />
        <NewStudentsCard data={data.newStudentsByMonth} className="xl:col-span-2" />
      </div>

      <section aria-labelledby="business-title" className="space-y-3">
        <h2 id="business-title" className="text-sm font-semibold text-muted-foreground">
          Planos, alunos e Área VIP
        </h2>
        <div className="grid gap-4 lg:grid-cols-3">
          <PlansCard plans={data.plans} />
          <LevelsCard levels={data.levels} />
          <VipCard vip={data.vip} />
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-5">
        <EngagementCard data={data.engagementByTopic} className="lg:col-span-3" />
        <RecentCard items={data.recent} className="lg:col-span-2" />
      </div>
    </>
  )
}

/* ----------------------------------- KPIs ---------------------------------- */

function KpiCard({ kpi }: { kpi: Kpi }) {
  const positive = kpi.change >= 0
  const value = (v: number) => (kpi.format === "currency" ? formatCurrency(v) : formatNumber(v))
  const points = kpi.trend.map((v, i) => ({ i, v }))
  const config = { v: { label: kpi.label, color: "var(--chart-1)" } } satisfies ChartConfig
  return (
    <Card className="h-full gap-1 overflow-hidden px-4 pb-0">
      <p className="text-xs text-muted-foreground sm:text-sm">{kpi.label}</p>
      <p className="text-xl font-semibold tracking-tight tabular-nums sm:text-2xl">{value(kpi.value)}</p>
      <p className={cn("flex items-center gap-1 text-xs font-medium", positive ? "text-success" : "text-destructive")}>
        {positive ? <TrendingUp className="size-3.5" aria-hidden /> : <TrendingDown className="size-3.5" aria-hidden />}
        {positive ? "+" : ""}
        {kpi.change.toLocaleString("pt-BR")}%<span className="font-normal text-muted-foreground"> vs. mês anterior</span>
      </p>
      <ChartContainer config={config} className="-mx-4 mt-2 aspect-auto h-12" aria-label={`Tendência de 12 meses: ${kpi.label}`}>
        <AreaChart data={points} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id={`spark-${kpi.id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--color-v)" stopOpacity={0.3} />
              <stop offset="100%" stopColor="var(--color-v)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel hideIndicator formatter={(v) => value(Number(v))} />} />
          <Area dataKey="v" type="monotone" stroke="var(--color-v)" strokeWidth={2} fill={`url(#spark-${kpi.id})`} dot={false} activeDot={{ r: 3 }} />
        </AreaChart>
      </ChartContainer>
    </Card>
  )
}

/* -------------------------------- Attention -------------------------------- */

const TONE: Record<AttentionTone, { icon: LucideIcon; label: string; className: string }> = {
  critical: { icon: ShieldAlert, label: "Urgente", className: "bg-destructive/10 text-destructive" },
  warning: { icon: Clock, label: "Em breve", className: "bg-amber-500/10 text-amber-700 dark:text-amber-400" },
  info: { icon: Info, label: "Agenda", className: "bg-sky-500/10 text-sky-700 dark:text-sky-400" },
}

function AttentionCard({ items }: { items: AttentionItem[] }) {
  return (
    <Card className="gap-4">
      <CardHeader>
        <CardTitle>Precisa da sua atenção</CardTitle>
        <CardDescription>O que dá para resolver agora, do mais urgente ao informativo.</CardDescription>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed p-6 text-center">
            <CircleCheck className="size-6 text-success" aria-hidden />
            <p className="text-sm font-medium">Tudo em dia</p>
            <p className="text-xs text-muted-foreground">Nenhuma denúncia, prazo ou promoção pedindo ação.</p>
          </div>
        ) : (
          <ul className="space-y-2">
            {items.map((item) => {
              const tone = TONE[item.tone]
              return (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    className="group flex items-start gap-3 rounded-xl border p-3 transition-colors outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", tone.className)}>
                      <tone.icon className="size-4" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline gap-1.5">
                        <span className="text-lg leading-none font-semibold tabular-nums">{item.count}</span>
                        <span className="text-sm font-medium">{item.title}</span>
                      </span>
                      <span className="mt-1 line-clamp-2 block text-xs text-muted-foreground">
                        <span className="sr-only">{tone.label}: </span>
                        {item.detail}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1 self-center text-xs font-medium text-primary">
                      {item.action} <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

/* ---------------------------------- Growth --------------------------------- */

function NewStudentsCard({ data, className }: { data: DashboardStats["newStudentsByMonth"]; className?: string }) {
  const [range, setRange] = useState<"6" | "12">("12")
  const points = range === "6" ? data.slice(-6) : data
  const total = points.reduce((s, p) => s + p.alunos, 0)
  return (
    <Card className={cn("gap-4", className)}>
      <CardHeader>
        <CardTitle>Novos alunos por mês</CardTitle>
        <CardDescription>
          <span className="font-medium text-foreground tabular-nums">{formatNumber(total)}</span> novos alunos nos últimos {range} meses
        </CardDescription>
        <CardAction>
          <ToggleGroup type="single" variant="outline" size="sm" value={range} onValueChange={(v) => v && setRange(v as "6" | "12")} aria-label="Período">
            <ToggleGroupItem value="6">6 meses</ToggleGroupItem>
            <ToggleGroupItem value="12">12 meses</ToggleGroupItem>
          </ToggleGroup>
        </CardAction>
      </CardHeader>
      <CardContent className="px-2 sm:px-4">
        <ChartContainer config={newStudentsConfig} className="aspect-auto h-64 w-full">
          <AreaChart data={points} margin={{ left: 4, right: 12, top: 8 }} accessibilityLayer>
            <defs>
              <linearGradient id="fill-alunos" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-alunos)" stopOpacity={0.3} />
                <stop offset="95%" stopColor="var(--color-alunos)" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} className="capitalize" />
            <YAxis tickLine={false} axisLine={false} width={40} />
            <ChartTooltip cursor={{ strokeDasharray: "4 4" }} content={<ChartTooltipContent indicator="line" />} />
            <Area dataKey="alunos" type="monotone" stroke="var(--color-alunos)" strokeWidth={2} fill="url(#fill-alunos)" activeDot={{ r: 4 }} />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}

/* ------------------------------ Segmented bars ----------------------------- */

interface Segment {
  key: string
  label: string
  value: number
  color?: string
  className?: string
  detail?: string
}

/** One 100% bar: 2px surface gaps between parts, rounded outer ends, hover tooltip per part. */
function SegmentedBar({ segments, label }: { segments: Segment[]; label: string }) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1
  return (
    <div className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full" role="img" aria-label={label}>
      {segments.map((s) => (
        <Tooltip key={s.key}>
          <TooltipTrigger asChild>
            <span className={cn("h-full first:rounded-l-full last:rounded-r-full", s.className)} style={{ width: `${(s.value / total) * 100}%`, background: s.color }} />
          </TooltipTrigger>
          <TooltipContent>
            {s.label}: {formatNumber(s.value)} ({Math.round((s.value / total) * 100)}%){s.detail ? ` · ${s.detail}` : ""}
          </TooltipContent>
        </Tooltip>
      ))}
    </div>
  )
}

function Legend({ segments }: { segments: Segment[] }) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1
  return (
    <ul className="divide-y">
      {segments.map((s) => (
        <li key={s.key} className="flex items-center gap-3 py-2 text-sm">
          <span className={cn("size-2.5 shrink-0 rounded-full", s.className)} style={{ background: s.color }} aria-hidden />
          <span className="flex-1">{s.label}</span>
          {s.detail && <span className="hidden text-xs text-muted-foreground sm:inline">{s.detail}</span>}
          <span className="w-14 text-right font-mono tabular-nums">{formatNumber(s.value)}</span>
          <span className="w-10 text-right text-xs text-muted-foreground tabular-nums">{Math.round((s.value / total) * 100)}%</span>
        </li>
      ))}
    </ul>
  )
}

function PlansCard({ plans }: { plans: DashboardStats["plans"] }) {
  const segments: Segment[] = plans.tiers.map((t) => ({ key: t.tier, label: t.name, value: t.count, color: PLAN_COLOR[t.tier], detail: `${formatCurrency(t.mrr)}/mês` }))
  const total = plans.tiers.reduce((s, t) => s + t.count, 0)
  return (
    <Card className="gap-4">
      <CardHeader>
        <CardTitle>Assinantes por plano</CardTitle>
        <CardDescription>
          <span className="font-medium text-foreground tabular-nums">{formatNumber(total)}</span> assinantes · {plans.conversion.toLocaleString("pt-BR")}% dos alunos
        </CardDescription>
        <CardAction>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/admin/monetizacao">
              Detalhes <ArrowRight />
            </Link>
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="space-y-3">
        <SegmentedBar segments={segments} label={`Assinantes: ${segments.map((s) => `${s.label} ${s.value}`).join(", ")}`} />
        <Legend segments={segments} />
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Users className="size-3.5" aria-hidden />
          {formatNumber(plans.freeStudents)} alunos no plano Gratuito podem assinar.
        </p>
      </CardContent>
    </Card>
  )
}

function LevelsCard({ levels }: { levels: DashboardStats["levels"] }) {
  const segments: Segment[] = levels.map((l) => ({ key: l.level, label: l.label, value: l.value, className: LEVEL_COLOR[l.level] }))
  const total = levels.reduce((s, l) => s + l.value, 0)
  const beginners = levels.find((l) => l.level === "iniciante")
  return (
    <Card className="gap-4">
      <CardHeader>
        <CardTitle>Nível dos alunos</CardTitle>
        <CardDescription>
          <span className="font-medium text-foreground tabular-nums">{formatNumber(total)}</span> alunos por faixa de XP
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <SegmentedBar segments={segments} label={`Níveis: ${segments.map((s) => `${s.label} ${s.value}`).join(", ")}`} />
        <Legend segments={segments} />
        {beginners && (
          <p className="text-xs text-muted-foreground">
            {Math.round((beginners.value / (total || 1)) * 100)}% ainda são iniciantes: bons candidatos a desafios guiados e mentorias.
          </p>
        )}
      </CardContent>
    </Card>
  )
}

function VipCard({ vip }: { vip: DashboardStats["vip"] }) {
  return (
    <Card className="relative gap-4 overflow-hidden">
      <div aria-hidden className="absolute -top-16 -right-16 size-48 rounded-full bg-amber-500/15 blur-3xl" />
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Crown className="size-4 text-amber-600 dark:text-amber-400" aria-hidden /> Área VIP agora
        </CardTitle>
        <CardDescription>{formatNumber(vip.members)} membros VIP e Elite</CardDescription>
        <CardAction>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/admin/area-vip">
              Gerenciar <ArrowRight />
            </Link>
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="space-y-4">
        <dl className="grid grid-cols-3 gap-2">
          <MiniStat icon={MessagesSquare} label="mensagens hoje" value={formatNumber(vip.messagesToday)} />
          <MiniStat icon={Sparkles} label="destaques no ar" value={String(vip.highlightsLive)} />
          <MiniStat icon={Bell} label="pedidos de aviso" value={formatNumber(vip.waitingForLaunch)} />
        </dl>
        {vip.nextLaunch ? (
          <div className="rounded-xl border bg-muted/40 p-3">
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Rocket className="size-3.5" aria-hidden /> Próximo lançamento · {timeUntil(vip.nextLaunch.date)}
            </p>
            <p className="mt-1 text-sm font-medium">{vip.nextLaunch.title}</p>
            <p className="text-xs text-muted-foreground">{formatNumber(vip.nextLaunch.interest)} membros pediram para ser avisados</p>
          </div>
        ) : (
          <p className="rounded-xl border border-dashed p-3 text-xs text-muted-foreground">Nenhum lançamento “em breve” publicado. Que tal anunciar o próximo?</p>
        )}
      </CardContent>
    </Card>
  )
}

function MiniStat({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return (
    <div className="rounded-xl border p-2.5">
      <dt className="flex items-center gap-1 text-[11px] text-muted-foreground">
        <Icon className="size-3" aria-hidden /> {label}
      </dt>
      <dd className="mt-0.5 text-lg font-semibold tabular-nums">{value}</dd>
    </div>
  )
}

/* ---------------------------- Engagement & feed ---------------------------- */

function EngagementCard({ data, className }: { data: DashboardStats["engagementByTopic"]; className?: string }) {
  return (
    <Card className={cn("flex flex-col gap-4", className)}>
      <CardHeader>
        <CardTitle>Assuntos mais movimentados</CardTitle>
        <CardDescription>Posts e respostas nos últimos 30 dias</CardDescription>
      </CardHeader>
      <CardContent className="min-h-72 flex-1 px-2 sm:px-4">
        <ChartContainer config={engagementConfig} className="aspect-auto h-full min-h-72 w-full">
          <BarChart data={data} layout="vertical" margin={{ left: 8, right: 40 }} accessibilityLayer barCategoryGap={6}>
            <CartesianGrid horizontal={false} strokeDasharray="3 3" />
            <XAxis type="number" tickLine={false} axisLine={false} />
            <YAxis type="category" dataKey="topic" tickLine={false} axisLine={false} width={120} tick={{ fontSize: 12 }} />
            <ChartTooltip cursor={{ fill: "var(--muted)", opacity: 0.5 }} content={<ChartTooltipContent hideIndicator />} />
            <Bar dataKey="posts" fill="var(--color-posts)" radius={[0, 4, 4, 0]} maxBarSize={20} label={{ position: "right", className: "fill-muted-foreground text-[11px] tabular-nums" }} />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}

function RecentCard({ items, className }: { items: DashboardStats["recent"]; className?: string }) {
  return (
    <Card className={cn("gap-4", className)}>
      <CardHeader>
        <CardTitle>Acontecendo agora</CardTitle>
        <CardDescription>Últimas atividades da comunidade</CardDescription>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhuma atividade recente.</p>
        ) : (
          <ol className="space-y-3">
            {items.map((item) => {
              const body = (
                <>
                  <UserAvatar user={item.actor} className="size-8 shrink-0" />
                  <span className="min-w-0 flex-1 text-sm">
                    <span className="font-medium">{item.actor?.name ?? "Alguém"}</span> <span className="text-muted-foreground">{item.message}</span>
                    <span className="block text-xs text-muted-foreground">{timeAgo(item.createdAt)}</span>
                  </span>
                </>
              )
              return (
                <li key={item.id}>
                  {item.href ? (
                    <Link href={item.href} className="-mx-2 flex items-start gap-3 rounded-lg px-2 py-1 outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring">
                      {body}
                    </Link>
                  ) : (
                    <div className="flex items-start gap-3 py-1">{body}</div>
                  )}
                </li>
              )
            })}
          </ol>
        )}
        <p className="mt-4 flex items-center gap-1.5 text-xs text-muted-foreground">
          <MessageSquareText className="size-3.5" aria-hidden /> Ações da equipe ficam em{" "}
          <Link href="/admin/auditoria" className="text-primary underline-offset-4 hover:underline">
            Auditoria
          </Link>
          .
        </p>
      </CardContent>
    </Card>
  )
}

function DashboardSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-36 rounded-xl" />
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        <Skeleton className="h-80 rounded-xl" />
        <Skeleton className="h-80 rounded-xl xl:col-span-2" />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-64 rounded-xl" />
        ))}
      </div>
    </div>
  )
}
