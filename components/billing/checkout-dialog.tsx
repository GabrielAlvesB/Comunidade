"use client"

import { ArrowRight, Barcode, CircleCheck, CreditCard, LockKeyhole, Megaphone, QrCode, ShieldCheck } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Separator } from "@/components/ui/separator"
import { Spinner } from "@/components/ui/spinner"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useCurrentUser } from "@/hooks/use-current-user"
import { useNow } from "@/hooks/use-now"
import { useQuery } from "@/hooks/use-query"
import { canSubscribeDirectly, checkAccess, effectiveTier, PLAN_NAME, PLAN_RANK, yearlySavingPercent, type PaidItem } from "@/lib/access"
import { celebrate, fireConfetti } from "@/lib/celebrate"
import type { BillingCycle, PaidItemKind, PaidTier, PaymentMethod } from "@/lib/mock/types"
import { billingService } from "@/lib/services"
import type { OfferQuote } from "@/lib/services/billing"
import { useDb, type DbState } from "@/lib/store/db-store"
import { useUi, type CheckoutRequest } from "@/lib/store/ui-store"
import { cn, formatCurrency, hashToHue } from "@/lib/utils"
import { PlanBadge } from "./plan-badge"

const METHODS: { value: PaymentMethod; label: string; description: string; icon: typeof QrCode }[] = [
  { value: "pix", label: "Pix", description: "Aprovação na hora", icon: QrCode },
  { value: "cartao", label: "Cartão de crédito", description: "Cobrança recorrente", icon: CreditCard },
  { value: "boleto", label: "Boleto", description: "Compensação simulada", icon: Barcode },
]

function findItem(db: DbState, kind: PaidItemKind, id: string): PaidItem | undefined {
  return kind === "topic" ? db.topics.find((t) => t.id === id) : kind === "event" ? db.events.find((e) => e.id === id) : db.challenges.find((c) => c.id === id)
}

const KIND_NAME: Record<PaidItemKind, string> = { topic: "Assunto", event: "Evento", challenge: "Desafio" }

/** Global checkout. Open it from anywhere with `useUi.getState().openCheckout(...)`. */
export function CheckoutDialog() {
  const request = useUi((s) => s.checkout)
  const close = useUi((s) => s.closeCheckout)
  return (
    <Dialog open={request !== null} onOpenChange={(open) => !open && close()}>
      <DialogContent className="max-h-[94svh] overflow-y-auto sm:max-w-lg">
        {/* key: restart the flow whenever a different checkout is requested */}
        {request && <CheckoutRouter key={JSON.stringify(request)} request={request} />}
      </DialogContent>
    </Dialog>
  )
}

/** Subscribers never subscribe to another plan directly: they get the upgrade-promotion flow. */
function CheckoutRouter({ request }: { request: CheckoutRequest }) {
  const user = useCurrentUser()
  const now = useNow()
  if (request.type === "upgrade") return <UpgradeFlow offerId={request.offerId} tier={request.tier} />
  if (request.type === "plan" && !canSubscribeDirectly(user, now) && effectiveTier(user, now) !== request.tier && user?.role !== "admin") {
    return <UpgradeFlow tier={request.tier} />
  }
  return <CheckoutFlow request={request} />
}

function CheckoutFlow({ request }: { request: Exclude<CheckoutRequest, { type: "upgrade" }> }) {
  const user = useCurrentUser()
  const plans = useDb((s) => s.plans)
  const item = useDb((s) => (request.type === "item" ? findItem(s, request.kind, request.itemId) : undefined))
  const openCheckout = useUi((s) => s.openCheckout)
  const close = useUi((s) => s.closeCheckout)
  const now = useNow()
  const [cycle, setCycle] = useState<BillingCycle>(request.type === "plan" ? request.cycle : "monthly")
  const [method, setMethod] = useState<PaymentMethod>("pix")
  const [step, setStep] = useState<"form" | "processing" | "done">("form")

  const plan = request.type === "plan" ? plans.find((p) => p.id === request.tier) : undefined
  const access = request.type === "item" && item ? checkAccess(user, request.kind, item, plans, now) : null
  // Upsell to a plan only for free users and content that a plan includes.
  const upsellPlan =
    access && !access.purchaseOnly && access.required !== "free" && canSubscribeDirectly(user, now) ? plans.find((p) => p.id === access.required) : undefined

  let title = ""
  let subtotal = 0
  let total = 0
  let href = "/assinatura"
  if (plan) {
    title = `Plano ${plan.name}`
    subtotal = cycle === "monthly" ? plan.monthlyPrice : plan.monthlyPrice * 12
    total = cycle === "monthly" ? plan.monthlyPrice : plan.yearlyPrice
  } else if (item && access && request.type === "item") {
    title = "name" in item ? item.name : item.title
    subtotal = access.basePrice ?? 0
    total = access.price ?? 0
    href = request.kind === "topic" && "slug" in item ? `/assuntos/${item.slug}` : request.kind === "event" ? "/eventos" : "/desafios"
  }
  const discount = Math.max(0, Math.round((subtotal - total) * 100) / 100)

  async function pay() {
    setStep("processing")
    try {
      if (request.type === "plan") {
        await billingService.subscribe(request.tier, cycle, method)
      } else {
        const reward = await billingService.purchaseItem(request.kind, request.itemId, method)
        celebrate(reward)
      }
      setStep("done")
      void fireConfetti()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Pagamento não aprovado. Tente novamente.")
      setStep("form")
    }
  }

  if (step === "done") {
    return <DoneStep description={plan ? `Agora você é ${plan.name}. Todos os conteúdos ${plan.name} já estão liberados.` : `Seu acesso a “${title}” está liberado.`} href={href} />
  }

  if ((request.type === "item" && (!item || !access)) || (request.type === "plan" && !plan)) {
    return (
      <DialogHeader>
        <DialogTitle>Conteúdo indisponível</DialogTitle>
        <DialogDescription>Não encontramos este item. Ele pode ter sido removido.</DialogDescription>
      </DialogHeader>
    )
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <LockKeyhole className="size-4 text-primary" /> {plan ? "Assinar plano" : access?.purchaseOnly ? "Acesso antecipado" : "Comprar acesso"}
        </DialogTitle>
        <DialogDescription>{plan ? plan.tagline : "Acesso individual a este conteúdo, sem assinatura."}</DialogDescription>
      </DialogHeader>

      <div className="space-y-4">
        <div className="space-y-3 rounded-xl border bg-muted/30 p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">{plan ? "Assinatura" : request.type === "item" ? KIND_NAME[request.kind] : ""}</p>
              <p className="font-semibold">{title}</p>
            </div>
            {plan ? <PlanBadge tier={plan.id} /> : access && !access.purchaseOnly && <PlanBadge tier={access.required} />}
          </div>
          {plan && (
            <ToggleGroup type="single" variant="outline" value={cycle} onValueChange={(v) => v && setCycle(v as BillingCycle)} className="w-full" aria-label="Ciclo de cobrança">
              <ToggleGroupItem value="monthly" className="flex-1">
                Mensal
              </ToggleGroupItem>
              <ToggleGroupItem value="yearly" className="flex-1">
                Anual <span className="text-xs text-success">-{yearlySavingPercent(plan)}%</span>
              </ToggleGroupItem>
            </ToggleGroup>
          )}
          <Separator />
          <Summary subtotal={subtotal} discount={discount} discountLabel={plan ? "Desconto do plano anual" : "Desconto de assinante"} total={total} suffix={plan ? (cycle === "monthly" ? " /mês" : " /ano") : ""} />
        </div>

        {upsellPlan && (
          <button
            type="button"
            onClick={() => openCheckout({ type: "plan", tier: upsellPlan.id as PaidTier, cycle: "monthly" })}
            className="w-full rounded-xl border border-dashed border-primary/40 bg-primary/5 p-3 text-left text-sm transition-colors outline-none hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="font-medium text-primary">Vale mais a pena?</span> Assine o {upsellPlan.name} por {formatCurrency(upsellPlan.monthlyPrice)}/mês e libere este e todos
            os conteúdos {upsellPlan.name}. →
          </button>
        )}

        <PaymentFields method={method} onMethodChange={setMethod} seed={`${title}-${total}`} />
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={close} disabled={step === "processing"}>
          Cancelar
        </Button>
        <Button onClick={pay} disabled={step === "processing"}>
          {step === "processing" ? (
            <>
              <Spinner /> Processando…
            </>
          ) : (
            <>Pagar {formatCurrency(total)}</>
          )}
        </Button>
      </DialogFooter>
      {user?.role === "admin" && (
        <Badge variant="secondary" className="mx-auto">
          Você é admin: já tem acesso total.
        </Badge>
      )}
    </>
  )
}

/**
 * Upgrade through a promotion published by an admin (the banners in the VIP
 * area). There is no code: either a specific promotion was clicked (offerId)
 * or the user picks one of the promotions available to them.
 */
function UpgradeFlow({ offerId, tier }: { offerId?: string; tier?: PaidTier }) {
  const user = useCurrentUser()
  const close = useUi((s) => s.closeCheckout)
  const router = useRouter()
  const now = useNow()
  const { data: offers, isLoading } = useQuery("billing:my-offers", billingService.listMyOffers)
  const [pickedId, setPickedId] = useState<string | null>(offerId ?? null)
  const [method, setMethod] = useState<PaymentMethod>("pix")
  const [step, setStep] = useState<"form" | "processing" | "done">("form")
  // snapshot of the promotion taken: after the upgrade the live list no longer includes it
  const [redeemed, setRedeemed] = useState<OfferQuote | null>(null)
  const currentTier = effectiveTier(user, now)

  const candidates = (offers ?? []).filter((o) => !tier || PLAN_RANK[o.plan.id] >= PLAN_RANK[tier])
  const quote = (offers ?? []).find((o) => o.offer.id === pickedId) ?? (candidates.length === 1 ? candidates[0] : null)

  async function redeem() {
    if (!quote) return
    setStep("processing")
    try {
      const taken = quote
      await billingService.redeemOffer(taken.offer.id, method)
      setRedeemed(taken)
      setStep("done")
      void fireConfetti()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível aplicar a promoção.")
      setStep("form")
    }
  }

  if (step === "done" && redeemed) {
    return <DoneStep description={`Agora você é ${redeemed.plan.name}. Os benefícios do novo plano já estão liberados.`} href="/assinatura" />
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <Megaphone className="size-4 text-primary" /> Upgrade de plano
        </DialogTitle>
        <DialogDescription>
          Você é {PLAN_NAME[currentTier]}. Quem já assina sobe de plano pelas promoções da equipe Hora de Codar, divulgadas na Área VIP
          {tier ? ` (ex.: para o ${PLAN_NAME[tier]})` : ""}.
        </DialogDescription>
      </DialogHeader>

      {isLoading || !offers ? (
        <div className="flex justify-center py-8" role="status">
          <Spinner className="size-6" />
        </div>
      ) : candidates.length === 0 && !quote ? (
        <div className="space-y-3 rounded-xl border border-dashed p-5 text-center">
          <Megaphone className="mx-auto size-6 text-muted-foreground" aria-hidden />
          <p className="text-sm font-medium">Nenhuma promoção de upgrade{tier ? ` para o ${PLAN_NAME[tier]}` : ""} no momento</p>
          <p className="text-sm text-muted-foreground">Quando a equipe lançar uma, ela aparece como banner na Área VIP. Fique de olho nos comunicados!</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              close()
              router.push("/vip")
            }}
          >
            Ir para a Área VIP
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {!quote ? (
            <fieldset className="space-y-2">
              <legend className="mb-2 text-sm font-medium">Escolha a promoção</legend>
              {candidates.map((o) => (
                <button
                  key={o.offer.id}
                  type="button"
                  onClick={() => setPickedId(o.offer.id)}
                  className="flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors hover:border-primary/50 hover:bg-primary/5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <PlanBadge tier={o.plan.id} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">{o.offer.title}</span>
                    <span className="block text-xs text-muted-foreground">
                      {formatCurrency(o.total)} na 1ª cobrança · -{o.offer.percentOff}%
                    </span>
                  </span>
                  <ArrowRight className="size-4 text-muted-foreground" aria-hidden />
                </button>
              ))}
            </fieldset>
          ) : (
            <>
              <div className="space-y-3 rounded-xl border bg-muted/30 p-4">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <PlanBadge tier={quote.fromTier} showFree />
                  <ArrowRight className="size-4 text-muted-foreground" aria-hidden />
                  <PlanBadge tier={quote.plan.id} />
                  <Badge variant="outline" className="ml-auto border-success/40 font-mono text-success">
                    -{quote.offer.percentOff}%
                  </Badge>
                </div>
                <div>
                  <p className="text-sm font-medium">{quote.offer.title}</p>
                  <p className="text-sm text-muted-foreground">{quote.offer.description}</p>
                </div>
                <Separator />
                <Summary
                  subtotal={quote.subtotal}
                  discount={quote.discount}
                  discountLabel="Desconto da promoção"
                  total={quote.total}
                  suffix={quote.cycle === "monthly" ? " na 1ª cobrança" : " no 1º ano"}
                />
                <p className="text-xs text-muted-foreground">
                  Depois, {formatCurrency(quote.cycle === "monthly" ? quote.plan.monthlyPrice : quote.plan.yearlyPrice)}/{quote.cycle === "monthly" ? "mês" : "ano"}. Cancele quando
                  quiser.
                </p>
              </div>
              {candidates.length > 1 && !offerId && (
                <Button variant="link" size="sm" className="h-auto p-0" onClick={() => setPickedId(null)}>
                  Ver outras promoções
                </Button>
              )}
              {quote.total > 0 && <PaymentFields method={method} onMethodChange={setMethod} seed={`${quote.offer.id}-${quote.total}`} />}
            </>
          )}
        </div>
      )}

      <DialogFooter>
        <Button variant="outline" onClick={close} disabled={step === "processing"}>
          Cancelar
        </Button>
        {quote && (
          <Button onClick={redeem} disabled={step === "processing"}>
            {step === "processing" ? (
              <>
                <Spinner /> Processando…
              </>
            ) : quote.total === 0 ? (
              "Ativar upgrade"
            ) : (
              <>Pagar {formatCurrency(quote.total)}</>
            )}
          </Button>
        )}
      </DialogFooter>
    </>
  )
}

function Summary({ subtotal, discount, discountLabel, total, suffix }: { subtotal: number; discount: number; discountLabel: string; total: number; suffix: string }) {
  return (
    <dl className="space-y-1.5 text-sm">
      <div className="flex justify-between">
        <dt className="text-muted-foreground">Subtotal</dt>
        <dd>{formatCurrency(subtotal)}</dd>
      </div>
      {discount > 0 && (
        <div className="flex justify-between text-success">
          <dt>{discountLabel}</dt>
          <dd>-{formatCurrency(discount)}</dd>
        </div>
      )}
      <div className="flex justify-between pt-1 text-base font-semibold">
        <dt>Total</dt>
        <dd>
          {formatCurrency(total)}
          {suffix && <span className="text-xs font-normal text-muted-foreground">{suffix}</span>}
        </dd>
      </div>
    </dl>
  )
}

function PaymentFields({ method, onMethodChange, seed }: { method: PaymentMethod; onMethodChange: (method: PaymentMethod) => void; seed: string }) {
  return (
    <>
      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-medium">Forma de pagamento</legend>
        <RadioGroup value={method} onValueChange={(v) => onMethodChange(v as PaymentMethod)} className="grid gap-2 sm:grid-cols-3">
          {METHODS.map((m) => (
            <label
              key={m.value}
              className={cn(
                "flex cursor-pointer items-center gap-2 rounded-xl border p-3 text-sm transition-colors has-focus-visible:ring-2 has-focus-visible:ring-ring sm:flex-col sm:items-start",
                method === m.value && "border-primary bg-primary/5",
              )}
            >
              <RadioGroupItem value={m.value} className="sr-only" />
              <m.icon className={cn("size-5", method === m.value ? "text-primary" : "text-muted-foreground")} />
              <span>
                <span className="block font-medium">{m.label}</span>
                <span className="block text-xs text-muted-foreground">{m.description}</span>
              </span>
            </label>
          ))}
        </RadioGroup>
      </fieldset>

      {method === "pix" && <FakePix seed={seed} />}

      <p className="flex items-start gap-2 rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-4 shrink-0" />
        Ambiente de demonstração: nenhum pagamento real é processado e nenhum dado de cartão é solicitado. Em produção, esta etapa abre o checkout do provedor de
        pagamento.
      </p>
    </>
  )
}

function DoneStep({ description, href }: { description: string; href: string }) {
  const router = useRouter()
  const close = useUi((s) => s.closeCheckout)
  return (
    <div className="flex flex-col items-center gap-4 py-6 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-success/15 text-success">
        <CircleCheck className="size-8" />
      </span>
      <div className="space-y-1">
        <DialogTitle className="text-xl">Pagamento aprovado! 🎉</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </div>
      <Button
        className="w-full sm:w-auto"
        onClick={() => {
          close()
          router.push(href)
        }}
      >
        Começar a usar
      </Button>
    </div>
  )
}

/** Decorative QR placeholder (not a real Pix code). */
function FakePix({ seed }: { seed: string }) {
  const hue = hashToHue(seed)
  const cells = Array.from({ length: 121 }, (_, i) => {
    const x = i % 11
    const y = Math.floor(i / 11)
    const corner = (x < 3 && y < 3) || (x > 7 && y < 3) || (x < 3 && y > 7)
    return corner || ((i * 7 + hue) % 5 < 2 && (i * 13 + hue) % 3 !== 0)
  })
  return (
    <div className="flex items-center gap-4 rounded-xl border p-3">
      <div className="grid size-24 shrink-0 grid-cols-11 gap-px rounded-md bg-white p-1.5" aria-hidden>
        {cells.map((on, i) => (
          <span key={i} className={on ? "bg-black" : "bg-white"} />
        ))}
      </div>
      <div className="min-w-0 space-y-1 text-xs">
        <p className="font-medium">QR Code Pix (demonstração)</p>
        <p className="text-muted-foreground">Ao clicar em pagar, a aprovação é simulada na hora.</p>
        <code className="block truncate rounded bg-muted px-2 py-1 font-mono text-[11px]">00020126-HORADECODAR-DEMO-{hue}</code>
      </div>
    </div>
  )
}
