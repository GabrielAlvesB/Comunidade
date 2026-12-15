import type { Badge, Challenge } from "@/lib/mock/types"
import type { DbState } from "@/lib/store/db-store"
import { createId } from "@/lib/utils"
import { nowIso, pushActivity, pushAudit, read, requireAdmin, requireCurrentUser, ServiceError, simulateLatency, write } from "./client"
import { assertAccess } from "./access-guard"
import { emptyReward, grantXpDraft, unlockBadgeDraft, type Reward } from "./gamification"

export type ChallengeStatus = "disponivel" | "em-andamento" | "concluido" | "encerrado"

export type ChallengeInput = Pick<
  Challenge,
  "title" | "description" | "deliverable" | "rules" | "restrictions" | "exampleImages" | "season" | "difficulty" | "xp" | "tags" | "deadline" | "weekly" | "access"
>

/** Achievement created together with a challenge (same form). */
export type ChallengeBadgeInput = Pick<Badge, "name" | "description" | "icon" | "tone">

export const MAX_EXAMPLE_IMAGES = 4

export const participantCount = (c: Challenge) => c.baseParticipants + c.joinedIds.length

export function getChallengeStatus(challenge: Challenge, userId: string | undefined): ChallengeStatus {
  if (userId && challenge.submissions[userId]) return "concluido"
  if (new Date(challenge.deadline).getTime() < Date.now()) return "encerrado"
  if (userId && challenge.joinedIds.includes(userId)) return "em-andamento"
  return "disponivel"
}

export async function listChallenges(): Promise<Challenge[]> {
  await simulateLatency()
  return [...read().challenges].sort((a, b) => +new Date(a.deadline) - +new Date(b.deadline))
}

export async function getWeeklyChallenge(): Promise<Challenge | null> {
  await simulateLatency()
  const active = read().challenges.filter((c) => new Date(c.deadline).getTime() > Date.now())
  return active.find((c) => c.weekly) ?? active[0] ?? null
}

export async function joinChallenge(id: string) {
  await simulateLatency()
  const user = requireCurrentUser()
  write((draft) => {
    const challenge = draft.challenges.find((c) => c.id === id)
    if (!challenge) throw new ServiceError("Desafio não encontrado.")
    if (new Date(challenge.deadline).getTime() < Date.now()) throw new ServiceError("O prazo deste desafio já terminou.")
    assertAccess(draft, user, "challenge", challenge)
    if (!challenge.joinedIds.includes(user.id)) challenge.joinedIds.push(user.id)
  })
}

export async function submitChallenge(id: string, url: string): Promise<Reward> {
  await simulateLatency(600, 1100)
  const user = requireCurrentUser()
  const reward = emptyReward()
  write((draft) => {
    const challenge = draft.challenges.find((c) => c.id === id)
    if (!challenge) throw new ServiceError("Desafio não encontrado.")
    if (challenge.submissions[user.id]) throw new ServiceError("Você já enviou uma solução para este desafio.")
    if (new Date(challenge.deadline).getTime() < Date.now()) throw new ServiceError("O prazo deste desafio já terminou.")
    assertAccess(draft, user, "challenge", challenge)
    if (!challenge.joinedIds.includes(user.id)) challenge.joinedIds.push(user.id)
    challenge.submissions[user.id] = { url, submittedAt: nowIso() }
    pushActivity(draft, { type: "challenge", actorId: user.id, message: `concluiu o desafio “${challenge.title}”`, href: "/desafios" })
    grantXpDraft(draft, user.id, challenge.xp, reward)
    // Seasonal achievement linked to the challenge.
    if (challenge.badgeId) unlockBadgeDraft(draft, user.id, challenge.badgeId, reward)
  })
  return reward
}

/* ---------------------------------- Admin --------------------------------- */

function assertValid(input: Partial<ChallengeInput>) {
  if (input.exampleImages && input.exampleImages.length > MAX_EXAMPLE_IMAGES) throw new ServiceError(`Envie no máximo ${MAX_EXAMPLE_IMAGES} imagens de exemplo.`)
}

/** Creates, updates or removes the achievement linked to a challenge. */
function syncBadgeDraft(draft: DbState, challenge: Challenge, badge: ChallengeBadgeInput | null) {
  const hint = `Conclua o desafio “${challenge.title}” até o prazo.`
  if (badge) {
    const existing = challenge.badgeId ? draft.badges.find((b) => b.id === challenge.badgeId) : undefined
    if (existing) {
      Object.assign(existing, badge, { hint, season: challenge.season })
    } else {
      const id = `season-${challenge.id}`
      draft.badges.push({ id, ...badge, hint, challengeId: challenge.id, season: challenge.season })
      challenge.badgeId = id
    }
    return
  }
  if (!challenge.badgeId) return
  const id = challenge.badgeId
  challenge.badgeId = null
  // Keep the achievement for whoever already unlocked it; otherwise delete it.
  if (draft.users.some((u) => u.badges.includes(id))) {
    const existing = draft.badges.find((b) => b.id === id)
    if (existing) existing.challengeId = undefined
  } else {
    draft.badges = draft.badges.filter((b) => b.id !== id)
  }
}

export async function createChallenge(input: ChallengeInput, badge: ChallengeBadgeInput | null = null) {
  await simulateLatency()
  const admin = requireAdmin()
  assertValid(input)
  write((draft) => {
    if (input.weekly) draft.challenges.forEach((c) => (c.weekly = false))
    const challenge: Challenge = { ...input, id: createId("c"), badgeId: null, startsAt: nowIso(), baseParticipants: 0, joinedIds: [], submissions: {} }
    draft.challenges.push(challenge)
    syncBadgeDraft(draft, draft.challenges[draft.challenges.length - 1], badge)
    pushAudit(draft, { actorId: admin.id, action: badge ? "Criou desafio com conquista" : "Criou desafio", entity: "desafio", details: input.title })
  })
}

export async function updateChallenge(id: string, input: Partial<ChallengeInput>, badge?: ChallengeBadgeInput | null) {
  await simulateLatency()
  const admin = requireAdmin()
  assertValid(input)
  write((draft) => {
    const challenge = draft.challenges.find((c) => c.id === id)
    if (!challenge) throw new ServiceError("Desafio não encontrado.")
    if (input.weekly) draft.challenges.forEach((c) => (c.weekly = false))
    Object.assign(challenge, input)
    if (badge !== undefined) syncBadgeDraft(draft, challenge, badge)
    pushAudit(draft, { actorId: admin.id, action: "Editou desafio", entity: "desafio", details: challenge.title })
  })
}

export async function deleteChallenge(id: string) {
  await simulateLatency()
  const admin = requireAdmin()
  write((draft) => {
    const challenge = draft.challenges.find((c) => c.id === id)
    if (!challenge) return
    syncBadgeDraft(draft, challenge, null)
    draft.challenges = draft.challenges.filter((c) => c.id !== id)
    pushAudit(draft, { actorId: admin.id, action: "Excluiu desafio", entity: "desafio", details: challenge.title })
  })
}
