import { TOPIC_STATUS_LABEL } from "@/lib/labels"
import type { AccessCode, Topic, TopicStatus, User } from "@/lib/mock/types"
import { createId, slugify } from "@/lib/utils"
import { nowIso, pushActivity, pushAudit, read, requireAdmin, requireCurrentUser, ServiceError, simulateLatency, write } from "./client"
import { assertAccess } from "./access-guard"
import { evaluateBadgesDraft, emptyReward, type Reward } from "./gamification"

export type TopicInput = Pick<
  Topic,
  "name" | "description" | "longDescription" | "icon" | "cover" | "category" | "level" | "rules" | "moderatorIds" | "trending" | "access"
>

export const memberCount = (topic: Topic) => topic.baseMembers + topic.memberIds.length

export interface TopicDetails {
  topic: Topic
  moderators: User[]
  members: User[]
}

export async function listTopics(): Promise<Topic[]> {
  await simulateLatency()
  return read().topics.filter((t) => t.status !== "archived")
}

export async function getTopicBySlug(slug: string): Promise<TopicDetails | null> {
  await simulateLatency()
  const db = read()
  const topic = db.topics.find((t) => t.slug === slug)
  if (!topic) return null
  return {
    topic,
    moderators: db.users.filter((u) => topic.moderatorIds.includes(u.id)),
    members: db.users.filter((u) => topic.memberIds.includes(u.id)),
  }
}

/** Topics the current user visited recently (fallback: topics they joined). */
export async function getRecentTopics(limit = 4): Promise<Topic[]> {
  await simulateLatency()
  const db = read()
  const userId = db.session?.userId
  const recent = db.recentTopicIds.map((id) => db.topics.find((t) => t.id === id)).filter(Boolean) as Topic[]
  const joined = db.topics.filter((t) => userId && t.memberIds.includes(userId) && !db.recentTopicIds.includes(t.id))
  return [...recent, ...joined].filter((t) => t.status !== "archived").slice(0, limit)
}

export async function joinTopic(topicId: string): Promise<Reward> {
  await simulateLatency()
  const user = requireCurrentUser()
  const reward = emptyReward()
  write((draft) => {
    const topic = draft.topics.find((t) => t.id === topicId)
    if (!topic) throw new ServiceError("Assunto não encontrado.")
    if (topic.status !== "open") throw new ServiceError("As inscrições deste assunto estão fechadas.")
    assertAccess(draft, user, "topic", topic)
    if (!topic.memberIds.includes(user.id)) topic.memberIds.push(user.id)
    pushActivity(draft, { type: "join", actorId: user.id, message: `entrou no assunto ${topic.name}`, href: `/assuntos/${topic.slug}` })
    evaluateBadgesDraft(draft, user.id, reward)
  })
  return reward
}

export async function leaveTopic(topicId: string) {
  await simulateLatency()
  const user = requireCurrentUser()
  write((draft) => {
    const topic = draft.topics.find((t) => t.id === topicId)
    if (!topic) throw new ServiceError("Assunto não encontrado.")
    topic.memberIds = topic.memberIds.filter((id) => id !== user.id)
  })
}

/** Records a visit for "Continue de onde parou". Synchronous on purpose (fire and forget). */
export function trackTopicVisit(topicId: string) {
  write((draft) => {
    draft.recentTopicIds = [topicId, ...draft.recentTopicIds.filter((id) => id !== topicId)].slice(0, 6)
  })
}

/* ---------------------------------- Admin --------------------------------- */

export async function listAllTopics(): Promise<Topic[]> {
  await simulateLatency()
  return read().topics
}

export async function createTopic(input: TopicInput) {
  await simulateLatency()
  const admin = requireAdmin()
  write((draft) => {
    let slug = slugify(input.name)
    if (draft.topics.some((t) => t.slug === slug)) slug = `${slug}-${draft.topics.length + 1}`
    draft.topics.push({
      ...input,
      id: createId("t"),
      slug,
      baseMembers: 0,
      memberIds: Array.from(new Set(input.moderatorIds)),
      status: "open",
      materials: [],
      createdAt: nowIso(),
    })
    pushAudit(draft, { actorId: admin.id, action: "Criou assunto", entity: "assunto", details: input.name })
  })
}

export async function updateTopic(id: string, input: Partial<TopicInput>) {
  await simulateLatency()
  const admin = requireAdmin()
  write((draft) => {
    const topic = draft.topics.find((t) => t.id === id)
    if (!topic) throw new ServiceError("Assunto não encontrado.")
    Object.assign(topic, input)
    if (input.moderatorIds) topic.memberIds = Array.from(new Set([...topic.memberIds, ...input.moderatorIds]))
    pushAudit(draft, { actorId: admin.id, action: input.moderatorIds && Object.keys(input).length === 1 ? "Definiu moderadores" : "Editou assunto", entity: "assunto", details: topic.name })
  })
}

export async function setTopicStatus(id: string, status: TopicStatus) {
  await simulateLatency()
  const admin = requireAdmin()
  write((draft) => {
    const topic = draft.topics.find((t) => t.id === id)
    if (!topic) throw new ServiceError("Assunto não encontrado.")
    topic.status = status
    pushAudit(draft, { actorId: admin.id, action: `Status: ${TOPIC_STATUS_LABEL[status]}`, entity: "assunto", details: topic.name })
  })
}

/* ------------------------------ Access codes ------------------------------ */

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
const randomBlock = () => Array.from({ length: 4 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join("")
export const normalizeCode = (code: string) => code.trim().toUpperCase().replace(/\s+/g, "")

export interface AccessCodeRow {
  code: AccessCode
  uses: number
  status: "ativo" | "esgotado" | "expirado" | "revogado"
}

const codeStatus = (code: AccessCode, now: number): AccessCodeRow["status"] => {
  if (!code.active) return "revogado"
  if (code.expiresAt && new Date(code.expiresAt).getTime() < now) return "expirado"
  if (code.redeemedBy.length >= code.maxUses) return "esgotado"
  return "ativo"
}

export async function listAccessCodes(topicId: string): Promise<AccessCodeRow[]> {
  await simulateLatency(150, 350)
  requireAdmin()
  const now = Date.now()
  return read()
    .accessCodes.filter((c) => c.topicId === topicId)
    .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
    .map((code) => ({ code, uses: code.redeemedBy.length, status: codeStatus(code, now) }))
}

export interface GenerateCodesInput {
  quantity: number
  maxUses: number
  expiresAt: string | null
  note: string
  /** custom code (only when quantity is 1), ex.: "LANCAMENTO2027" */
  customCode?: string
}

/** Generates access codes for a paid topic (ADM only). Returns the new codes. */
export async function generateAccessCodes(topicId: string, input: GenerateCodesInput): Promise<string[]> {
  await simulateLatency()
  const admin = requireAdmin()
  if (input.quantity < 1 || input.quantity > 100) throw new ServiceError("Gere entre 1 e 100 códigos por vez.")
  if (input.maxUses < 1) throw new ServiceError("Cada código precisa de pelo menos 1 uso.")
  const created: string[] = []
  write((draft) => {
    const topic = draft.topics.find((t) => t.id === topicId)
    if (!topic) throw new ServiceError("Assunto não encontrado.")
    const prefix = slugify(topic.name).split("-")[0].toUpperCase().slice(0, 8) || "HDC"
    const existing = new Set(draft.accessCodes.map((c) => c.code))
    for (let i = 0; i < input.quantity; i++) {
      let code = input.customCode && input.quantity === 1 ? normalizeCode(input.customCode) : `${prefix}-${randomBlock()}-${randomBlock()}`
      if (existing.has(code)) {
        if (input.customCode) throw new ServiceError("Já existe um código igual a este.")
        code = `${prefix}-${randomBlock()}-${randomBlock()}`
      }
      existing.add(code)
      created.push(code)
      draft.accessCodes.unshift({
        id: createId("ac"),
        code,
        topicId,
        maxUses: input.maxUses,
        redeemedBy: [],
        expiresAt: input.expiresAt,
        active: true,
        note: input.note.trim(),
        createdAt: nowIso(),
      })
    }
    pushAudit(draft, { actorId: admin.id, action: `Gerou ${input.quantity} código(s) de acesso`, entity: "assunto", details: topic.name })
  })
  return created
}

export async function revokeAccessCode(id: string) {
  await simulateLatency()
  const admin = requireAdmin()
  write((draft) => {
    const code = draft.accessCodes.find((c) => c.id === id)
    if (!code) throw new ServiceError("Código não encontrado.")
    code.active = false
    pushAudit(draft, { actorId: admin.id, action: "Revogou código de acesso", entity: "assunto", details: code.code })
  })
}

/** Student redeems an access code: unlocks the topic and joins it. */
export async function redeemAccessCode(rawCode: string, topicId?: string): Promise<Topic> {
  await simulateLatency(400, 800)
  const user = requireCurrentUser()
  const value = normalizeCode(rawCode)
  if (!value) throw new ServiceError("Digite o código de acesso.")
  let unlocked!: Topic
  write((draft) => {
    const code = draft.accessCodes.find((c) => c.code === value)
    if (!code) throw new ServiceError("Código inválido. Confira se digitou certinho.")
    if (topicId && code.topicId !== topicId) throw new ServiceError("Este código é de outro assunto.")
    const status = codeStatus(code, Date.now())
    if (code.redeemedBy.includes(user.id)) throw new ServiceError("Você já usou este código.")
    if (status === "revogado") throw new ServiceError("Este código foi desativado.")
    if (status === "expirado") throw new ServiceError("Este código expirou.")
    if (status === "esgotado") throw new ServiceError("Este código já atingiu o limite de usos.")
    const topic = draft.topics.find((t) => t.id === code.topicId)
    if (!topic) throw new ServiceError("O assunto deste código não existe mais.")
    const target = draft.users.find((u) => u.id === user.id)!
    code.redeemedBy.push(user.id)
    target.grants = Array.from(new Set([...(target.grants ?? []), topic.id]))
    if (!topic.memberIds.includes(user.id)) topic.memberIds.push(user.id)
    pushActivity(draft, { type: "join", actorId: user.id, message: `entrou no assunto ${topic.name}`, href: `/assuntos/${topic.slug}` })
    unlocked = { ...topic }
  })
  return unlocked
}

export async function deleteTopic(id: string) {
  await simulateLatency()
  const admin = requireAdmin()
  write((draft) => {
    const topic = draft.topics.find((t) => t.id === id)
    if (!topic) return
    draft.topics = draft.topics.filter((t) => t.id !== id)
    draft.posts = draft.posts.filter((p) => p.topicId !== id)
    draft.accessCodes = draft.accessCodes.filter((c) => c.topicId !== id)
    pushAudit(draft, { actorId: admin.id, action: "Excluiu assunto", entity: "assunto", details: topic.name })
  })
}
