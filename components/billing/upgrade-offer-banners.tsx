"use client"

import { Clock, Megaphone, Sparkles } from "lucide-react"

import { Button } from "@/components/ui/button"
import { useQuery } from "@/hooks/use-query"
import { timeUntil } from "@/lib/dates"
import { billingService } from "@/lib/services"
import type { OfferQuote } from "@/lib/services/billing"
import { useUi } from "@/lib/store/ui-store"
import { cn, formatCurrency } from "@/lib/utils"
import { PLAN_STYLE } from "./plan-badge"

/**
 * Upgrade promotions published by the admins, shown as banners in the VIP
 * area to the subscribers who can take them. This is the only path to a
 * higher plan once someone subscribes.
 */
export function UpgradeOfferBanners({ className }: { className?: string }) {
  const { data } = useQuery("billing:my-offers", billingService.listMyOffers)
  if (!data?.length) return null
  return (
    <section aria-label="Promoções de upgrade" className={cn("space-y-3", className)}>
      {data.map((quote) => (
        <OfferBanner key={quote.offer.id} quote={quote} />
      ))}
    </section>
  )
}

function OfferBanner({ quote }: { quote: OfferQuote }) {
  const openCheckout = useUi((s) => s.openCheckout)
  const { offer, plan } = quote
  const style = PLAN_STYLE[offer.targetTier]
  const per = quote.cycle === "monthly" ? "mês" : "ano"

  return (
    <article className="relative overflow-hidden rounded-2xl border bg-card">
      <div className={cn("absolute inset-0 bg-linear-to-r opacity-15", style.gradient)} aria-hidden />
      <div className={cn("absolute inset-y-0 left-0 w-1 bg-linear-to-b", style.gradient)} aria-hidden />
      <div className="relative flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:gap-5">
        <span className={cn("flex size-12 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br text-white shadow-lg", style.gradient)}>
          <style.icon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <p className="flex flex-wrap items-center gap-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
            <Megaphone className="size-3.5" aria-hidden /> Promoção da equipe · upgrade para o {plan.name}
          </p>
          <h2 className="text-lg leading-snug font-semibold text-balance">{offer.title}</h2>
          <p className="text-sm text-muted-foreground">{offer.description}</p>
          {offer.expiresAt && (
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Clock className="size-3.5" aria-hidden /> Termina {timeUntil(offer.expiresAt)}
            </p>
          )}
        </div>
        <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
          <div className="sm:text-right">
            <span className="rounded-full bg-success/15 px-2 py-0.5 font-mono text-xs font-semibold text-success">-{offer.percentOff}%</span>
            <p className="mt-1 text-lg font-semibold tabular-nums">
              {quote.total === 0 ? "Grátis" : formatCurrency(quote.total)}
              <span className="text-sm font-normal text-muted-foreground"> na 1ª cobrança</span>
            </p>
            <p className="text-xs text-muted-foreground line-through">
              {formatCurrency(quote.subtotal)}/{per}
            </p>
          </div>
          <Button onClick={() => openCheckout({ type: "upgrade", offerId: offer.id })} aria-label={`Aproveitar a promoção ${offer.title}`}>
            <Sparkles /> Aproveitar
          </Button>
        </div>
      </div>
    </article>
  )
}
