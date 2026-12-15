"use client"

import { useDb } from "@/lib/store/db-store"

/** The signed-in user (reactive). Null when signed out or before hydration. */
export function useCurrentUser() {
  return useDb((s) => s.users.find((u) => u.id === s.session?.userId) ?? null)
}

/** Same as useCurrentUser, for components rendered inside the authenticated shell. */
export function useRequiredUser() {
  const user = useCurrentUser()
  if (!user) throw new Error("useRequiredUser must be used inside the authenticated app shell")
  return user
}
