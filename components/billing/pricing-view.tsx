"use client"

import { Check, Minus } from "lucide-react"
import Link from "next/link"
import { useState } from "react"

import { PageHeader } from "@/components/shared/page-header"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useTier } from "@/hooks/use-access"
import { useCurrentUser } from "@/hooks/use-current-user"
import { useNow } from "@/hooks/use-now"
import { useQuery } from "@/hooks/use-query"
import { checkAccess, PLAN_NAME, PLAN_RANK, PLAN_TIERS, resolveAccess, yearlySavingPercent } from "@/lib/access"
import type { BillingCycle, PaidTier, Plan, PlanTier } from "@/lib/mock/types"
import { billingService } from "@/lib/services"
import { useDb } from "@/lib/store/db-store"
import { useUi } from "@/lib/store/ui-store"
import { cn, formatCurrency } from "@/lib/utils"
import { PLAN_STYLE } from "./plan-badge"

const row = (label: string, from: PlanTier): { label: string; values: Record<PlanTier, boolean | string> } => ({
  label,
  values: { free: PLAN_RANK.free >= PLAN_RANK[from], pro: PLAN_RANK.pro >= PLAN_RANK[from], vip: PLAN_RANK.vip >= PLAN_RANK[from], elite: true },
})

const COMPARISON = [
  row("Assuntos abertos e fórum", "free"),
  row("Lives semanais", "free"),
  row("Ranking, XP e conquistas", "free"),
  row("Certificados no perfil", "free"),
  row("Desafios e conquistas sazonais", "pro"),
  row("Assuntos Pro e workshops", "pro"),
  row("Área VIP: chat com membros e equipe", "vip"),
  row("Mentorias em grupo mensais", "vip"),
  row("Área Elite (DevOps & Cloud)", "elite"),
  row("Simulações de entrevista", "elite"),
]

const FAQ = [
  ["Posso cancelar quando quiser?", "Sim. O cancelamento é feito em Minha assinatura e você mantém o acesso até o fim do período já pago. Não há multa."],
  ["Como faço upgrade de plano?", "Depois de assinar, não existe upgrade direto: a equipe lança promoções de upgrade (ex.: Pro para Elite com desconto) que aparecem como banner na Área VIP para quem pode aproveitar. É só clicar em Aproveitar."],
  ["Quais formas de pagamento são aceitas?", "Pix, cartão de crédito (com renovação automática) e boleto. No plano anual você economiza cerca de 2 meses."],
  ["O que é uma compra avulsa?", "Alguns conteúdos pagos (workshops, mentorias e assuntos) podem ser comprados individualmente, sem assinatura. Lançamentos de formações têm acesso antecipado por um valor simbólico ou por código de acesso."],
  ["Assinar dá vantagem no ranking?", "Não. XP, ranking e conquistas funcionam igual para todo mundo: o plano libera conteúdo, não pontos."],
  ["Se eu cancelar, perco o que comprei avulso?", "Não. Compras avulsas são suas, independentemente do plano."],
]

export function PricingView() {
  const { data: plans, isLoading } = useQuery("billing:plans", billingService.listPlans)
  const [cycle, setCycle] = useState<BillingCycle>("yearly")
  const savings = plans ? Math.max(...plans.map(yearlySavingPercent)) : 0

  return (
    <div className="space-y-10">
      <div className="flex flex-col items-center gap-4 text-center">
        <PageHeader
          eyebrow="planos"
          title={
            <>
              Invista na sua <span className="text-gradient">carreira dev</span>
            </>
          }
          description="Comece grátis e evolua quando quiser: conteúdos exclusivos, workshops e mentorias para chegar mais rápido à primeira vaga."
          className="items-center text-center [&_p]:mx-auto"
        />
        <ToggleGroup type="single" variant="outline" value={cycle} onValueChange={(v) => v && setCycle(v as BillingCycle)} aria-label="Ciclo de cobrança">
          <ToggleGroupItem value="monthly" className="px-5">
            Mensal
          </ToggleGroupItem>
          <ToggleGroupItem value="yearly" className="px-5">
            Anual {savings > 0 && <Badge className="ml-1 border-0 bg-success/15 text-success">-{savings}%</Badge>}
          </ToggleGroupItem>
        </ToggleGroup>
      </div>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        {isLoading || !plans
          ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[30rem] rounded-2xl" />)
          : plans.map((plan) => <PlanCard key={plan.id} plan={plan} cycle={cycle} />)}
      </div>

      <OneOffSection />

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Compare os planos</h2>
        <div className="overflow-hidden rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-1/2">Recurso</TableHead>
                {PLAN_TIERS.map((tier) => (
                  <TableHead key={tier} className="text-center">
                    {PLAN_NAME[tier]}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {COMPARISON.map((row) => (
                <TableRow key={row.label}>
                  <TableCell className="text-sm">{row.label}</TableCell>
                  {PLAN_TIERS.map((tier) => (
                    <TableCell key={tier} className="text-center">
                      <ComparisonValue value={row.values[tier]} />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
              <TableRow>
                <TableCell className="text-sm">Desconto em compras avulsas</TableCell>
                {PLAN_TIERS.map((tier) => {
                  const discount = plans?.find((p) => p.id === tier)?.purchaseDiscount ?? 0
                  return (
                    <TableCell key={tier} className="text-center">
                      <ComparisonValue value={discount > 0 ? `${discount}%` : false} />
                    </TableCell>
                  )
                })}
              </TableRow>
            </TableBody>
          </Table>
        </div>
      </section>

      <section className="mx-auto max-w-3xl space-y-4">
        <h2 className="text-lg font-semibold">Perguntas frequentes</h2>
        <Accordion type="single" collapsible className="rounded-xl border bg-card px-4">
          {FAQ.map(([q, a]) => (
            <AccordionItem key={q} value={q}>
              <AccordionTrigger>{q}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">{a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>
    </div>
  )
}

function ComparisonValue({ value }: { value: boolean | string }) {
  if (typeof value === "string") return <span className="text-sm font-medium">{value}</span>
  return value ? (
    <Check className="mx-auto size-4 text-success" aria-label="Incluído" />
  ) : (
    <Minus className="mx-auto size-4 text-muted-foreground/50" aria-label="Não incluído" />
  )
}

function PlanCard({ plan, cycle }: { plan: Plan; cycle: BillingCycle }) {
  const user = useCurrentUser()
  const tier = useTier()
  const openCheckout = useUi((s) => s.openCheckout)
  const isCurrent = tier === plan.id && (plan.id === "free" || user?.subscription?.cycle === cycle || user?.role === "admin")
  const isFree = plan.id === "free"
  const perMonth = cycle === "monthly" ? plan.monthlyPrice : plan.yearlyPrice / 12
  const style = isFree ? null : PLAN_STYLE[plan.id as PaidTier]
  const subscriber = tier !== "free"

  let cta: React.ReactNode
  if (user?.role === "admin") {
    cta = (
      <Button variant="outline" disabled className="w-full">
        Incluído no acesso admin
      </Button>
    )
  } else if (isCurrent) {
    cta = (
      <Button variant="outline" disabled className="w-full">
        Seu plano atual
      </Button>
    )
  } else if (isFree) {
    cta = (
      <Button variant="outline" asChild className="w-full">
        <Link href="/assinatura">Gerenciar assinatura</Link>
      </Button>
    )
  } else if (subscriber && tier !== plan.id) {
    // Subscribers change plan only through an admin promotion (VIP area banner).
    cta =
      PLAN_RANK[plan.id] > PLAN_RANK[tier] ? (
        <Button variant="outline" className="w-full" onClick={() => openCheckout({ type: "upgrade", tier: plan.id as PaidTier })}>
          Ver promoções de upgrade
        </Button>
      ) : (
        <Button variant="outline" disabled className="w-full">
          Incluído no seu plano
        </Button>
      )
  } else {
    cta = (
      <Button
        className={cn("w-full", plan.highlighted && "bg-linear-to-r from-violet-600 to-fuchsia-500 text-white hover:opacity-90")}
        variant={plan.highlighted ? "default" : "outline"}
        onClick={() => openCheckout({ type: "plan", tier: plan.id as PaidTier, cycle })}
      >
        {tier === plan.id ? `Mudar para ${cycle === "monthly" ? "mensal" : "anual"}` : `Assinar ${plan.name}`}
      </Button>
    )
  }

  return (
    <Card className={cn("relative gap-6 px-6 py-7", plan.highlighted && "ring-2 ring-primary lg:-translate-y-2 lg:shadow-xl lg:shadow-primary/10")}>
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          {style && (
            <span className={cn("flex size-8 items-center justify-center rounded-lg bg-linear-to-br text-white", style.gradient)}>
              <style.icon className="size-4" />
            </span>
          )}
          <h3 className="text-lg font-semibold">{plan.name}</h3>
          {isCurrent && <Badge variant="secondary">Atual</Badge>}
          {plan.highlighted && <Badge className="ml-auto border-0 bg-linear-to-r from-violet-600 to-fuchsia-500 text-white">Mais escolhido</Badge>}
        </div>
        <p className="text-sm text-muted-foreground">{plan.tagline}</p>
      </div>
      <div>
        <p className="flex items-baseline gap-1">
          <span className="text-4xl font-semibold tracking-tight">{isFree ? "Grátis" : formatCurrency(perMonth)}</span>
          {!isFree && <span className="text-sm text-muted-foreground">/mês</span>}
        </p>
        <p className="mt-1 h-4 text-xs text-muted-foreground">
          {!isFree && (cycle === "yearly" ? `${formatCurrency(plan.yearlyPrice)} cobrados por ano` : "Cobrança mensal, cancele quando quiser")}
        </p>
      </div>
      {cta}
      <ul className="space-y-2.5 text-sm">
        {plan.features.map((feature) => (
          <li key={feature} className="flex items-start gap-2">
            <Check className="mt-0.5 size-4 shrink-0 text-success" /> {feature}
          </li>
        ))}
      </ul>
    </Card>
  )
}

/** Paid content that can be bought individually. */
function OneOffSection() {
  const topics = useDb((s) => s.topics)
  const events = useDb((s) => s.events)
  const plans = useDb((s) => s.plans)
  const openCheckout = useUi((s) => s.openCheckout)
  const user = useCurrentUser()
  const now = useNow()

  const items = [
    ...events
      .filter((e) => resolveAccess("event", e).price != null && new Date(e.startsAt).getTime() > now)
      .map((e) => ({ kind: "event" as const, id: e.id, title: e.title, label: "Evento", access: resolveAccess("event", e) })),
    ...topics
      .filter((t) => t.status !== "archived" && resolveAccess("topic", t).price != null)
      .map((t) => ({ kind: "topic" as const, id: t.id, title: t.name, label: "Assunto", access: resolveAccess("topic", t) })),
  ]
  if (!items.length) return null

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Prefere comprar avulso?</h2>
        <p className="text-sm text-muted-foreground">Pague só pelo que vai usar. Assinantes têm desconto nos conteúdos acima do seu plano.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => {
          const source = item.kind === "event" ? events.find((e) => e.id === item.id) : topics.find((t) => t.id === item.id)
          const result = source ? checkAccess(user, item.kind, source, plans, now) : null
          const owned = result?.allowed && result.via !== "admin"
          return (
            <div key={item.id} className="flex items-center gap-3 rounded-xl border bg-card p-4">
              <div className="min-w-0 flex-1">
                <p className="text-xs text-muted-foreground">
                  {item.label} · {item.access.purchaseOnly ? "Acesso antecipado" : PLAN_NAME[item.access.minPlan]}
                </p>
                <p className="truncate text-sm font-medium" title={item.title}>
                  {item.title}
                </p>
                <p className="text-sm font-semibold">{formatCurrency(item.access.price ?? 0)}</p>
              </div>
              {owned ? (
                <Badge variant="secondary">{result?.via === "plan" ? "No seu plano" : result?.via === "code" ? "Liberado" : "Comprado"}</Badge>
              ) : (
                <Button size="sm" variant="outline" disabled={user?.role === "admin"} onClick={() => openCheckout({ type: "item", kind: item.kind, itemId: item.id })}>
                  Comprar
                </Button>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
