import type { Post, Topic, User } from "@/lib/mock/types"
import { read } from "./client"

export interface SearchIndex {
  topics: Topic[]
  posts: Array<{ post: Post; topic: Topic | undefined }>
  people: User[]
}

/**
 * Data for the global command palette (Ctrl+K). Filtering happens inside the
 * palette (cmdk), so this returns the searchable collections synchronously.
 * With a real backend, this would become a debounced full-text search endpoint.
 */
export function getSearchIndex(): SearchIndex {
  const db = read()
  return {
    topics: db.topics.filter((t) => t.status !== "archived"),
    posts: db.posts
      .filter((p) => p.status === "published")
      .map((post) => ({ post, topic: db.topics.find((t) => t.id === post.topicId) })),
    people: db.users.filter((u) => u.status === "active" && u.preferences.publicProfile),
  }
}
