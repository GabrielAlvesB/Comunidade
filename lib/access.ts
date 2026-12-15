import type { Challenge, CommunityEvent, ContentAccess, PaidItemKind, PaidTier, Plan, PlanTier, Topic, User } from "@/lib/mock/types"

/**
 * Access rules for paid content. Pure functions: the same logic runs in the
 * services (enforcement) and in the UI (badges, paywalls, buttons).
 */

export const PLAN_RANK: Record<PlanTier, number> = { free: 0, pro: 1, vip: 2, elite: 3 }
export const PLAN_NAME: Record<PlanTier, string> = { free: "Gratuito", pro: "Pro", vip: "VIP", elite: "Elite" }
export const PLAN_TIERS: PlanTier[] = ["free", "pro", "vip", "elite"]
export const PAID_TIERS: PaidTier[] = ["pro", "vip", "elite"]

export const FREE_ACCESS: ContentAccess = { minPlan: "free", price: null }

/** Challenges are a subscriber benefit: at least Pro, never sold separately. */
export const CHALLENGE_MIN_PLAN: PaidTier = "pro"
/** The VIP area (members chat) is for VIP and Elite subscribers. */
export const VIP_AREA_MIN_PLAN: PaidTier = "vip"

export type PaidItem = Topic | CommunityEvent | Challenge

export const getAccess = (item: { access?: ContentAccess }): ContentAccess => item.access ?? FREE_ACCESS

/** Access rules actually applied to an item of a given kind. */
export function resolveAccess(kind: PaidItemKind, item: { access?: ContentAccess }): ContentAccess {
  const access = getAccess(item)
  if (kind === "challenge") {
    const minPlan = PLAN_RANK[access.minPlan] < PLAN_RANK[CHALLENGE_MIN_PLAN] ? CHALLENGE_MIN_PLAN : access.minPlan
    return { minPlan, price: null }
  }
  if (access.purchaseOnly && access.price != null) return { minPlan: "free", price: access.price, purchaseOnly: true }
  return { minPlan: access.minPlan, price: access.minPlan === "free" ? null : access.price }
}

export const isPaid = (item: { access?: ContentAccess }) => {
  const access = getAccess(item)
  return access.minPlan !== "free" || Boolean(access.purchaseOnly)
}

/** The plan the user effectively has right now. Admins have full access. */
export function effectiveTier(user: User | null | undefined, now: number = Date.now()): PlanTier {
  if (!user) return "free"
  if (user.role === "admin") return "elite"
  const sub = user.subscription
  if (!sub) return "free"
  if (sub.status === "active" || new Date(sub.renewsAt).getTime() > now) return sub.tier
  return "free"
}

/** Plan shown publicly (profile badge). Admins' full access is not a plan. */
export const publicTier = (user: User | null | undefined, now?: number): PlanTier => (user?.role === "admin" ? "free" : effectiveTier(user, now))

export const hasPlan = (user: User | null | undefined, tier: PlanTier, now?: number) => PLAN_RANK[effectiveTier(user, now)] >= PLAN_RANK[tier]

export const canAccessVipArea = (user: User | null | undefined, now?: number) => user?.role === "admin" || hasPlan(user, VIP_AREA_MIN_PLAN, now)

/**
 * Only free users subscribe directly. Subscribers change plan exclusively with
 * an upgrade promotion created by an admin (banner in the VIP area).
 */
export const canSubscribeDirectly = (user: User | null | undefined, now?: number) => user?.role !== "admin" && effectiveTier(user, now) === "free"

/**
 * Topics are an ongoing area: membership alone does not grant access (it would
 * survive a canceled plan), only moderators keep it. Events are one-time:
 * whoever already registered keeps their seat. Challenges require the plan.
 */
function isEnrolled(user: User, kind: PaidItemKind, item: PaidItem) {
  if (kind === "topic") return (item as Topic).moderatorIds.includes(user.id)
  if (kind === "event") return (item as CommunityEvent).registeredIds.includes(user.id)
  return false
}

export type AccessVia = "free" | "plan" | "purchase" | "code" | "enrolled" | "admin"

export interface AccessResult {
  allowed: boolean
  via: AccessVia | null
  /** plan that unlocks the content ("free" for purchase-only content) */
  required: PlanTier
  /** sold only individually (no plan includes it) */
  purchaseOnly: boolean
  /** one-off price for this user (after plan discount), null when not sold separately */
  price: number | null
  basePrice: number | null
}

export function checkAccess(user: User | null | undefined, kind: PaidItemKind, item: PaidItem, plans: Plan[], now?: number): AccessResult {
  const access = resolveAccess(kind, item)
  const purchaseOnly = Boolean(access.purchaseOnly)
  const tier = effectiveTier(user, now)
  const discount = purchaseOnly ? 0 : (plans.find((p) => p.id === tier)?.purchaseDiscount ?? 0)
  const price = access.price == null ? null : Math.round(access.price * (1 - discount / 100) * 100) / 100
  const base = { required: access.minPlan, purchaseOnly, price, basePrice: access.price }

  if (!purchaseOnly && access.minPlan === "free") return { ...base, allowed: true, via: "free" }
  if (user?.role === "admin") return { ...base, allowed: true, via: "admin" }
  if (!purchaseOnly && PLAN_RANK[tier] >= PLAN_RANK[access.minPlan]) return { ...base, allowed: true, via: "plan" }
  if (user?.purchases?.includes(item.id)) return { ...base, allowed: true, via: "purchase" }
  if (user?.grants?.includes(item.id)) return { ...base, allowed: true, via: "code" }
  if (user && isEnrolled(user, kind, item)) return { ...base, allowed: true, via: "enrolled" }
  return { ...base, allowed: false, via: null }
}

export const yearlySavingPercent = (plan: Plan) =>
  plan.monthlyPrice > 0 ? Math.round((1 - plan.yearlyPrice / (plan.monthlyPrice * 12)) * 100) : 0

/** Monthly-equivalent revenue of a subscription (for MRR). */
export const monthlyValue = (plan: Plan, cycle: "monthly" | "yearly") => (cycle === "monthly" ? plan.monthlyPrice : plan.yearlyPrice / 12)
