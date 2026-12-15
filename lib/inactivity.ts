import type { Post } from "@/lib/mock/types"

/**
 * Discussions close automatically after a period without interaction (new
 * reply, like or best answer, from the author or anyone else). Every
 * interaction restarts the countdown. Pure functions shared by the seed, the
 * services (enforcement) and the UI.
 */
export const INACTIVITY_DAYS = 3
export const INACTIVITY_MS = INACTIVITY_DAYS * 24 * 60 * 60 * 1000

/** When the discussion closes if nobody interacts. */
export const autoCloseAt = (post: Pick<Post, "lastActivityAt">) => new Date(post.lastActivityAt).getTime() + INACTIVITY_MS

/** Inactive for too long but not persisted as closed yet (the job will close it). */
export const isExpired = (post: Pick<Post, "lastActivityAt" | "closedAt">, now: number) => !post.closedAt && now >= autoCloseAt(post)

export const isPostClosed = (post: Pick<Post, "lastActivityAt" | "closedAt">, now: number) => Boolean(post.closedAt) || isExpired(post, now)

/** Most recent interaction of a post (used to seed `lastActivityAt`). */
export function computeLastActivity(post: Pick<Post, "createdAt" | "replies">) {
  return post.replies.reduce((latest, reply) => (reply.createdAt > latest ? reply.createdAt : latest), post.createdAt)
}
