import type { Activity, AuditLog, User } from "@/lib/mock/types"
import { read, requireAdmin, simulateLatency } from "./client"

export async function listActivities(limit = 8): Promise<Array<{ activity: Activity; actor: User | undefined }>> {
  await simulateLatency()
  const db = read()
  return db.activities.slice(0, limit).map((activity) => ({ activity, actor: db.users.find((u) => u.id === activity.actorId) }))
}

export async function listAuditLogs(): Promise<Array<{ log: AuditLog; actor: User | undefined }>> {
  await simulateLatency()
  requireAdmin()
  const db = read()
  return db.auditLogs.map((log) => ({ log, actor: db.users.find((u) => u.id === log.actorId) }))
}
