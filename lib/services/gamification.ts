import { getLevel } from "@/lib/gamification"
import type { DbState } from "@/lib/store/db-store"
import type { Badge } from "@/lib/mock/types"
import { createId } from "@/lib/utils"
import { findUserDraft, nowIso, pushActivity } from "./client"

export interface Reward {
  xpGained: number
  leveledUp: boolean
  level: number
  badges: Badge[]
}

export const emptyReward = (): Reward => ({ xpGained: 0, leveledUp: false, level: 0, badges: [] })

/** Grants XP to a user (inside a `write` recipe) and checks level-ups and badges. */
export function grantXpDraft(
  draft: DbState,
  userId: string,
  amount: number,
  reward: Reward = emptyReward(),
  context: { posted?: boolean } = {},
) {
  const user = findUserDraft(draft, userId)
  const before = getLevel(user.xp)
  user.xp = Math.max(0, user.xp + amount)
  user.weeklyXp = Math.max(0, user.weeklyXp + amount)
  user.monthlyXp = Math.max(0, user.monthlyXp + amount)
  const after = getLevel(user.xp)

  reward.xpGained += amount
  reward.level = after
  if (after > before) {
    reward.leveledUp = true
    draft.notifications.unshift({
      id: createId("n"),
      type: "level",
      title: `Você subiu para o nível ${after}! 🚀`,
      body: "Continue participando para desbloquear novas conquistas.",
      href: "/perfil",
      target: { kind: "user", userId },
      readBy: [],
      createdAt: nowIso(),
    })
    pushActivity(draft, { type: "level", actorId: userId, message: `subiu para o nível ${after} 🚀` })
  }
  evaluateBadgesDraft(draft, userId, reward, context)
  return reward
}

export function unlockBadgeDraft(draft: DbState, userId: string, badgeId: string, reward: Reward = emptyReward()) {
  const user = findUserDraft(draft, userId)
  const badge = draft.badges.find((b) => b.id === badgeId)
  if (!badge || user.badges.includes(badgeId)) return reward
  user.badges.push(badgeId)
  reward.badges.push({ ...badge })
  draft.notifications.unshift({
    id: createId("n"),
    type: "badge",
    title: `Conquista desbloqueada: ${badge.name}`,
    body: badge.description,
    href: "/conquistas",
    target: { kind: "user", userId },
    readBy: [],
    createdAt: nowIso(),
  })
  pushActivity(draft, { type: "badge", actorId: userId, message: `desbloqueou a conquista “${badge.name}”`, href: "/conquistas" })
  return reward
}

export function evaluateBadgesDraft(
  draft: DbState,
  userId: string,
  reward: Reward = emptyReward(),
  context: { posted?: boolean } = {},
) {
  const user = findUserDraft(draft, userId)
  const completed = draft.challenges.filter((c) => c.submissions[userId]).length
  const joined = draft.topics.filter((t) => t.memberIds.includes(userId)).length
  const monthlyRank =
    [...draft.users].filter((u) => u.status === "active").sort((a, b) => b.monthlyXp - a.monthlyXp).findIndex((u) => u.id === userId) + 1

  const rules: Array<[string, boolean]> = [
    ["first-post", user.postsCount >= 1],
    ["streak-7", user.streak >= 7],
    ["streak-30", user.streak >= 30],
    ["helper-10", user.helpedCount >= 10],
    ["first-challenge", completed >= 1],
    ["challenges-5", completed >= 5],
    ["explorer", joined >= 3],
    ["top-10-month", monthlyRank > 0 && monthlyRank <= 10],
  ]
  if (context.posted && new Date().getHours() < 5) rules.push(["night-owl", true])

  for (const [badgeId, unlocked] of rules) {
    if (unlocked) unlockBadgeDraft(draft, userId, badgeId, reward)
  }
  return reward
}
