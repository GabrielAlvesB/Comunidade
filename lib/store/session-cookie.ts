import type { Role } from "@/lib/mock/types"

/**
 * The role is mirrored in a cookie so `proxy.ts` can protect routes before
 * rendering (e.g. `/admin`). The client store remains the source of truth.
 */
export const SESSION_COOKIE = "hdc_role"

export function setSessionCookie(role: Role | null) {
  if (typeof document === "undefined") return
  if (!role) {
    document.cookie = `${SESSION_COOKIE}=; path=/; max-age=0; samesite=lax`
    return
  }
  document.cookie = `${SESSION_COOKIE}=${role}; path=/; max-age=${60 * 60 * 24 * 30}; samesite=lax`
}
