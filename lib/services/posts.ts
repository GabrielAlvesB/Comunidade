import { checkAccess } from "@/lib/access"
import { autoCloseAt, INACTIVITY_DAYS, isExpired, isPostClosed } from "@/lib/inactivity"
import type { CodeBlock, Post, Reply, Topic, User } from "@/lib/mock/types"
import type { DbState } from "@/lib/store/db-store"
import { createId } from "@/lib/utils"
import { findUserDraft, nowIso, pushActivity, pushAudit, read, requireCurrentUser, ServiceError, simulateLatency, write } from "./client"
import { emptyReward, grantXpDraft, type Reward } from "./gamification"

/** Restarts the inactivity countdown. Closed discussions are not reopened by interactions. */
function touchDraft(post: Post) {
  const now = Date.now()
  if (isPostClosed(post, now)) return
  post.lastActivityAt = new Date(now).toISOString()
}

function assertOpen(post: Post) {
  if (isPostClosed(post, Date.now())) {
    throw new ServiceError(
      post.closedReason === "moderator"
        ? "Esta discussão foi encerrada pela moderação."
        : `Esta discussão foi encerrada após ${INACTIVITY_DAYS} dias sem interação. Abra um novo post para continuar o assunto.`,
    )
  }
}

function canModerate(draft: DbState, user: User, post: Post) {
  const topic = draft.topics.find((t) => t.id === post.topicId)
  return user.role === "admin" || Boolean(topic?.moderatorIds.includes(user.id))
}

export const XP_PER_POST = 30
export const XP_PER_REPLY = 15
export const XP_BEST_REPLY = 50

export const likeCount = (post: Post) => post.baseLikes + post.likes.length

export interface PostWithAuthor {
  post: Post
  author: User | undefined
}

export interface PostDetails {
  post: Post
  topic: Topic
  /** true when the viewer has no access to the topic (content is a teaser) */
  locked: boolean
  author: User | undefined
  replies: Array<{ reply: Reply; author: User | undefined }>
}

export async function listPostsByTopic(topicId: string): Promise<PostWithAuthor[]> {
  await simulateLatency()
  const db = read()
  const locked = isTopicLocked(topicId)
  return db.posts
    .filter((p) => p.topicId === topicId && p.status === "published")
    .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
    .map((post) => ({ post: locked ? teaser(post) : post, author: db.users.find((u) => u.id === post.authorId) }))
}

export async function listPostsByAuthor(userId: string): Promise<Array<PostWithAuthor & { topic?: Topic }>> {
  await simulateLatency()
  const db = read()
  return db.posts
    .filter((p) => p.authorId === userId && p.status === "published")
    .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
    .map((post) => ({ post, author: db.users.find((u) => u.id === post.authorId), topic: db.topics.find((t) => t.id === post.topicId) }))
}

export async function getPost(postId: string): Promise<PostDetails | null> {
  await simulateLatency()
  const db = read()
  const post = db.posts.find((p) => p.id === postId)
  const topic = post && db.topics.find((t) => t.id === post.topicId)
  if (!post || !topic) return null
  const locked = isTopicLocked(topic.id)
  return {
    post: locked ? teaser(post) : post,
    topic,
    locked,
    author: db.users.find((u) => u.id === post.authorId),
    replies: locked ? [] : post.replies.map((reply) => ({ reply, author: db.users.find((u) => u.id === reply.authorId) })),
  }
}

function assertCanParticipate(topicId: string, userId: string) {
  const db = read()
  const topic = db.topics.find((t) => t.id === topicId)
  if (!topic) throw new ServiceError("Assunto não encontrado.")
  if (topic.status === "archived") throw new ServiceError("Este assunto foi arquivado e está somente leitura.")
  const user = db.users.find((u) => u.id === userId)
  if (user?.status === "suspended") throw new ServiceError("Sua conta está suspensa.")
  if (user && !checkAccess(user, "topic", topic, db.plans).allowed) throw new ServiceError("Este assunto é exclusivo para assinantes. Assine para participar.")
  if (!topic.memberIds.includes(userId) && user?.role !== "admin") throw new ServiceError("Entre no assunto para participar das discussões.")
  return topic
}

/** Locked topics only expose a teaser (title + first lines) to non-subscribers. */
const TEASER_LENGTH = 140
function teaser(post: Post): Post {
  return { ...post, content: post.content.slice(0, TEASER_LENGTH), code: undefined, replies: [] }
}
function isTopicLocked(topicId: string) {
  const db = read()
  const topic = db.topics.find((t) => t.id === topicId)
  const user = db.users.find((u) => u.id === db.session?.userId)
  return !!topic && !checkAccess(user, "topic", topic, db.plans).allowed
}

export interface NewPostInput {
  topicId: string
  title: string
  content: string
  tags: string[]
  code?: CodeBlock
}

export async function createPost(input: NewPostInput): Promise<{ post: Post; reward: Reward }> {
  await simulateLatency(400, 800)
  const user = requireCurrentUser()
  const topic = assertCanParticipate(input.topicId, user.id)
  const reward = emptyReward()
  const post: Post = {
    id: createId("post"),
    ...input,
    authorId: user.id,
    likes: [],
    baseLikes: 0,
    replies: [],
    solved: false,
    bestReplyId: null,
    status: "published",
    createdAt: nowIso(),
    lastActivityAt: nowIso(),
    closedAt: null,
    closedReason: null,
  }
  write((draft) => {
    draft.posts.unshift(post)
    findUserDraft(draft, user.id).postsCount += 1
    pushActivity(draft, {
      type: "post",
      actorId: user.id,
      message: `publicou “${post.title}” em ${topic.name}`,
      href: `/assuntos/${topic.slug}/posts/${post.id}`,
    })
    grantXpDraft(draft, user.id, XP_PER_POST, reward, { posted: true })
  })
  return { post, reward }
}

export async function createReply(postId: string, content: string, code?: CodeBlock): Promise<Reward> {
  await simulateLatency()
  const user = requireCurrentUser()
  const post = read().posts.find((p) => p.id === postId)
  if (!post) throw new ServiceError("Post não encontrado.")
  const topic = assertCanParticipate(post.topicId, user.id)
  assertOpen(post)
  const reward = emptyReward()
  write((draft) => {
    const target = draft.posts.find((p) => p.id === postId)!
    target.replies.push({ id: createId("r"), authorId: user.id, content, code, likes: [], createdAt: nowIso() })
    touchDraft(target)
    if (target.authorId !== user.id) {
      draft.notifications.unshift({
        id: createId("n"),
        type: "reply",
        title: "Nova resposta no seu post",
        body: `${user.name} respondeu “${target.title}”.`,
        href: `/assuntos/${topic.slug}/posts/${target.id}`,
        target: { kind: "user", userId: target.authorId },
        readBy: [],
        createdAt: nowIso(),
      })
    }
    pushActivity(draft, { type: "reply", actorId: user.id, message: `respondeu “${target.title}”`, href: `/assuntos/${topic.slug}/posts/${target.id}` })
    grantXpDraft(draft, user.id, XP_PER_REPLY, reward, { posted: true })
  })
  return reward
}

export async function togglePostLike(postId: string) {
  await simulateLatency(100, 250)
  const user = requireCurrentUser()
  write((draft) => {
    const post = draft.posts.find((p) => p.id === postId)
    if (!post) return
    const liked = !post.likes.includes(user.id)
    post.likes = liked ? [...post.likes, user.id] : post.likes.filter((id) => id !== user.id)
    if (liked) touchDraft(post)
  })
}

export async function toggleReplyLike(postId: string, replyId: string) {
  await simulateLatency(100, 250)
  const user = requireCurrentUser()
  write((draft) => {
    const post = draft.posts.find((p) => p.id === postId)
    const reply = post?.replies.find((r) => r.id === replyId)
    if (!post || !reply) return
    const liked = !reply.likes.includes(user.id)
    reply.likes = liked ? [...reply.likes, user.id] : reply.likes.filter((id) => id !== user.id)
    if (liked) touchDraft(post)
  })
}

/** Marks (or unmarks) the best reply. Allowed for the post author, moderators and admins. */
export async function markBestReply(postId: string, replyId: string) {
  await simulateLatency()
  const user = requireCurrentUser()
  const db = read()
  const post = db.posts.find((p) => p.id === postId)
  if (!post) throw new ServiceError("Post não encontrado.")
  const topic = db.topics.find((t) => t.id === post.topicId)
  const allowed = post.authorId === user.id || user.role === "admin" || topic?.moderatorIds.includes(user.id)
  if (!allowed) throw new ServiceError("Apenas o autor do post pode marcar a melhor resposta.")

  write((draft) => {
    const target = draft.posts.find((p) => p.id === postId)!
    if (target.bestReplyId === replyId) {
      target.bestReplyId = null
      target.solved = false
      return
    }
    const isFirstTime = target.bestReplyId === null
    target.bestReplyId = replyId
    target.solved = true
    touchDraft(target)
    const reply = target.replies.find((r) => r.id === replyId)
    if (reply && isFirstTime && reply.authorId !== target.authorId) {
      findUserDraft(draft, reply.authorId).helpedCount += 1
      grantXpDraft(draft, reply.authorId, XP_BEST_REPLY)
    }
  })
}

/**
 * Background job: closes discussions with no interaction for INACTIVITY_DAYS.
 * Runs when the app opens and every minute (see `useInactivityJob`). In
 * production this is a scheduled job (cron / database scheduler).
 */
export async function closeInactivePosts(): Promise<number> {
  const now = Date.now()
  const expired = read().posts.filter((p) => p.status === "published" && isExpired(p, now))
  if (expired.length === 0) return 0
  write((draft) => {
    for (const { id } of expired) {
      const post = draft.posts.find((p) => p.id === id)
      if (!post || !isExpired(post, now)) continue
      post.closedAt = new Date(autoCloseAt(post)).toISOString()
      post.closedReason = "inactivity"
      const topic = draft.topics.find((t) => t.id === post.topicId)
      draft.notifications.unshift({
        id: createId("n"),
        type: "system",
        title: "Discussão encerrada por inatividade",
        body: `“${post.title}” ficou ${INACTIVITY_DAYS} dias sem interação e foi encerrada automaticamente.`,
        href: topic ? `/assuntos/${topic.slug}/posts/${post.id}` : undefined,
        target: { kind: "user", userId: post.authorId },
        readBy: [],
        createdAt: nowIso(),
      })
    }
  })
  return expired.length
}

/** Moderators/admins can close or reopen a discussion (reopening restarts the countdown). */
export async function setPostClosed(postId: string, closed: boolean) {
  await simulateLatency()
  const user = requireCurrentUser()
  write((draft) => {
    const post = draft.posts.find((p) => p.id === postId)
    if (!post) throw new ServiceError("Post não encontrado.")
    if (!canModerate(draft, user, post)) throw new ServiceError("Apenas a moderação pode encerrar ou reabrir discussões.")
    if (closed) {
      post.closedAt = nowIso()
      post.closedReason = "moderator"
    } else {
      post.closedAt = null
      post.closedReason = null
      post.lastActivityAt = nowIso()
    }
    pushAudit(draft, { actorId: user.id, action: closed ? "Encerrou discussão" : "Reabriu discussão", entity: "post", details: post.title })
  })
}

export async function reportContent(postId: string, replyId: string | null, reason: string, details: string) {
  await simulateLatency()
  const user = requireCurrentUser()
  write((draft) => {
    draft.reports.unshift({
      id: createId("rep"),
      postId,
      replyId,
      reporterId: user.id,
      reason,
      details,
      status: "pending",
      createdAt: nowIso(),
    })
  })
}
