import { checkAccess, effectiveTier, monthlyValue, PAID_TIERS, PLAN_NAME, PLAN_RANK, type PaidItem } from "@/lib/access"
import type { BillingCycle, Order, PaidItemKind, PaidTier, PaymentMethod, Plan, PlanTier, UpgradeOffer, User } from "@/lib/mock/types"
import type { DbState } from "@/lib/store/db-store"
import { createId } from "@/lib/utils"
import { findUserDraft, nowIso, pushActivity, pushAudit, read, requireAdmin, requireCurrentUser, ServiceError, simulateLatency, write } from "./client"
import { emptyReward, evaluateBadgesDraft, type Reward } from "./gamification"

/**
 * Billing (subscriptions + one-off purchases). Payments are simulated: in
 * production these functions would create a checkout session on a payment
 * provider (Stripe, Mercado Pago, Pagar.me, Asaas...) and the subscription/
 * order rows would be written by its webhook, never by the client.
 */

const DAY = 24 * 60 * 60 * 1000
export const METHOD_LABEL: Record<PaymentMethod, string> = { pix: "Pix", cartao: "Cartão de crédito", boleto: "Boleto" }
export const KIND_LABEL: Record<Order["kind"], string> = { subscription: "Assinatura", topic: "Assunto", event: "Evento", challenge: "Desafio" }

export type PlanInput = Pick<Plan, "tagline" | "monthlyPrice" | "yearlyPrice" | "purchaseDiscount" | "features" | "highlighted">

function findItem(draft: DbState, kind: PaidItemKind, id: string): PaidItem {
  const item =
    kind === "topic" ? draft.topics.find((t) => t.id === id) : kind === "event" ? draft.events.find((e) => e.id === id) : draft.challenges.find((c) => c.id === id)
  if (!item) throw new ServiceError("Conteúdo não encontrado.")
  return item
}

const itemTitle = (item: PaidItem) => ("name" in item ? item.name : item.title)
const itemHref = (kind: PaidItemKind, item: PaidItem) => (kind === "topic" && "slug" in item ? `/assuntos/${item.slug}` : kind === "event" ? "/eventos" : "/desafios")

function notifyUser(draft: DbState, userId: string, title: string, body: string, href?: string) {
  draft.notifications.unshift({ id: createId("n"), type: "system", title, body, href, target: { kind: "user", userId }, readBy: [], createdAt: nowIso() })
}

function pushOrder(draft: DbState, order: Omit<Order, "id" | "createdAt" | "status">) {
  const created: Order = { ...order, id: createId("ord"), status: "paid", createdAt: nowIso() }
  draft.orders.unshift(created)
  return created
}

/* --------------------------------- Student -------------------------------- */

export async function listPlans(): Promise<Plan[]> {
  await simulateLatency(150, 350)
  return read().plans
}

export interface PurchasedItem {
  kind: PaidItemKind
  id: string
  title: string
  href: string
  /** bought or unlocked with an access code */
  via: "purchase" | "code"
}

export interface MyBilling {
  user: User
  tier: PlanTier
  plan: Plan | undefined
  orders: Order[]
  purchases: PurchasedItem[]
}

export async function getMyBilling(): Promise<MyBilling> {
  await simulateLatency()
  const db = read()
  const user = requireCurrentUser()
  const tier = effectiveTier(user)
  const toItem = (id: string, via: PurchasedItem["via"]): PurchasedItem[] => {
    const topic = db.topics.find((t) => t.id === id)
    if (topic) return [{ kind: "topic", id, title: topic.name, href: `/assuntos/${topic.slug}`, via }]
    const event = db.events.find((e) => e.id === id)
    if (event) return [{ kind: "event", id, title: event.title, href: "/eventos", via }]
    const challenge = db.challenges.find((c) => c.id === id)
    if (challenge) return [{ kind: "challenge", id, title: challenge.title, href: "/desafios", via }]
    return []
  }
  const purchases = [...(user.purchases ?? []).flatMap((id) => toItem(id, "purchase")), ...(user.grants ?? []).flatMap((id) => toItem(id, "code"))]
  return { user, tier, plan: db.plans.find((p) => p.id === tier), orders: db.orders.filter((o) => o.userId === user.id), purchases }
}

export async function subscribe(tier: PaidTier, cycle: BillingCycle, method: PaymentMethod): Promise<Order> {
  await simulateLatency(900, 1500)
  const user = requireCurrentUser()
  if (user.role === "admin") throw new ServiceError("Admins já têm acesso total à plataforma.")
  let created!: Order
  write((draft) => {
    const plan = draft.plans.find((p) => p.id === tier)
    if (!plan) throw new ServiceError("Plano não encontrado.")
    const target = findUserDraft(draft, user.id)
    const current = target.subscription
    // Subscribers only change plan through an upgrade promotion (see redeemOffer).
    const currentTier = effectiveTier(target)
    if (currentTier !== "free" && currentTier !== tier) throw new ServiceError("Quem já assina só muda de plano pelas promoções da equipe, divulgadas na Área VIP.")
    if (current && current.tier === tier && current.cycle === cycle && current.status === "active") throw new ServiceError(`Você já assina o plano ${plan.name}.`)
    const amount = cycle === "monthly" ? plan.monthlyPrice : plan.yearlyPrice
    created = pushOrder(draft, {
      userId: user.id,
      kind: "subscription",
      itemId: tier,
      description: `Plano ${plan.name} · ${cycle === "monthly" ? "mensal" : "anual"}`,
      amount,
      method,
      cycle,
    })
    const now = Date.now()
    target.subscription = {
      tier,
      cycle,
      startedAt: current?.startedAt ?? new Date(now).toISOString(),
      renewsAt: new Date(now + (cycle === "monthly" ? 30 : 365) * DAY).toISOString(),
      status: "active",
    }
    notifyUser(draft, user.id, `Bem-vindo(a) ao plano ${plan.name}! 💜`, "Seu acesso já está liberado. Aproveite os conteúdos exclusivos.", "/assinatura")
    pushActivity(draft, { type: "badge", actorId: user.id, message: `agora é membro ${plan.name} 💜`, href: "/planos" })
  })
  return created
}

export async function cancelSubscription() {
  await simulateLatency()
  const user = requireCurrentUser()
  write((draft) => {
    const target = findUserDraft(draft, user.id)
    if (!target.subscription || target.subscription.status === "canceled") throw new ServiceError("Você não tem uma assinatura ativa.")
    target.subscription.status = "canceled"
    notifyUser(draft, user.id, "Assinatura cancelada", "Você mantém o acesso até o fim do período já pago.", "/assinatura")
  })
}

export async function resumeSubscription() {
  await simulateLatency()
  const user = requireCurrentUser()
  write((draft) => {
    const target = findUserDraft(draft, user.id)
    if (!target.subscription) throw new ServiceError("Nenhuma assinatura para reativar.")
    if (new Date(target.subscription.renewsAt).getTime() < Date.now()) throw new ServiceError("O período terminou. Assine novamente pela página de planos.")
    target.subscription.status = "active"
  })
}

/** One-off purchase of a paid topic/event/challenge. Also enrolls the user. */
export async function purchaseItem(kind: PaidItemKind, itemId: string, method: PaymentMethod): Promise<Reward> {
  await simulateLatency(900, 1500)
  const user = requireCurrentUser()
  const reward = emptyReward()
  write((draft) => {
    const item = findItem(draft, kind, itemId)
    const target = findUserDraft(draft, user.id)
    const access = checkAccess(target, kind, item, draft.plans)
    if (access.allowed) throw new ServiceError("Você já tem acesso a este conteúdo.")
    if (access.price == null) throw new ServiceError(`Disponível apenas para assinantes ${PLAN_NAME[access.required]} ou superior.`)
    pushOrder(draft, { userId: user.id, kind, itemId, description: itemTitle(item), amount: access.price, method })
    target.purchases = [...(target.purchases ?? []), itemId]
    if (kind === "topic" && "memberIds" in item && !item.memberIds.includes(user.id)) item.memberIds.push(user.id)
    if (kind === "event" && "registeredIds" in item && !item.registeredIds.includes(user.id)) item.registeredIds.push(user.id)
    if (kind === "challenge" && "joinedIds" in item && !item.joinedIds.includes(user.id)) item.joinedIds.push(user.id)
    notifyUser(draft, user.id, "Compra confirmada ✅", `Seu acesso a “${itemTitle(item)}” está liberado.`, itemHref(kind, item))
    if (kind === "topic") evaluateBadgesDraft(draft, user.id, reward)
  })
  return reward
}

/* --------------------------- Upgrade promotions --------------------------- */
/*
 * Subscribers never change plan directly. An admin publishes an upgrade
 * promotion (target plan, % off, who can use it, validity); it shows up as a
 * banner inside the VIP area for the eligible subscribers, who take it with
 * one click. No code is involved.
 */

export type OfferStatus = "ativa" | "pausada" | "encerrada" | "esgotada"

export function offerStatus(offer: UpgradeOffer, now: number = Date.now()): OfferStatus {
  if (!offer.active) return "pausada"
  if (offer.expiresAt && new Date(offer.expiresAt).getTime() < now) return "encerrada"
  if (offer.maxRedemptions != null && offer.redeemedBy.length >= offer.maxRedemptions) return "esgotada"
  return "ativa"
}

export interface OfferQuote {
  offer: UpgradeOffer
  plan: Plan
  fromTier: PlanTier
  cycle: BillingCycle
  subtotal: number
  discount: number
  total: number
}

function quoteOffer(db: { upgradeOffers: UpgradeOffer[]; plans: Plan[] }, user: User, offerId: string): OfferQuote {
  if (user.role === "admin") throw new ServiceError("Admins já têm acesso total à plataforma.")
  const offer = db.upgradeOffers.find((o) => o.id === offerId)
  if (!offer) throw new ServiceError("Promoção não encontrada.")
  const status = offerStatus(offer)
  if (status === "pausada") throw new ServiceError("Esta promoção foi pausada pela equipe.")
  if (status === "encerrada") throw new ServiceError("Esta promoção já terminou.")
  if (status === "esgotada") throw new ServiceError("As vagas desta promoção acabaram.")
  if (offer.redeemedBy.includes(user.id)) throw new ServiceError("Você já aproveitou esta promoção.")
  const fromTier = effectiveTier(user)
  if (fromTier === "free") throw new ServiceError("Promoções de upgrade são para quem já assina. Assine um plano em Planos.")
  if (PLAN_RANK[offer.targetTier] <= PLAN_RANK[fromTier]) throw new ServiceError(`Você já tem o plano ${PLAN_NAME[fromTier]}, que é igual ou superior ao desta promoção.`)
  if (!offer.eligibleTiers.includes(fromTier)) {
    throw new ServiceError(`Esta promoção é só para assinantes ${offer.eligibleTiers.map((t) => PLAN_NAME[t]).join(" ou ")}.`)
  }
  const plan = db.plans.find((p) => p.id === offer.targetTier)
  if (!plan) throw new ServiceError("Plano da promoção não encontrado.")
  const cycle: BillingCycle = user.subscription?.cycle ?? "monthly"
  const subtotal = cycle === "monthly" ? plan.monthlyPrice : plan.yearlyPrice
  const discount = Math.round(subtotal * (offer.percentOff / 100) * 100) / 100
  return { offer, plan, fromTier, cycle, subtotal, discount, total: Math.max(0, Math.round((subtotal - discount) * 100) / 100) }
}

/** Promotions the current user can take right now (the VIP area banners). */
export async function listMyOffers(): Promise<OfferQuote[]> {
  await simulateLatency(150, 300)
  const db = read()
  const user = requireCurrentUser()
  return db.upgradeOffers
    .flatMap((o) => {
      try {
        return [quoteOffer(db, user, o.id)]
      } catch {
        return []
      }
    })
    .sort((a, b) => PLAN_RANK[b.plan.id] - PLAN_RANK[a.plan.id] || b.offer.percentOff - a.offer.percentOff)
}

/** Price of a promotion for the current user (re-checks eligibility). */
export async function getOfferQuote(offerId: string): Promise<OfferQuote> {
  await simulateLatency(200, 400)
  return quoteOffer(read(), requireCurrentUser(), offerId)
}

/** Takes an upgrade promotion: charges the discounted first payment and switches the plan. */
export async function redeemOffer(offerId: string, method: PaymentMethod): Promise<Order> {
  await simulateLatency(900, 1500)
  const user = requireCurrentUser()
  let created!: Order
  write((draft) => {
    const target = findUserDraft(draft, user.id)
    const quote = quoteOffer(draft, target, offerId)
    const offer = draft.upgradeOffers.find((o) => o.id === offerId)!
    created = pushOrder(draft, {
      userId: user.id,
      kind: "subscription",
      itemId: quote.plan.id,
      description: `Upgrade para o ${quote.plan.name} · ${quote.cycle === "monthly" ? "mensal" : "anual"} · promoção “${offer.title}”`,
      amount: quote.total,
      method,
      cycle: quote.cycle,
    })
    offer.redeemedBy.push(user.id)
    target.subscription = {
      tier: offer.targetTier,
      cycle: quote.cycle,
      startedAt: target.subscription?.startedAt ?? nowIso(),
      renewsAt: new Date(Date.now() + (quote.cycle === "monthly" ? 30 : 365) * DAY).toISOString(),
      status: "active",
    }
    notifyUser(draft, user.id, `Upgrade para o ${quote.plan.name} confirmado! 🚀`, `Promoção “${offer.title}” aplicada. Seus novos benefícios já estão liberados.`, "/assinatura")
    pushActivity(draft, { type: "badge", actorId: user.id, message: `agora é membro ${quote.plan.name} 💜`, href: "/planos" })
  })
  return created
}

export type OfferInput = Pick<UpgradeOffer, "title" | "description" | "targetTier" | "percentOff" | "eligibleTiers" | "expiresAt" | "maxRedemptions" | "active">

export async function listOffers(): Promise<UpgradeOffer[]> {
  await simulateLatency()
  requireAdmin()
  return [...read().upgradeOffers].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
}

export async function saveOffer(input: OfferInput, id?: string) {
  await simulateLatency()
  const admin = requireAdmin()
  const title = input.title.trim()
  if (title.length < 4) throw new ServiceError("Dê um título para o banner (mínimo de 4 caracteres).")
  if (input.percentOff < 0 || input.percentOff > 100) throw new ServiceError("O desconto deve ficar entre 0% e 100%.")
  if (input.eligibleTiers.length === 0) throw new ServiceError("Escolha pelo menos um plano que verá a promoção.")
  if (input.eligibleTiers.some((t) => PLAN_RANK[t] >= PLAN_RANK[input.targetTier])) throw new ServiceError("Só planos abaixo do plano da promoção podem usá-la.")
  write((draft) => {
    if (id) {
      const offer = draft.upgradeOffers.find((o) => o.id === id)
      if (!offer) throw new ServiceError("Promoção não encontrada.")
      Object.assign(offer, input, { title })
    } else {
      draft.upgradeOffers.unshift({ ...input, title, id: createId("up"), redeemedBy: [], createdAt: nowIso() })
    }
    pushAudit(draft, {
      actorId: admin.id,
      action: id ? "Editou promoção de upgrade" : "Criou promoção de upgrade",
      entity: "financeiro",
      details: `${title} · ${PLAN_NAME[input.targetTier]} -${input.percentOff}%`,
    })
  })
}

export async function deleteOffer(id: string) {
  await simulateLatency()
  const admin = requireAdmin()
  write((draft) => {
    const offer = draft.upgradeOffers.find((o) => o.id === id)
    if (!offer) return
    draft.upgradeOffers = draft.upgradeOffers.filter((o) => o.id !== id)
    pushAudit(draft, { actorId: admin.id, action: "Excluiu promoção de upgrade", entity: "financeiro", details: offer.title })
  })
}

/* ---------------------------------- Admin --------------------------------- */

export interface OrderRow {
  order: Order
  user: User | undefined
}

export async function listOrders(): Promise<OrderRow[]> {
  await simulateLatency()
  const db = read()
  return db.orders.map((order) => ({ order, user: db.users.find((u) => u.id === order.userId) }))
}

export async function refundOrder(orderId: string) {
  await simulateLatency()
  const admin = requireAdmin()
  write((draft) => {
    const order = draft.orders.find((o) => o.id === orderId)
    if (!order) throw new ServiceError("Pedido não encontrado.")
    if (order.status === "refunded") throw new ServiceError("Este pedido já foi estornado.")
    order.status = "refunded"
    const user = draft.users.find((u) => u.id === order.userId)
    if (user) {
      if (order.kind === "subscription") {
        const latest = draft.orders.find((o) => o.userId === user.id && o.kind === "subscription" && o.status === "paid")
        if (!latest && user.subscription) user.subscription = null
      } else {
        user.purchases = (user.purchases ?? []).filter((id) => id !== order.itemId)
      }
      notifyUser(draft, user.id, "Pedido estornado", `O valor de “${order.description}” será devolvido em até 7 dias úteis.`, "/assinatura")
    }
    pushAudit(draft, { actorId: admin.id, action: "Estornou pedido", entity: "financeiro", details: `${order.description} · ${user?.name ?? order.userId}` })
  })
}

export async function updatePlan(id: PlanTier, input: PlanInput) {
  await simulateLatency()
  const admin = requireAdmin()
  write((draft) => {
    const plan = draft.plans.find((p) => p.id === id)
    if (!plan) throw new ServiceError("Plano não encontrado.")
    Object.assign(plan, input)
    if (input.highlighted) draft.plans.forEach((p) => (p.highlighted = p.id === id))
    pushAudit(draft, { actorId: admin.id, action: "Editou plano", entity: "financeiro", details: plan.name })
  })
}

/** Courtesy plan granted by an admin (no charge). */
export async function setUserPlan(userIds: string[], tier: PlanTier) {
  await simulateLatency()
  const admin = requireAdmin()
  write((draft) => {
    for (const id of userIds) {
      const user = findUserDraft(draft, id)
      if (tier === "free") user.subscription = null
      else user.subscription = { tier, cycle: "monthly", startedAt: nowIso(), renewsAt: new Date(Date.now() + 30 * DAY).toISOString(), status: "active" }
      if (tier !== "free") notifyUser(draft, id, `Você ganhou o plano ${PLAN_NAME[tier]} 🎁`, "Cortesia da equipe Hora de Codar por 30 dias.", "/assinatura")
    }
    pushAudit(draft, { actorId: admin.id, action: `Plano: ${PLAN_NAME[tier]}`, entity: "financeiro", details: `${userIds.length} usuário(s)` })
  })
}

/* -------------------------------- Analytics ------------------------------- */

/** Simulated audience on top of the seeded users, so numbers look like a real school. */
const BASE_SUBSCRIBERS: Record<PaidTier, number> = { pro: 1180, vip: 326, elite: 214 }
const MONTH_LABELS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"]

export interface RevenueStats {
  mrr: number
  activeSubscribers: number
  arpu: number
  oneOffRevenue30d: number
  churnRate: number
  subscribersByPlan: { plan: PlanTier; name: string; count: number }[]
  revenueByMonth: { month: string; subscriptions: number; oneOff: number }[]
  topItems: { title: string; kind: Order["kind"]; revenue: number; sales: number }[]
}

export async function getRevenueStats(): Promise<RevenueStats> {
  await simulateLatency()
  const db = read()
  const now = Date.now()
  const plans = db.plans
  const subs = db.users.filter((u) => u.role === "student" && effectiveTier(u, now) !== "free" && u.subscription)
  const count = (tier: PaidTier) => BASE_SUBSCRIBERS[tier] + subs.filter((u) => u.subscription!.tier === tier).length
  const subscribersByPlan = PAID_TIERS.map((tier) => ({ plan: tier, name: PLAN_NAME[tier], count: count(tier) }))
  const realMrr = subs.reduce((sum, u) => {
    const plan = plans.find((p) => p.id === u.subscription!.tier)
    return plan && u.subscription!.status === "active" ? sum + monthlyValue(plan, u.subscription!.cycle) : sum
  }, 0)
  const baseMrr = PAID_TIERS.reduce((sum, tier) => sum + BASE_SUBSCRIBERS[tier] * (plans.find((p) => p.id === tier)?.monthlyPrice ?? 0) * 0.92, 0)
  const mrr = Math.round(baseMrr + realMrr)
  const activeSubscribers = subscribersByPlan.reduce((s, p) => s + p.count, 0)
  const paid = db.orders.filter((o) => o.status === "paid")

  // Monthly revenue: simulated growth curve + real orders of each month.
  const current = new Date(now)
  const revenueByMonth = Array.from({ length: 12 }, (_, i) => {
    const date = new Date(current.getFullYear(), current.getMonth() - 11 + i, 1)
    const next = new Date(date.getFullYear(), date.getMonth() + 1, 1)
    const inMonth = paid.filter((o) => {
      const t = new Date(o.createdAt).getTime()
      return t >= date.getTime() && t < next.getTime()
    })
    const growth = 0.55 + (i / 11) * 0.45
    return {
      month: MONTH_LABELS[date.getMonth()],
      subscriptions: Math.round(baseMrr * growth + inMonth.filter((o) => o.kind === "subscription").reduce((s, o) => s + o.amount, 0)),
      oneOff: Math.round(3800 * growth + (i % 3) * 420 + inMonth.filter((o) => o.kind !== "subscription").reduce((s, o) => s + o.amount, 0)),
    }
  })

  const byItem = new Map<string, { title: string; kind: Order["kind"]; revenue: number; sales: number }>()
  for (const o of paid.filter((o) => o.kind !== "subscription")) {
    const entry = byItem.get(o.itemId) ?? { title: o.description, kind: o.kind, revenue: 0, sales: 0 }
    entry.revenue += o.amount
    entry.sales += 1
    byItem.set(o.itemId, entry)
  }

  const canceled = db.users.filter((u) => u.subscription?.status === "canceled").length
  return {
    mrr,
    activeSubscribers,
    arpu: activeSubscribers ? mrr / activeSubscribers : 0,
    oneOffRevenue30d: revenueByMonth[11].oneOff,
    churnRate: Math.round(((canceled + 31) / activeSubscribers) * 1000) / 10,
    subscribersByPlan,
    revenueByMonth,
    topItems: [...byItem.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 5),
  }
}
