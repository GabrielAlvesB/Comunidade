import { createId } from "@/lib/utils"
import { getDb, type DbState } from "@/lib/store/db-store"
import type { Activity, AuditLog, User } from "@/lib/mock/types"

/**
 * Infrastructure shared by every service. To plug a real backend, replace the
 * bodies of the service functions (e.g. with Supabase/Prisma calls) and keep
 * their signatures: the UI only depends on those.
 */

export class ServiceError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "ServiceError"
  }
}

let skipLatency = false

/**
 * Simulated network latency. Must be the first thing a service awaits, so
 * `withoutLatency` can turn it off for background revalidations.
 */
export function simulateLatency(min = 250, max = 650): Promise<void> {
  if (skipLatency) return Promise.resolve()
  const ms = Math.floor(Math.random() * (max - min)) + min
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/** Runs a fetcher without simulated latency (used when revalidating cached data). */
export function withoutLatency<T>(fn: () => Promise<T>): Promise<T> {
  skipLatency = true
  try {
    return fn()
  } finally {
    skipLatency = false
  }
}

export function read(): DbState {
  return getDb()
}

export function write(recipe: (draft: DbState) => void) {
  getDb().mutate(recipe)
}

export function nowIso() {
  return new Date().toISOString()
}

export function requireCurrentUser(): User {
  const db = read()
  const user = db.users.find((u) => u.id === db.session?.userId)
  if (!user) throw new ServiceError("Sessão expirada. Faça login novamente.")
  return user
}

export function requireAdmin(): User {
  const user = requireCurrentUser()
  if (user.role !== "admin") throw new ServiceError("Apenas administradores podem fazer isso.")
  return user
}

/** Draft helpers (to be used inside `write`). */
export function findUserDraft(draft: DbState, id: string) {
  const user = draft.users.find((u) => u.id === id)
  if (!user) throw new ServiceError("Usuário não encontrado.")
  return user
}

export function pushActivity(draft: DbState, activity: Omit<Activity, "id" | "createdAt">) {
  draft.activities.unshift({ ...activity, id: createId("act"), createdAt: nowIso() })
  draft.activities = draft.activities.slice(0, 60)
}

export function pushAudit(draft: DbState, log: Omit<AuditLog, "id" | "createdAt">) {
  draft.auditLogs.unshift({ ...log, id: createId("log"), createdAt: nowIso() })
}
