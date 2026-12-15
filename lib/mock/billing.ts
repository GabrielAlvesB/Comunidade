import { between, createRandom, daysAgo, daysFromNow, pick, pickMany } from "./helpers"
import type { AccessCode, BillingCycle, CommunityEvent, ContentAccess, Order, PaidTier, PaymentMethod, Plan, Topic, UpgradeOffer, User } from "./types"
import { CURRENT_ADMIN_ID, CURRENT_STUDENT_ID } from "./users"

export function createPlans(): Plan[] {
  return [
    {
      id: "free",
      name: "Gratuito",
      tagline: "Para começar a codar com a comunidade.",
      monthlyPrice: 0,
      yearlyPrice: 0,
      purchaseDiscount: 0,
      highlighted: false,
      features: ["Assuntos abertos da comunidade", "Lives semanais ao vivo", "Ranking, XP e conquistas", "Certificados no perfil"],
    },
    {
      id: "pro",
      name: "Pro",
      tagline: "Para quem quer acelerar os estudos.",
      monthlyPrice: 29.9,
      yearlyPrice: 299,
      purchaseDiscount: 10,
      highlighted: true,
      features: [
        "Tudo do Gratuito",
        "Todos os desafios + conquistas sazonais",
        "Assuntos Pro (Next.js, Mobile e mais)",
        "Workshops ao vivo + gravações",
        "10% de desconto em compras avulsas",
        "Selo Pro no perfil",
      ],
    },
    {
      id: "vip",
      name: "VIP",
      tagline: "Comunidade de perto, com a equipe junto.",
      monthlyPrice: 49.9,
      yearlyPrice: 499,
      purchaseDiscount: 15,
      highlighted: false,
      features: [
        "Tudo do Pro",
        "Área VIP: chat exclusivo com membros e equipe",
        "Mentorias em grupo todo mês",
        "Desafios VIP",
        "15% de desconto em compras avulsas",
        "Selo VIP no perfil",
      ],
    },
    {
      id: "elite",
      name: "Elite",
      tagline: "Mentoria de perto para chegar à vaga.",
      monthlyPrice: 79.9,
      yearlyPrice: 799,
      purchaseDiscount: 20,
      highlighted: false,
      features: [
        "Tudo do VIP",
        "Área Elite: DevOps & Cloud avançado",
        "Simulações de entrevista técnica",
        "Desafios Elite com feedback de mentores",
        "20% de desconto em compras avulsas",
        "Selo Elite no perfil",
      ],
    },
  ]
}

/** Which seeded content is paid. Everything else stays free (challenges are always Pro+). */
const TOPIC_ACCESS: Record<string, ContentAccess> = {
  t_nextjs: { minPlan: "pro", price: 97 },
  t_mobile: { minPlan: "pro", price: null },
  t_devops: { minPlan: "elite", price: 147 },
  t_formacao: { minPlan: "free", price: 19.9, purchaseOnly: true },
}
const EVENT_ACCESS: Record<string, ContentAccess> = {
  e_workshop_docker: { minPlan: "pro", price: 39 },
  e_workshop_next: { minPlan: "pro", price: 39 },
  e_mentoria_carreira: { minPlan: "vip", price: 49 },
  e_mentoria_entrevista: { minPlan: "elite", price: 79 },
}

const DAY = 24 * 60 * 60 * 1000

/**
 * Applies paid access to seeded content and generates subscriptions, one-off
 * purchases and the order history (last 12 months).
 */
export function applyMonetization(now: number, data: { users: User[]; topics: Topic[]; events: CommunityEvent[]; plans: Plan[] }): Order[] {
  const random = createRandom(4242)
  const { users, topics, events, plans } = data

  for (const topic of topics) {
    const access = TOPIC_ACCESS[topic.id]
    if (!access) continue
    topic.access = access
    if (topic.status === "closed") topic.status = "open"
    // The demo student is not a member of paid topics, so paywalls show in the demo.
    if (topic.id !== "t_nextjs" && topic.id !== "t_mobile") topic.memberIds = topic.memberIds.filter((id) => id !== CURRENT_STUDENT_ID)
  }
  for (const event of events) {
    const access = EVENT_ACCESS[event.id]
    if (!access) continue
    event.access = access
    if (access.minPlan !== "pro") event.registeredIds = event.registeredIds.filter((id) => id !== CURRENT_STUDENT_ID)
  }

  const orders: Order[] = []
  const methods: PaymentMethod[] = ["pix", "pix", "cartao", "cartao", "cartao", "boleto"]
  let seq = 0
  const order = (o: Omit<Order, "id" | "status">) => orders.push({ ...o, id: `ord_${(++seq).toString().padStart(4, "0")}`, status: "paid" })

  const subscribe = (user: User, tier: PaidTier, cycle: BillingCycle, monthsActive: number, method: PaymentMethod, status: "active" | "canceled" = "active") => {
    const plan = plans.find((p) => p.id === tier)!
    const startedAt = now - monthsActive * 30 * DAY - between(random, 0, 20) * DAY
    if (cycle === "monthly") {
      for (let m = 0; m <= monthsActive; m++) {
        order({ userId: user.id, kind: "subscription", itemId: tier, description: `Plano ${plan.name} · mensal`, amount: plan.monthlyPrice, method, cycle, createdAt: new Date(startedAt + m * 30 * DAY).toISOString() })
      }
    } else {
      order({ userId: user.id, kind: "subscription", itemId: tier, description: `Plano ${plan.name} · anual`, amount: plan.yearlyPrice, method, cycle, createdAt: new Date(startedAt).toISOString() })
    }
    const lastCharge = cycle === "monthly" ? startedAt + monthsActive * 30 * DAY : startedAt
    const renewsAt = lastCharge + (cycle === "monthly" ? 30 : 365) * DAY
    user.subscription = {
      tier,
      cycle,
      startedAt: new Date(startedAt).toISOString(),
      renewsAt: new Date(Math.max(renewsAt, now + DAY * between(random, 2, 25))).toISOString(),
      status,
    }
  }

  // Subscriptions: ~50% of the other students subscribe.
  users.forEach((user, index) => {
    user.purchases = []
    user.grants = []
    user.subscription = null
    if (user.id === CURRENT_STUDENT_ID || user.id === CURRENT_ADMIN_ID || user.role === "admin" || user.status === "suspended") return
    const roll = random()
    if (roll > 0.5) return
    const tier: PaidTier = roll < 0.1 ? "elite" : roll < 0.24 ? "vip" : "pro"
    const cycle: BillingCycle = random() < 0.3 ? "yearly" : "monthly"
    subscribe(user, tier, cycle, between(random, 1, 11), pick(random, methods), index % 9 === 0 ? "canceled" : "active")
  })

  // One-off purchases by free users.
  const paidItems = [
    ...events.filter((e) => e.access?.price).map((e) => ({ kind: "event" as const, item: e, price: e.access!.price!, title: e.title })),
    ...topics.filter((t) => t.access?.price).map((t) => ({ kind: "topic" as const, item: t, price: t.access!.price!, title: t.name })),
  ]
  const freeStudents = users.filter((u) => !u.subscription && u.role === "student" && u.status === "active" && u.id !== CURRENT_STUDENT_ID)
  for (const user of freeStudents) {
    const count = between(random, 0, 2)
    for (let i = 0; i < count; i++) {
      const p = pick(random, paidItems)
      if (user.purchases!.includes(p.item.id)) continue
      user.purchases!.push(p.item.id)
      if (p.kind === "topic" && !p.item.memberIds.includes(user.id)) p.item.memberIds.push(user.id)
      order({ userId: user.id, kind: p.kind, itemId: p.item.id, description: p.title, amount: p.price, method: pick(random, methods), createdAt: daysAgo(now, between(random, 1, 300)) })
    }
  }

  // Demo student: Pro for 2 months (so the subscribe button is gone and upgrades go through promotions).
  const student = users.find((u) => u.id === CURRENT_STUDENT_ID)
  if (student) subscribe(student, "pro", "monthly", 2, "pix")

  // A refunded order, to show the status in the admin.
  if (orders.length > 3) orders[2].status = "refunded"

  return orders.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
}

/** Upgrade promotions (only admins create them; shown as banners in the VIP area). */
export function createUpgradeOffers(now: number, users: User[]): UpgradeOffer[] {
  const random = createRandom(77)
  const subscribers = users.filter((u) => u.subscription && u.id !== CURRENT_STUDENT_ID).map((u) => u.id)
  return [
    {
      id: "up_elite_natal",
      title: "Elite pela metade do preço",
      description: "Promoção de fim de ano: quem é Pro ou VIP sobe para o Elite com 50% de desconto na primeira cobrança.",
      targetTier: "elite",
      percentOff: 50,
      eligibleTiers: ["pro", "vip"],
      expiresAt: daysFromNow(now, 20),
      maxRedemptions: 200,
      redeemedBy: pickMany(random, subscribers, 4),
      active: true,
      createdAt: daysAgo(now, 5),
    },
    {
      id: "up_vip_convite",
      title: "Convite para o VIP",
      description: "Entre no chat com os membros e a equipe: o VIP sai com 30% de desconto na primeira cobrança.",
      targetTier: "vip",
      percentOff: 30,
      eligibleTiers: ["pro"],
      expiresAt: daysFromNow(now, 45),
      maxRedemptions: null,
      redeemedBy: pickMany(random, subscribers, 2),
      active: true,
      createdAt: daysAgo(now, 12),
    },
    {
      id: "up_black_friday",
      title: "Black Friday Elite",
      description: "Black Friday 2026: Elite com 60% de desconto (encerrada).",
      targetTier: "elite",
      percentOff: 60,
      eligibleTiers: ["pro", "vip"],
      expiresAt: daysAgo(now, 18),
      maxRedemptions: 300,
      redeemedBy: pickMany(random, subscribers, 6),
      active: false,
      createdAt: daysAgo(now, 40),
    },
  ]
}

/** Access codes of the course launch topic (early access without payment). */
export function createAccessCodes(now: number, users: User[]): AccessCode[] {
  const random = createRandom(31)
  const others = users.filter((u) => u.role === "student" && u.id !== CURRENT_STUDENT_ID).map((u) => u.id)
  return [
    {
      id: "ac_1",
      code: "FULLSTACK-BETA",
      topicId: "t_formacao",
      maxUses: 50,
      redeemedBy: pickMany(random, others, 7),
      expiresAt: daysFromNow(now, 30),
      active: true,
      note: "Alunos da turma beta",
      createdAt: daysAgo(now, 6),
    },
    {
      id: "ac_2",
      code: "FULL-7K2P-QX9M",
      topicId: "t_formacao",
      maxUses: 1,
      redeemedBy: [],
      expiresAt: null,
      active: true,
      note: "Sorteio da live",
      createdAt: daysAgo(now, 2),
    },
  ]
}
