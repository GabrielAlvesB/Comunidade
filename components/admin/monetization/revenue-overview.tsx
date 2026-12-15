"use client"

import { CircleDollarSign, Repeat, ShoppingBag, UserMinus, Users } from "lucide-react"
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"

import { PLAN_STYLE } from "@/components/billing/plan-badge"
import { StatCard } from "@/components/shared/stat-card"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useQuery } from "@/hooks/use-query"
import type { PaidTier } from "@/lib/mock/types"
import { billingService } from "@/lib/services"
import { KIND_LABEL } from "@/lib/services/billing"
import { cn, formatCurrency, formatNumber } from "@/lib/utils"

const revenueConfig = {
  subscriptions: { label: "Assinaturas", color: "var(--chart-1)" },
  oneOff: { label: "Compras avulsas", color: "var(--chart-2)" },
} satisfies ChartConfig

/** Axis ticks: "45 mil" (the card description says the unit is R$). */
const compactCurrency = (value: number) => (value >= 1000 ? `${formatNumber(Math.round(value / 1000))} mil` : formatNumber(value))

export function RevenueOverview() {
  const { data, isLoading } = useQuery("admin:revenue", billingService.getRevenueStats)

  if (isLoading || !data) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-80 rounded-xl" />
      </div>
    )
  }

  const totalSubs = data.subscribersByPlan.reduce((s, p) => s + p.count, 0)

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard icon={CircleDollarSign} label="Receita recorrente (MRR)" value={formatCurrency(data.mrr)} hint="por mês, assinaturas ativas" />
        <StatCard icon={Users} label="Assinantes ativos" value={formatNumber(data.activeSubscribers)} hint="Pro + Elite" />
        <StatCard icon={Repeat} label="Receita média por assinante" value={formatCurrency(data.arpu)} hint="por mês" />
        <StatCard icon={ShoppingBag} label="Avulsos no mês" value={formatCurrency(data.oneOffRevenue30d)} hint="eventos, desafios e assuntos" />
        <StatCard icon={UserMinus} label="Churn mensal" value={`${data.churnRate.toLocaleString("pt-BR")}%`} hint="cancelamentos / assinantes" className="col-span-2 lg:col-span-1" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="gap-4 lg:col-span-2">
          <CardHeader>
            <CardTitle>Receita por mês</CardTitle>
            <CardDescription>Em R$ · assinaturas e compras avulsas nos últimos 12 meses (simulado + pedidos reais da demo)</CardDescription>
          </CardHeader>
          <CardContent className="px-2 sm:px-4">
            <ChartContainer config={revenueConfig} className="aspect-auto h-72 w-full">
              <BarChart data={data.revenueByMonth} margin={{ left: 4, right: 8, top: 16 }} accessibilityLayer barCategoryGap="22%">
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} />
                <YAxis tickLine={false} axisLine={false} width={56} tickFormatter={compactCurrency} />
                <ChartTooltip
                  cursor={{ fill: "var(--muted)", opacity: 0.5 }}
                  content={<ChartTooltipContent formatter={(value, name) => (
                    <div className="flex w-full items-center justify-between gap-4">
                      <span className="text-muted-foreground">{revenueConfig[name as keyof typeof revenueConfig]?.label ?? name}</span>
                      <span className="font-mono font-medium tabular-nums">{formatCurrency(Number(value))}</span>
                    </div>
                  )} />}
                />
                <ChartLegend content={<ChartLegendContent />} />
                {/* 2px surface stroke separates the stacked segments; only the top segment is rounded */}
                <Bar dataKey="subscriptions" stackId="revenue" fill="var(--color-subscriptions)" stroke="var(--card)" strokeWidth={2} maxBarSize={36} />
                <Bar dataKey="oneOff" stackId="revenue" fill="var(--color-oneOff)" stroke="var(--card)" strokeWidth={2} radius={[4, 4, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card className="gap-4">
          <CardHeader>
            <CardTitle>Assinantes por plano</CardTitle>
            <CardDescription>{formatNumber(totalSubs)} assinantes ativos</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {data.subscribersByPlan.map((p) => {
              const style = PLAN_STYLE[p.plan as PaidTier]
              const pct = totalSubs ? Math.round((p.count / totalSubs) * 100) : 0
              return (
                <div key={p.plan} className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 font-medium">
                      <style.icon className="size-4" aria-hidden /> {p.name}
                    </span>
                    <span className="font-mono tabular-nums">
                      {formatNumber(p.count)} <span className="text-muted-foreground">· {pct}%</span>
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted" role="presentation">
                    <div className={cn("h-full rounded-full bg-linear-to-r", style.gradient)} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              )
            })}
            <p className="text-xs text-muted-foreground">Conversão estimada: {((totalSubs / 12514) * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}% dos alunos assinam.</p>
          </CardContent>
        </Card>
      </div>

      <Card className="gap-4">
        <CardHeader>
          <CardTitle>Conteúdos avulsos que mais vendem</CardTitle>
          <CardDescription>Pedidos pagos na demo</CardDescription>
        </CardHeader>
        <CardContent>
          {data.topItems.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhuma venda avulsa ainda.</p>
          ) : (
            <div className="overflow-hidden rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Conteúdo</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead className="text-right">Vendas</TableHead>
                    <TableHead className="text-right">Receita</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.topItems.map((item) => (
                    <TableRow key={item.title}>
                      <TableCell className="font-medium">{item.title}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{KIND_LABEL[item.kind]}</TableCell>
                      <TableCell className="text-right font-mono">{item.sales}</TableCell>
                      <TableCell className="text-right font-mono">{formatCurrency(item.revenue)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
