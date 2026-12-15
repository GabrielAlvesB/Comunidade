import { canAccessVipArea, checkAccess, PLAN_NAME, type PaidItem } from "@/lib/access"
import type { PaidItemKind, User } from "@/lib/mock/types"
import type { DbState } from "@/lib/store/db-store"
import { ServiceError } from "./client"

/**
 * Server-side enforcement of paid content (the UI also hides/locks things, but
 * the rule must live in the backend). With a real DB this is where you would
 * check the subscription/entitlements tables or RLS policies.
 */
export function assertAccess(draft: DbState, user: User, kind: PaidItemKind, item: PaidItem) {
  const result = checkAccess(user, kind, item, draft.plans)
  if (result.allowed) return
  if (result.purchaseOnly) throw new ServiceError("Conteúdo pago: compre o acesso ou use um código de acesso.")
  const plan = PLAN_NAME[result.required]
  if (kind === "challenge") throw new ServiceError(`Desafios são exclusivos para assinantes ${plan} ou superior.`)
  throw new ServiceError(
    result.price != null
      ? `Conteúdo exclusivo do plano ${plan}. Assine ou compre o acesso avulso.`
      : `Conteúdo exclusivo do plano ${plan}. Assine para liberar.`,
  )
}

export function assertVipArea(user: User) {
  if (!canAccessVipArea(user)) throw new ServiceError("A Área VIP é exclusiva para assinantes VIP e Elite.")
}
