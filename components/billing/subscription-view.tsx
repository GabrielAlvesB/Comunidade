"use client"

import { CalendarClock, CreditCard, Gem, Megaphone, PackageOpen, Receipt, RotateCcw, Sparkles } from "lucide-react"
import Link from "next/link"
import { useState } from "react"

import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useAction } from "@/hooks/use-action"
import { useQuery } from "@/hooks/use-query"
import { PLAN_NAME } from "@/lib/access"
import { formatDate } from "@/lib/dates"
import { billingService } from "@/lib/services"
import { KIND_LABEL, METHOD_LABEL } from "@/lib/services/billing"
import type { PaidTier } from "@/lib/mock/types"
import { useUi } from "@/lib/store/ui-store"
import { cn, formatCurrency } from "@/lib/utils"
import { PLAN_STYLE, PlanBadge } from "./plan-badge"

export function SubscriptionView() {
  const { data, isLoading } = useQuery("billing:me", billingService.getMyBilling)
  const { run, pending } = useAction()
  const openCheckout = useUi((s) => s.openCheckout)
  const [confirmCancel, setConfirmCancel] = useState(false)

  if (isLoading || !data) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-48 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    )
  }

  const { user, tier, plan, orders, purchases } = data
  const sub = user.subscription
  const isAdmin = user.role === "admin"
  const style = tier === "free" ? null : PLAN_STYLE[tier]

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="sua conta" title="Minha assinatura" description="Gerencie seu plano, suas compras avulsas e o histórico de pagamentos." />

      <Card className="relative gap-5 overflow-hidden px-6">
        {style && <div className={cn("absolute inset-x-0 top-0 h-1 bg-linear-to-r", style.gradient)} aria-hidden />}
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span className={cn("flex size-12 items-center justify-center rounded-2xl", style ? cn("bg-linear-to-br text-white", style.gradient) : "bg-muted text-muted-foreground")}>
              {style ? <style.icon className="size-5" /> : <Gem className="size-5" />}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-semibold">Plano {PLAN_NAME[tier]}</h2>
                <PlanBadge tier={tier} showFree />
                {sub?.status === "canceled" && <Badge variant="outline" className="border-amber-500/40 text-amber-500">Cancelado</Badge>}
              </div>
              <p className="text-sm text-muted-foreground">
                {isAdmin
                  ? "Como admin, você tem acesso total a todos os conteúdos."
                  : sub
                    ? `${sub.cycle === "monthly" ? "Mensal" : "Anual"} · ${formatCurrency(sub.cycle === "monthly" ? (plan?.monthlyPrice ?? 0) : (plan?.yearlyPrice ?? 0))}`
                    : "Você está no plano gratuito."}
              </p>
            </div>
          </div>
          {!isAdmin && (
            <div className="flex flex-wrap gap-2">
              {tier === "free" ? (
                <Button asChild>
                  <Link href="/planos">
                    <Sparkles /> Ver planos
                  </Link>
                </Button>
              ) : (
                tier !== "elite" && (
                  <Button asChild>
                    <Link href="/vip">
                      <Megaphone /> Promoções de upgrade
                    </Link>
                  </Button>
                )
              )}
              {sub?.status === "active" && (
                <Button variant="outline" onClick={() => setConfirmCancel(true)}>
                  Cancelar assinatura
                </Button>
              )}
              {sub?.status === "canceled" && (
                <Button variant="outline" disabled={pending} onClick={() => run(billingService.resumeSubscription, { success: "Assinatura reativada! 💜" })}>
                  <RotateCcw /> Reativar
                </Button>
              )}
            </div>
          )}
        </div>
        {sub && !isAdmin && (
          <div className="grid gap-3 sm:grid-cols-3">
            <Info icon={CalendarClock} label={sub.status === "active" ? "Próxima cobrança" : "Acesso até"} value={formatDate(sub.renewsAt, "dd 'de' MMM 'de' yyyy")} />
            <Info icon={CreditCard} label="Assinante desde" value={formatDate(sub.startedAt, "MMM 'de' yyyy")} />
            <Info icon={Receipt} label="Desconto em avulsos" value={`${plan?.purchaseDiscount ?? 0}%`} />
          </div>
        )}
      </Card>

      {!isAdmin && <Offers />}

      <div className="grid gap-6 lg:grid-cols-[20rem_1fr]">
        <Card className="gap-4 px-5">
          <CardHeader className="px-0">
            <CardTitle>Compras avulsas</CardTitle>
            <CardDescription>Conteúdos que são seus, com ou sem plano.</CardDescription>
          </CardHeader>
          <CardContent className="px-0">
            {purchases.length === 0 ? (
              <EmptyState icon={PackageOpen} title="Nenhuma compra avulsa" className="border-0 p-4" />
            ) : (
              <ul className="space-y-2">
                {purchases.map((p) => (
                  <li key={p.id}>
                    <Link href={p.href} className="flex items-center justify-between gap-2 rounded-lg border p-3 text-sm transition-colors hover:bg-muted/50">
                      <span className="min-w-0">
                        <span className="block text-xs text-muted-foreground">
                          {KIND_LABEL[p.kind]}
                          {p.via === "code" && " · liberado por código"}
                        </span>
                        <span className="block truncate font-medium">{p.title}</span>
                      </span>
                      <span aria-hidden>→</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="gap-4 px-5">
          <CardHeader className="px-0">
            <CardTitle>Histórico de pagamentos</CardTitle>
          </CardHeader>
          <CardContent className="px-0">
            {orders.length === 0 ? (
              <EmptyState icon={Receipt} title="Nenhum pagamento ainda" className="border-0 p-4" />
            ) : (
              <div className="overflow-hidden rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead>Data</TableHead>
                      <TableHead>Descrição</TableHead>
                      <TableHead className="hidden sm:table-cell">Forma</TableHead>
                      <TableHead className="text-right">Valor</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {orders.map((o) => (
                      <TableRow key={o.id}>
                        <TableCell className="text-sm whitespace-nowrap text-muted-foreground">{formatDate(o.createdAt, "dd/MM/yyyy")}</TableCell>
                        <TableCell className="text-sm">
                          <span className="line-clamp-1">{o.description}</span>
                          {o.status === "refunded" && <span className="text-xs text-amber-500">Estornado</span>}
                        </TableCell>
                        <TableCell className="hidden text-sm text-muted-foreground sm:table-cell">{METHOD_LABEL[o.method]}</TableCell>
                        <TableCell className={cn("text-right font-mono text-sm", o.status === "refunded" && "text-muted-foreground line-through")}>{formatCurrency(o.amount)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <AlertDialog open={confirmCancel} onOpenChange={setConfirmCancel}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancelar o plano {PLAN_NAME[tier]}?</AlertDialogTitle>
            <AlertDialogDescription>
              Você mantém o acesso até {sub ? formatDate(sub.renewsAt, "dd/MM/yyyy") : "o fim do período"}. Depois disso, os conteúdos {PLAN_NAME[tier]} ficam bloqueados (suas
              compras avulsas continuam suas).
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Manter plano</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => run(billingService.cancelSubscription, { success: "Assinatura cancelada." })}>
              Cancelar assinatura
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

/** Points to the VIP area, where the upgrade promotions are published as banners. */
function Offers() {
  const { data } = useQuery("billing:my-offers", billingService.listMyOffers)
  if (!data?.length) return null
  const best = data[0]
  return (
    <Link
      href="/vip"
      className="flex items-center gap-3 rounded-2xl border border-primary/30 bg-primary/5 p-4 text-sm transition-colors hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      <Megaphone className="size-5 shrink-0 text-primary" aria-hidden />
      <span className="flex-1">
        <span className="font-medium">
          {data.length === 1 ? "Há 1 promoção de upgrade para você" : `Há ${data.length} promoções de upgrade para você`}
        </span>
        <span className="block text-muted-foreground">
          Destaque: {best.offer.title} ({best.plan.name} com {best.offer.percentOff}% off). Veja na Área VIP.
        </span>
      </span>
      <span aria-hidden>→</span>
    </Link>
  )
}
function Info({ icon: Icon, label, value }: { icon: typeof Receipt; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border p-3">
      <Icon className="size-4 text-muted-foreground" />
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-medium">{value}</p>
      </div>
    </div>
  )
}
