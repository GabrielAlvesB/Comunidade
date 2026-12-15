"use client"

import { checkAccess, effectiveTier, type AccessResult, type PaidItem } from "@/lib/access"
import type { PaidItemKind, PlanTier } from "@/lib/mock/types"
import { useDb } from "@/lib/store/db-store"
import { useCurrentUser } from "./use-current-user"
import { useNow } from "./use-now"

/** Reactive access check for a paid topic/event/challenge. */
export function useAccess(kind: PaidItemKind, item: PaidItem): AccessResult {
  const user = useCurrentUser()
  const plans = useDb((s) => s.plans)
  const now = useNow()
  return checkAccess(user, kind, item, plans, now)
}

/** The plan the signed-in user effectively has. */
export function useTier(): PlanTier {
  const user = useCurrentUser()
  const now = useNow()
  return effectiveTier(user, now)
}
