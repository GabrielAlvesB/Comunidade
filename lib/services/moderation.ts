import type { Post, Report, ReportStatus, Topic, User } from "@/lib/mock/types"
import { createId } from "@/lib/utils"
import { findUserDraft, nowIso, pushAudit, read, requireAdmin, ServiceError, simulateLatency, write } from "./client"

export interface ReportDetails {
  report: Report
  post: Post | undefined
  topic: Topic | undefined
  author: User | undefined
  reporter: User | undefined
  /** text of the reported reply, when the report targets a reply */
  replyContent?: string
}

export async function listReports(): Promise<ReportDetails[]> {
  await simulateLatency()
  const db = read()
  return db.reports.map((report) => {
    const post = db.posts.find((p) => p.id === report.postId)
    const reply = report.replyId ? post?.replies.find((r) => r.id === report.replyId) : undefined
    const authorId = reply ? reply.authorId : post?.authorId
    return {
      report,
      post,
      topic: db.topics.find((t) => t.id === post?.topicId),
      author: db.users.find((u) => u.id === authorId),
      reporter: db.users.find((u) => u.id === report.reporterId),
      replyContent: reply?.content,
    }
  })
}

export async function resolveReport(id: string, action: Exclude<ReportStatus, "pending">) {
  await simulateLatency()
  const admin = requireAdmin()
  write((draft) => {
    const report = draft.reports.find((r) => r.id === id)
    if (!report) throw new ServiceError("Denúncia não encontrada.")
    const post = draft.posts.find((p) => p.id === report.postId)
    report.status = action
    report.resolvedAt = nowIso()
    report.resolvedBy = admin.id

    if (action === "removed" && post) {
      if (report.replyId) post.replies = post.replies.filter((r) => r.id !== report.replyId)
      else post.status = "removed"
    }

    if (action === "warned" && post) {
      const authorId = report.replyId ? post.replies.find((r) => r.id === report.replyId)?.authorId : post.authorId
      if (authorId) {
        findUserDraft(draft, authorId).warnings += 1
        draft.notifications.unshift({
          id: createId("n"),
          type: "warning",
          title: "Você recebeu uma advertência",
          body: `Seu conteúdo em “${post.title}” foi denunciado por: ${report.reason}. Revise as regras da comunidade.`,
          target: { kind: "user", userId: authorId },
          readBy: [],
          createdAt: nowIso(),
          authorId: admin.id,
        })
      }
    }

    const actionLabel = { approved: "Manteve conteúdo (denúncia rejeitada)", removed: "Removeu conteúdo", warned: "Advertiu autor" }[action]
    pushAudit(draft, { actorId: admin.id, action: actionLabel, entity: "post", details: post?.title ?? report.postId })
  })
}
