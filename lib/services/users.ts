import { ROLE_LABEL } from "@/lib/labels"
import type { Role, User } from "@/lib/mock/types"
import { createId } from "@/lib/utils"
import {
  findUserDraft,
  nowIso,
  pushAudit,
  read,
  requireAdmin,
  requireCurrentUser,
  ServiceError,
  simulateLatency,
  write,
} from "./client"
import { grantXpDraft, unlockBadgeDraft } from "./gamification"

export type ProfileInput = Pick<
  User,
  "name" | "username" | "avatar" | "banner" | "bio" | "city" | "goal" | "stack" | "links" | "preferences"
>

export async function listUsers(): Promise<User[]> {
  await simulateLatency()
  return read().users
}

export async function getUserByUsername(username: string): Promise<User | null> {
  await simulateLatency()
  return read().users.find((u) => u.username.toLowerCase() === username.toLowerCase()) ?? null
}

export async function isUsernameAvailable(username: string, ignoreUserId?: string): Promise<boolean> {
  await simulateLatency(150, 350)
  const normalized = username.trim().toLowerCase()
  return !read().users.some((u) => u.username.toLowerCase() === normalized && u.id !== ignoreUserId)
}

export async function updateProfile(input: ProfileInput): Promise<User> {
  await simulateLatency(400, 900)
  const current = requireCurrentUser()
  const available = await isUsernameAvailable(input.username, current.id)
  if (!available) throw new ServiceError("Esse @username já está em uso.")
  write((draft) => {
    const user = findUserDraft(draft, current.id)
    Object.assign(user, input)
  })
  return read().users.find((u) => u.id === current.id)!
}

/* ---------------------------------- Admin --------------------------------- */

export async function setUserRole(userIds: string[], role: Role) {
  await simulateLatency()
  const admin = requireAdmin()
  if (userIds.includes(admin.id) && role !== "admin") throw new ServiceError("Você não pode remover seu próprio acesso de admin.")
  write((draft) => {
    for (const id of userIds) {
      const user = findUserDraft(draft, id)
      user.role = role
      pushAudit(draft, { actorId: admin.id, action: `Alterou papel para ${ROLE_LABEL[role]}`, entity: "usuario", details: `@${user.username}` })
    }
  })
}

export async function setUserStatus(userIds: string[], status: User["status"]) {
  await simulateLatency()
  const admin = requireAdmin()
  if (userIds.includes(admin.id)) throw new ServiceError("Você não pode suspender a própria conta.")
  write((draft) => {
    for (const id of userIds) {
      const user = findUserDraft(draft, id)
      user.status = status
      pushAudit(draft, {
        actorId: admin.id,
        action: status === "suspended" ? "Suspendeu usuário" : "Reativou usuário",
        entity: "usuario",
        details: `@${user.username}`,
      })
    }
  })
}

export async function grantXp(userIds: string[], amount: number, reason: string) {
  await simulateLatency()
  const admin = requireAdmin()
  write((draft) => {
    for (const id of userIds) {
      const user = findUserDraft(draft, id)
      grantXpDraft(draft, id, amount)
      draft.notifications.unshift({
        id: createId("n"),
        type: "system",
        title: `Você recebeu ${amount} XP ✨`,
        body: reason || "Bônus concedido pela equipe Hora de Codar.",
        href: "/perfil",
        target: { kind: "user", userId: id },
        readBy: [],
        createdAt: nowIso(),
        authorId: admin.id,
      })
      pushAudit(draft, { actorId: admin.id, action: `Concedeu ${amount} XP`, entity: "usuario", details: `@${user.username} · ${reason || "sem motivo"}` })
    }
  })
}

export async function grantBadge(userIds: string[], badgeId: string) {
  await simulateLatency()
  const admin = requireAdmin()
  const badge = read().badges.find((b) => b.id === badgeId)
  if (!badge) throw new ServiceError("Conquista não encontrada.")
  write((draft) => {
    for (const id of userIds) {
      const user = findUserDraft(draft, id)
      unlockBadgeDraft(draft, id, badgeId)
      pushAudit(draft, { actorId: admin.id, action: "Concedeu conquista", entity: "usuario", details: `${badge.name} → @${user.username}` })
    }
  })
}
