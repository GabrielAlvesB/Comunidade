import { canAccessVipArea, effectiveTier } from "@/lib/access"
import type { ChatChannel, ChatMessage, PlanTier, User } from "@/lib/mock/types"
import { createId } from "@/lib/utils"
import { nowIso, pushAudit, read, requireCurrentUser, ServiceError, simulateLatency, write } from "./client"
import { assertVipArea } from "./access-guard"

/**
 * VIP area chat (VIP and Elite subscribers + admins). In production this would
 * be a realtime channel (WebSocket / Supabase Realtime) with the same access
 * rule enforced on the server (RLS or a membership check on subscribe).
 */

export const VIP_CHANNELS: Array<{ id: ChatChannel; name: string; description: string }> = [
  { id: "geral", name: "geral", description: "Papo livre entre membros VIP, Elite e a equipe." },
  { id: "carreira", name: "carreira", description: "Entrevistas, currículo, LinkedIn e primeira vaga." },
  { id: "vagas", name: "vagas", description: "Vagas com faixa salarial e modelo de trabalho." },
]

export const MAX_MESSAGE_LENGTH = 1000

export interface ChatAuthor {
  id: string
  name: string
  username: string
  avatar: string | null
  role: User["role"]
  tier: PlanTier
}

export interface ChatMessageView {
  message: ChatMessage
  author: ChatAuthor | undefined
  replyTo: { id: string; authorName: string; content: string; deleted: boolean } | null
}

const toAuthor = (user: User | undefined): ChatAuthor | undefined =>
  user && { id: user.id, name: user.name, username: user.username, avatar: user.avatar, role: user.role, tier: effectiveTier(user) }

export interface ChannelData {
  channel: ChatChannel
  messages: ChatMessageView[]
  /** VIP/Elite members + admins (simulated audience on top of the seeded users) */
  memberCount: number
  online: number
}

export async function getChannel(channel: ChatChannel): Promise<ChannelData> {
  await simulateLatency(200, 450)
  const user = requireCurrentUser()
  assertVipArea(user)
  const db = read()
  const byId = new Map(db.chatMessages.map((m) => [m.id, m]))
  const messages = db.chatMessages
    .filter((m) => m.channel === channel)
    .sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt))
    .map((message) => {
      const parent = message.replyToId ? byId.get(message.replyToId) : undefined
      return {
        message,
        author: toAuthor(db.users.find((u) => u.id === message.authorId)),
        replyTo: parent
          ? { id: parent.id, authorName: db.users.find((u) => u.id === parent.authorId)?.name ?? "Membro", content: parent.content, deleted: Boolean(parent.deleted) }
          : null,
      }
    })
  const members = db.users.filter((u) => u.status === "active" && canAccessVipArea(u)).length
  return { channel, messages, memberCount: 540 + members, online: 18 + (members % 7) }
}

export async function sendMessage(channel: ChatChannel, content: string, replyToId: string | null = null): Promise<ChatMessage> {
  await simulateLatency(120, 300)
  const user = requireCurrentUser()
  assertVipArea(user)
  if (user.status === "suspended") throw new ServiceError("Sua conta está suspensa.")
  const text = content.trim()
  if (!text) throw new ServiceError("Escreva uma mensagem.")
  if (text.length > MAX_MESSAGE_LENGTH) throw new ServiceError(`Máximo de ${MAX_MESSAGE_LENGTH} caracteres por mensagem.`)
  const message: ChatMessage = { id: createId("msg"), channel, authorId: user.id, content: text, replyToId, createdAt: nowIso() }
  write((draft) => {
    const parent = replyToId ? draft.chatMessages.find((m) => m.id === replyToId) : undefined
    if (replyToId && !parent) throw new ServiceError("A mensagem respondida não existe mais.")
    draft.chatMessages.push(message)
    if (parent && parent.authorId !== user.id) {
      draft.notifications.unshift({
        id: createId("n"),
        type: "reply",
        title: user.role === "admin" ? "A equipe respondeu você na Área VIP 💬" : "Nova resposta na Área VIP",
        body: `${user.name} respondeu sua mensagem em #${channel}.`,
        href: `/vip?canal=${channel}`,
        target: { kind: "user", userId: parent.authorId },
        readBy: [],
        createdAt: nowIso(),
      })
    }
  })
  return message
}

/** Authors delete their own messages; admins moderate any message. */
export async function deleteMessage(id: string) {
  await simulateLatency(120, 300)
  const user = requireCurrentUser()
  assertVipArea(user)
  write((draft) => {
    const message = draft.chatMessages.find((m) => m.id === id)
    if (!message) throw new ServiceError("Mensagem não encontrada.")
    if (message.authorId !== user.id && user.role !== "admin") throw new ServiceError("Você só pode apagar as suas mensagens.")
    message.deleted = true
    message.content = ""
    if (user.role === "admin" && message.authorId !== user.id) pushAudit(draft, { actorId: user.id, action: "Removeu mensagem do chat VIP", entity: "vip", details: `#${message.channel}` })
  })
}
