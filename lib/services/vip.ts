import { canAccessVipArea, effectiveTier } from "@/lib/access"
import type { VipAudience, VipHighlight } from "@/lib/mock/types"
import { createId } from "@/lib/utils"
import { assertVipArea } from "./access-guard"
import { nowIso, pushAudit, read, requireAdmin, requireCurrentUser, ServiceError, simulateLatency, write } from "./client"

/**
 * VIP area home: the exclusive showcase (news, launches, events and content)
 * published by admins for each plan, plus the member's own card.
 */

export type VipViewer = VipAudience | "admin"
/** What an admin previews: everything, or exactly what one plan sees. */
export type VipPreview = "all" | VipAudience

export interface HighlightView {
  highlight: VipHighlight
  interested: boolean
  interestCount: number
}

export interface VipHome {
  viewer: VipViewer
  /** member since (start of the current subscription) */
  memberSince: string | null
  memberNumber: string
  highlights: HighlightView[]
  stats: { members: number; online: number; messagesToday: number; upcoming: number }
}

const DAY = 86_400_000

function memberNumber(id: string) {
  let hash = 0
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return `#${String(1000 + (hash % 9000)).padStart(4, "0")}`
}

const sortHighlights = (a: VipHighlight, b: VipHighlight) => {
  if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
  return +new Date(b.createdAt) - +new Date(a.createdAt)
}

const toView = (h: VipHighlight, userId: string): HighlightView => ({
  highlight: h,
  interested: h.interestedIds.includes(userId),
  interestCount: h.baseInterest + h.interestedIds.length,
})

export async function getVipHome(preview: VipPreview = "all"): Promise<VipHome> {
  await simulateLatency(250, 500)
  const user = requireCurrentUser()
  assertVipArea(user)
  const db = read()
  const now = Date.now()
  const isAdmin = user.role === "admin"
  const tier = effectiveTier(user, now)
  const viewer: VipViewer = isAdmin ? "admin" : tier === "elite" ? "elite" : "vip"
  const sees = (h: VipHighlight) => {
    if (isAdmin) return preview === "all" || h.audience.includes(preview)
    return h.audience.includes(viewer as VipAudience)
  }
  const highlights = db.vipHighlights.filter((h) => h.active && sees(h)).sort(sortHighlights)
  const members = db.users.filter((u) => u.status === "active" && canAccessVipArea(u)).length
  return {
    viewer,
    memberSince: isAdmin ? null : (user.subscription?.startedAt ?? null),
    memberNumber: memberNumber(user.id),
    highlights: highlights.map((h) => toView(h, user.id)),
    stats: {
      members: 540 + members,
      online: 18 + (members % 7),
      messagesToday: 37 + db.chatMessages.filter((m) => now - new Date(m.createdAt).getTime() < DAY).length,
      upcoming: highlights.filter((h) => h.kind === "em-breve" && h.date && new Date(h.date).getTime() > now).length,
    },
  }
}

/** Teaser for people outside the VIP area (titles only, no details). */
export async function getVipTeaser(): Promise<{ upcoming: Array<{ id: string; title: string; date: string | null }>; exclusives: number }> {
  await simulateLatency(150, 300)
  requireCurrentUser()
  const active = read().vipHighlights.filter((h) => h.active)
  return {
    upcoming: active
      .filter((h) => h.kind === "em-breve")
      .sort((a, b) => +new Date(a.date ?? 0) - +new Date(b.date ?? 0))
      .slice(0, 3)
      .map((h) => ({ id: h.id, title: h.title, date: h.date })),
    exclusives: active.length,
  }
}

/** "Me avise no lançamento" toggle. Returns the new state. */
export async function toggleInterest(highlightId: string): Promise<boolean> {
  await simulateLatency(120, 260)
  const user = requireCurrentUser()
  assertVipArea(user)
  let interested = false
  write((draft) => {
    const h = draft.vipHighlights.find((x) => x.id === highlightId)
    if (!h || !h.active) throw new ServiceError("Este destaque não está mais disponível.")
    if (user.role !== "admin" && !h.audience.includes(effectiveTier(user) === "elite" ? "elite" : "vip")) throw new ServiceError("Este destaque é exclusivo de outro plano.")
    interested = !h.interestedIds.includes(user.id)
    h.interestedIds = interested ? [...h.interestedIds, user.id] : h.interestedIds.filter((id) => id !== user.id)
  })
  return interested
}

/* ---------------------------------- Admin --------------------------------- */

export type HighlightInput = Pick<VipHighlight, "kind" | "title" | "description" | "audience" | "cover" | "date" | "ctaLabel" | "ctaHref" | "pinned" | "active">

export async function listAllHighlights(): Promise<HighlightView[]> {
  await simulateLatency()
  const admin = requireAdmin()
  return [...read().vipHighlights].sort(sortHighlights).map((h) => toView(h, admin.id))
}

export async function saveHighlight(input: HighlightInput, id?: string) {
  await simulateLatency()
  const admin = requireAdmin()
  const title = input.title.trim()
  if (title.length < 4) throw new ServiceError("Dê um título ao destaque (mínimo de 4 caracteres).")
  if (input.audience.length === 0) throw new ServiceError("Escolha pelo menos um plano que verá o destaque.")
  if (input.kind === "em-breve" && !input.date) throw new ServiceError("Lançamentos “em breve” precisam de uma data.")
  if (Boolean(input.ctaLabel?.trim()) !== Boolean(input.ctaHref?.trim())) throw new ServiceError("Preencha o texto e o link do botão, ou deixe os dois vazios.")
  const clean: HighlightInput = { ...input, title, ctaLabel: input.ctaLabel?.trim() || null, ctaHref: input.ctaHref?.trim() || null }
  write((draft) => {
    if (id) {
      const h = draft.vipHighlights.find((x) => x.id === id)
      if (!h) throw new ServiceError("Destaque não encontrado.")
      Object.assign(h, clean)
    } else {
      draft.vipHighlights.unshift({ ...clean, id: createId("vh"), interestedIds: [], baseInterest: 0, createdAt: nowIso() })
    }
    pushAudit(draft, { actorId: admin.id, action: id ? "Editou destaque VIP" : "Publicou destaque VIP", entity: "vip", details: `${title} · ${clean.audience.join(" + ")}` })
  })
}

export async function deleteHighlight(id: string) {
  await simulateLatency()
  const admin = requireAdmin()
  write((draft) => {
    const h = draft.vipHighlights.find((x) => x.id === id)
    if (!h) return
    draft.vipHighlights = draft.vipHighlights.filter((x) => x.id !== id)
    pushAudit(draft, { actorId: admin.id, action: "Excluiu destaque VIP", entity: "vip", details: h.title })
  })
}
