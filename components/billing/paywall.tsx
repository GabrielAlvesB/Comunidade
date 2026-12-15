"use client"

import { Check, LockKeyhole, Megaphone } from "lucide-react"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import { useAccess } from "@/hooks/use-access"
import { useCurrentUser } from "@/hooks/use-current-user"
import { useNow } from "@/hooks/use-now"
import { canSubscribeDirectly, PLAN_NAME, type PaidItem } from "@/lib/access"
import type { PaidItemKind, PaidTier } from "@/lib/mock/types"
import { useDb } from "@/lib/store/db-store"
import { useUi } from "@/lib/store/ui-store"
import { cn, formatCurrency } from "@/lib/utils"
import { AccessCodeForm } from "./access-code-form"
import { PAID_STYLE, PLAN_STYLE } from "./plan-badge"

/** Call-to-action shown in place of paid content. Renders nothing when the user has access. */
export function Paywall({ kind, item, className, title }: { kind: PaidItemKind; item: PaidItem; className?: string; title?: string }) {
  const access = useAccess(kind, item)
  const user = useCurrentUser()
  const now = useNow()
  const plans = useDb((s) => s.plans)
  const openCheckout = useUi((s) => s.openCheckout)
  if (access.allowed) return null

  const name = "name" in item ? item.name : item.title
  const style = access.purchaseOnly || access.required === "free" ? PAID_STYLE : PLAN_STYLE[access.required]
  const plan = access.purchaseOnly ? undefined : plans.find((p) => p.id === access.required)
  const direct = canSubscribeDirectly(user, now)

  return (
    <div className={cn("relative overflow-hidden rounded-2xl border bg-card p-6 sm:p-8", className)}>
      <div className={cn("absolute inset-x-0 top-0 h-1 bg-linear-to-r", style.gradient)} aria-hidden />
      <div className="mx-auto max-w-xl space-y-5 text-center">
        <span className={cn("mx-auto flex size-12 items-center justify-center rounded-2xl bg-linear-to-br text-white shadow-lg", style.gradient)}>
          <LockKeyhole className="size-5" />
        </span>
        <div className="space-y-1.5">
          <h2 className="text-xl font-semibold text-balance">
            {title ?? (access.purchaseOnly ? `Acesso antecipado: ${name}` : `Conteúdo exclusivo ${PLAN_NAME[access.required]}`)}
          </h2>
          <p className="text-sm text-balance text-muted-foreground">
            {access.purchaseOnly
              ? `Garanta seu lugar por um valor simbólico de ${formatCurrency(access.price ?? 0)}, ou use o código de acesso que você recebeu da equipe.`
              : direct
                ? `Assine o plano ${PLAN_NAME[access.required]} para liberar este e todos os conteúdos ${PLAN_NAME[access.required]}${access.price != null ? ", ou compre só este acesso." : "."}`
                : `Disponível a partir do plano ${PLAN_NAME[access.required]}. Quem já assina sobe de plano pelas promoções da equipe, divulgadas na Área VIP${access.price != null ? ", ou compre só este acesso." : "."}`}
          </p>
        </div>
        {plan && (
          <ul className="mx-auto grid max-w-md gap-1.5 text-left text-sm sm:grid-cols-2">
            {plan.features.slice(1, 5).map((feature) => (
              <li key={feature} className="flex items-start gap-2">
                <Check className="mt-0.5 size-4 shrink-0 text-success" /> {feature}
              </li>
            ))}
          </ul>
        )}
        <div className="flex flex-col justify-center gap-2 sm:flex-row">
          {plan && direct && (
            <Button onClick={() => openCheckout({ type: "plan", tier: plan.id as PaidTier, cycle: "monthly" })}>
              Assinar {plan.name} · {formatCurrency(plan.monthlyPrice)}/mês
            </Button>
          )}
          {plan && !direct && (
            <Button onClick={() => openCheckout({ type: "upgrade", tier: plan.id as PaidTier })}>
              <Megaphone /> Ver promoções de upgrade
            </Button>
          )}
          {access.price != null && (
            <Button variant={access.purchaseOnly ? "default" : "outline"} onClick={() => openCheckout({ type: "item", kind, itemId: item.id })}>
              {access.purchaseOnly ? "Garantir acesso" : "Comprar acesso"} · {formatCurrency(access.price)}
            </Button>
          )}
        </div>
        {kind === "topic" && <AccessCodeForm topicId={item.id} />}
        {!access.purchaseOnly && direct && (
          <Link href="/planos" className="block text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
            Comparar planos
          </Link>
        )}
      </div>
    </div>
  )
}
