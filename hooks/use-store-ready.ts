"use client"

import { useEffect, useSyncExternalStore } from "react"

import { useDb } from "@/lib/store/db-store"

const subscribe = (callback: () => void) => useDb.persist.onFinishHydration(callback)

/**
 * True once the persisted store was read from localStorage and seeded.
 * The server snapshot is always false, so SSR and the first client render
 * match (skeleton), avoiding hydration mismatches.
 */
export function useStoreReady() {
  const hydrated = useSyncExternalStore(
    subscribe,
    () => useDb.persist.hasHydrated(),
    () => false,
  )
  const seededAt = useDb((s) => s.seededAt)

  useEffect(() => {
    if (hydrated && seededAt === null) useDb.getState().seed(Date.now())
  }, [hydrated, seededAt])

  return hydrated && seededAt !== null
}
