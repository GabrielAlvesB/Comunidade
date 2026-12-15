import type { Promotion } from "@/lib/mock/types"
import { createId } from "@/lib/utils"
import { pushAudit, read, requireAdmin, ServiceError, simulateLatency, write } from "./client"

export type PromotionInput = Omit<Promotion, "id" | "order" | "salesCount">

function isLive(promotion: Promotion, now = Date.now()) {
  return promotion.active && new Date(promotion.startsAt).getTime() <= now && new Date(promotion.endsAt).getTime() > now
}

const byOrder = (a: Promotion, b: Promotion) => a.order - b.order

/** Promotions shown in the Home carousel. */
export async function getBannerPromotions(): Promise<Promotion[]> {
  await simulateLatency()
  return read().promotions.filter((p) => p.showInBanner && isLive(p)).sort(byOrder)
}

/** Promotions shown in the "Ofertas em destaque" grid. */
export async function getFeaturedPromotions(): Promise<Promotion[]> {
  await simulateLatency()
  return read().promotions.filter((p) => p.featured && isLive(p)).sort(byOrder)
}

/* ---------------------------------- Admin --------------------------------- */

export async function listPromotions(): Promise<Promotion[]> {
  await simulateLatency()
  return [...read().promotions].sort(byOrder)
}

export async function createPromotion(input: PromotionInput) {
  await simulateLatency()
  const admin = requireAdmin()
  write((draft) => {
    draft.promotions.forEach((p) => (p.order += 1))
    draft.promotions.push({ ...input, id: createId("p"), order: 0, salesCount: 0 })
    pushAudit(draft, { actorId: admin.id, action: "Criou promoção", entity: "promocao", details: input.title })
  })
}

export async function updatePromotion(id: string, input: Partial<PromotionInput>) {
  await simulateLatency()
  const admin = requireAdmin()
  write((draft) => {
    const promotion = draft.promotions.find((p) => p.id === id)
    if (!promotion) throw new ServiceError("Promoção não encontrada.")
    Object.assign(promotion, input)
    const action =
      Object.keys(input).length === 1 && "active" in input
        ? input.active
          ? "Ativou promoção"
          : "Desativou promoção"
        : "Editou promoção"
    pushAudit(draft, { actorId: admin.id, action, entity: "promocao", details: promotion.title })
  })
}

export async function deletePromotion(id: string) {
  await simulateLatency()
  const admin = requireAdmin()
  write((draft) => {
    const promotion = draft.promotions.find((p) => p.id === id)
    if (!promotion) return
    draft.promotions = draft.promotions.filter((p) => p.id !== id)
    pushAudit(draft, { actorId: admin.id, action: "Excluiu promoção", entity: "promocao", details: promotion.title })
  })
}

export async function reorderPromotions(orderedIds: string[]) {
  await simulateLatency(100, 250)
  const admin = requireAdmin()
  write((draft) => {
    orderedIds.forEach((id, index) => {
      const promotion = draft.promotions.find((p) => p.id === id)
      if (promotion) promotion.order = index
    })
    pushAudit(draft, { actorId: admin.id, action: "Reordenou banners", entity: "promocao", details: `${orderedIds.length} itens` })
  })
}
