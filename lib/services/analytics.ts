import { canAccessVipArea, effectiveTier, monthlyValue, PAID_TIERS, PLAN_NAME } from "@/lib/access"
import { levelBucket } from "@/lib/gamification"
import { autoCloseAt, isPostClosed } from "@/lib/inactivity"
import { LEVEL_LABEL } from "@/lib/labels"
import { createRandom } from "@/lib/mock/helpers"
import type { ActivityType, Level, PaidTier } from "@/lib/mock/types"
import { format, subMonths } from "date-fns"
import { ptBR } from "date-fns/locale"
import { read, requireAdmin, simulateLatency } from "./client"
import { offerStatus } from "./billing"

/** Simulated audience outside the mocked users list, so KPIs look like a real school. */
const BASE_STUDENTS = 12_480
const BASE_SUBSCRIBERS: Record<PaidTier, number> = { pro: 1180, vip: 326, elite: 214 }
const DAY = 86_400_000

export interface Kpi {
  id: "students" | "active" | "subscribers" | "mrr" | "posts"
  label: string
  value: number
  format: "number" | "currency"
  /** % vs previous period */
  change: number
  /** last 12 points, oldest first */
  trend: number[]
  hint: string
}

export type AttentionTone = "critical" | "warning" | "info"

export interface AttentionItem {
  id: string
  tone: AttentionTone
  count: number
  title: string
  detail: string
  href: string
  action: string
}

export interface RecentActivity {
  id: string
  type: ActivityType
  actor: { name: string; username: string; avatar: string | null } | null
  message: string
  href?: string
  createdAt: string
}

export interface DashboardStats {
  kpis: Kpi[]
  attention: AttentionItem[]
  newStudentsByMonth: Array<{ month: string; alunos: number }>
  plans: { tiers: Array<{ tier: PaidTier; name: string; count: number; mrr: number }>; freeStudents: number; conversion: number }
  levels: Array<{ level: Level; label: string; value: number }>
  engagementByTopic: Array<{ topic: string; posts: number }>
  vip: { members: number; messagesToday: number; highlightsLive: number; waitingForLaunch: number; nextLaunch: { title: string; date: string; interest: number } | null }
  recent: RecentActivity[]
}

/** Smooth growth series ending at `last`, with a bit of noise. */
function series(random: () => number, last: number, growth: number) {
  return Array.from({ length: 12 }, (_, i) => {
    const factor = 1 - growth * ((11 - i) / 11)
    return Math.max(0, Math.round(last * factor * (0.97 + random() * 0.06)))
  }).map((v, i, arr) => (i === arr.length - 1 ? last : v))
}

export async function getDashboardStats(): Promise<DashboardStats> {
  await simulateLatency(500, 900)
  requireAdmin()
  const db = read()
  const now = Date.now()
  const random = createRandom(2026)

  /* ----------------------------- headline numbers ---------------------------- */
  const students = db.users.filter((u) => u.role === "student")
  const totalStudents = BASE_STUDENTS + students.length
  const activeToday = 1_840 + db.users.filter((u) => now - new Date(u.lastActiveAt).getTime() < DAY).length * 17
  const postsThisMonth = 1_120 + db.posts.filter((p) => now - new Date(p.createdAt).getTime() < 30 * DAY).length

  const paidUsers = students.filter((u) => effectiveTier(u, now) !== "free" && u.subscription)
  const tiers = PAID_TIERS.map((tier) => {
    const plan = db.plans.find((p) => p.id === tier)
    const real = paidUsers.filter((u) => u.subscription!.tier === tier)
    const count = BASE_SUBSCRIBERS[tier] + real.length
    const realMrr = real.reduce((sum, u) => (plan && u.subscription!.status === "active" ? sum + monthlyValue(plan, u.subscription!.cycle) : sum), 0)
    const mrr = Math.round(BASE_SUBSCRIBERS[tier] * (plan?.monthlyPrice ?? 0) * 0.92 + realMrr)
    return { tier, name: PLAN_NAME[tier], count, mrr }
  })
  const subscribers = tiers.reduce((s, t) => s + t.count, 0)
  const mrr = tiers.reduce((s, t) => s + t.mrr, 0)

  const kpis: Kpi[] = [
    { id: "students", label: "Alunos na comunidade", value: totalStudents, format: "number", change: 8.2, trend: series(random, totalStudents, 0.32), hint: "total de contas de aluno" },
    { id: "active", label: "Ativos hoje", value: activeToday, format: "number", change: 3.4, trend: series(random, activeToday, 0.18), hint: "entraram nas últimas 24h" },
    { id: "subscribers", label: "Assinantes pagos", value: subscribers, format: "number", change: 6.1, trend: series(random, subscribers, 0.4), hint: "Pro, VIP e Elite ativos" },
    { id: "mrr", label: "Receita recorrente (MRR)", value: mrr, format: "currency", change: 9.7, trend: series(random, mrr, 0.45), hint: "assinaturas por mês" },
    { id: "posts", label: "Posts no mês", value: postsThisMonth, format: "number", change: -2.1, trend: series(random, postsThisMonth, 0.1), hint: "discussões abertas em 30 dias" },
  ]

  /* ------------------------------- attention -------------------------------- */
  const attention: AttentionItem[] = []
  const pendingReports = db.reports.filter((r) => r.status === "pending").length
  if (pendingReports) {
    attention.push({
      id: "reports",
      tone: "critical",
      count: pendingReports,
      title: pendingReports === 1 ? "denúncia aguardando análise" : "denúncias aguardando análise",
      detail: "Conteúdo denunciado continua visível até alguém da moderação decidir.",
      href: "/admin/moderacao",
      action: "Moderar",
    })
  }
  const closingUnanswered = db.posts.filter((p) => p.status === "published" && !isPostClosed(p, now) && p.replies.length === 0 && autoCloseAt(p) - now < DAY).length
  if (closingUnanswered) {
    attention.push({
      id: "closing",
      tone: "warning",
      count: closingUnanswered,
      title: closingUnanswered === 1 ? "dúvida sem resposta encerra em 24h" : "dúvidas sem resposta encerram em 24h",
      detail: "Sem interação, elas fecham automaticamente. Uma resposta da equipe reinicia o prazo.",
      href: "/assuntos",
      action: "Responder",
    })
  }
  const endingOffers = db.upgradeOffers.filter((o) => offerStatus(o, now) === "ativa" && o.expiresAt && new Date(o.expiresAt).getTime() - now < 7 * DAY)
  if (endingOffers.length) {
    attention.push({
      id: "offers",
      tone: "warning",
      count: endingOffers.length,
      title: endingOffers.length === 1 ? "promoção de upgrade termina esta semana" : "promoções de upgrade terminam esta semana",
      detail: endingOffers.map((o) => o.title).join(" · "),
      href: "/admin/monetizacao",
      action: "Revisar",
    })
  }
  const closingChallenges = db.challenges.filter((c) => {
    const left = new Date(c.deadline).getTime() - now
    return left > 0 && left < 3 * DAY
  })
  if (closingChallenges.length) {
    attention.push({
      id: "challenges",
      tone: "info",
      count: closingChallenges.length,
      title: closingChallenges.length === 1 ? "desafio encerra em até 3 dias" : "desafios encerram em até 3 dias",
      detail: closingChallenges.map((c) => c.title).join(" · "),
      href: "/admin/desafios-eventos",
      action: "Ver desafios",
    })
  }
  const nextEvents = db.events.filter((e) => {
    const t = new Date(e.startsAt).getTime() - now
    return t > 0 && t < 7 * DAY
  })
  if (nextEvents.length) {
    attention.push({
      id: "events",
      tone: "info",
      count: nextEvents.length,
      title: nextEvents.length === 1 ? "evento nos próximos 7 dias" : "eventos nos próximos 7 dias",
      detail: nextEvents.map((e) => e.title).slice(0, 3).join(" · "),
      href: "/admin/desafios-eventos",
      action: "Agenda",
    })
  }

  /* ----------------------------- charts & lists ----------------------------- */
  const newStudentsByMonth = Array.from({ length: 12 }).map((_, index) => {
    const date = subMonths(new Date(now), 11 - index)
    return { month: format(date, "MMM", { locale: ptBR }).replace(".", ""), alunos: Math.round(380 + index * 42 + random() * 160 - 60) }
  })

  const counts: Record<Level, number> = { iniciante: 0, intermediario: 0, avancado: 0 }
  for (const user of db.users) counts[levelBucket(user.xp)] += 1
  const scale = totalStudents / db.users.length
  const levels = (Object.keys(counts) as Level[]).map((level) => ({ level, label: LEVEL_LABEL[level], value: Math.round(counts[level] * scale) }))

  const engagementByTopic = db.topics
    .filter((t) => t.status !== "archived")
    .map((topic) => ({ topic: topic.name, posts: db.posts.filter((p) => p.topicId === topic.id).length * 37 + Math.round(random() * 40) }))
    .sort((a, b) => b.posts - a.posts)
    .slice(0, 8)

  const liveHighlights = db.vipHighlights.filter((h) => h.active)
  const upcoming = liveHighlights
    .filter((h) => h.kind === "em-breve" && h.date && new Date(h.date).getTime() > now)
    .sort((a, b) => +new Date(a.date!) - +new Date(b.date!))
  const vipMembers = 540 + db.users.filter((u) => u.status === "active" && canAccessVipArea(u, now)).length

  const recent = [...db.activities]
    .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
    .slice(0, 6)
    .map((a) => {
      const actor = db.users.find((u) => u.id === a.actorId)
      return {
        id: a.id,
        type: a.type,
        actor: actor ? { name: actor.name, username: actor.username, avatar: actor.avatar } : null,
        message: a.message,
        href: a.href,
        createdAt: a.createdAt,
      }
    })

  return {
    kpis,
    attention,
    newStudentsByMonth,
    plans: { tiers, freeStudents: totalStudents - subscribers, conversion: Math.round((subscribers / totalStudents) * 1000) / 10 },
    levels,
    engagementByTopic,
    vip: {
      members: vipMembers,
      messagesToday: 37 + db.chatMessages.filter((m) => now - new Date(m.createdAt).getTime() < DAY).length,
      highlightsLive: liveHighlights.length,
      waitingForLaunch: upcoming.reduce((s, h) => s + h.baseInterest + h.interestedIds.length, 0),
      nextLaunch: upcoming[0] ? { title: upcoming[0].title, date: upcoming[0].date!, interest: upcoming[0].baseInterest + upcoming[0].interestedIds.length } : null,
    },
    recent,
  }
}
