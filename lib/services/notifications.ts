import type { AppNotification, NotificationTarget } from "@/lib/mock/types"
import type { DbState } from "@/lib/store/db-store"
import { createId } from "@/lib/utils"
import { nowIso, pushAudit, read, requireAdmin, requireCurrentUser, simulateLatency, write } from "./client"

/** Whether a notification is addressed to the given user. */
export function isVisibleTo(notification: AppNotification, userId: string, db: Pick<DbState, "topics">) {
  const { target } = notification
  if (target.kind === "all") return true
  if (target.kind === "user") return target.userId === userId
  return db.topics.some((t) => t.id === target.topicId && t.memberIds.includes(userId))
}

export async function listMyNotifications(): Promise<AppNotification[]> {
  await simulateLatency(150, 350)
  const user = requireCurrentUser()
  const db = read()
  return db.notifications
    .filter((n) => isVisibleTo(n, user.id, db))
    .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
}

export async function markNotificationRead(id: string) {
  await simulateLatency(50, 120)
  const user = requireCurrentUser()
  write((draft) => {
    const notification = draft.notifications.find((n) => n.id === id)
    if (notification && !notification.readBy.includes(user.id)) notification.readBy.push(user.id)
  })
}

export async function markAllNotificationsRead() {
  await simulateLatency(100, 250)
  const user = requireCurrentUser()
  write((draft) => {
    for (const notification of draft.notifications) {
      if (isVisibleTo(notification, user.id, draft) && !notification.readBy.includes(user.id)) notification.readBy.push(user.id)
    }
  })
}

/* ---------------------------------- Admin --------------------------------- */

export interface AnnouncementInput {
  title: string
  body: string
  target: Extract<NotificationTarget, { kind: "all" } | { kind: "topic" }>
  href?: string
}

export async function sendAnnouncement(input: AnnouncementInput) {
  await simulateLatency(400, 800)
  const admin = requireAdmin()
  write((draft) => {
    draft.notifications.unshift({
      id: createId("n"),
      type: "announcement",
      title: input.title,
      body: input.body,
      href: input.href,
      target: input.target,
      readBy: [admin.id],
      createdAt: nowIso(),
      authorId: admin.id,
    })
    const targetLabel =
      input.target.kind === "all" ? "Todos" : draft.topics.find((t) => t.id === (input.target as { topicId: string }).topicId)?.name ?? "Assunto"
    pushAudit(draft, { actorId: admin.id, action: "Enviou comunicado", entity: "comunicado", details: `${input.title} → ${targetLabel}` })
  })
}

export async function listAnnouncements(): Promise<AppNotification[]> {
  await simulateLatency()
  return read().notifications.filter((n) => n.type === "announcement" || (n.type === "system" && n.target.kind === "all"))
}
