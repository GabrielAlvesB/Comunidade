import { daysAgo, hoursAgo } from "./helpers"
import type { Report } from "./types"

export function createReports(now: number): Report[] {
  return [
    {
      id: "rep_1",
      postId: "post_7",
      replyId: null,
      reporterId: "u_lucasf",
      reason: "Spam ou autopromoção",
      details: "O autor colocou link para um curso pago externo no meio da discussão.",
      status: "pending",
      createdAt: hoursAgo(now, 3),
    },
    {
      id: "rep_2",
      postId: "post_22",
      replyId: null,
      reporterId: "u_camilasantos",
      reason: "Conteúdo fora do tema",
      details: "Post não tem relação com carreira, parece propaganda.",
      status: "pending",
      createdAt: hoursAgo(now, 9),
    },
    {
      id: "rep_3",
      postId: "post_2",
      replyId: null,
      reporterId: "u_rafacodes",
      reason: "Linguagem ofensiva",
      details: "Comentário desrespeitoso com quem está começando.",
      status: "pending",
      createdAt: daysAgo(now, 1),
    },
    {
      id: "rep_4",
      postId: "post_12",
      replyId: null,
      reporterId: "u_larimendes",
      reason: "Informação incorreta",
      details: "",
      status: "approved",
      createdAt: daysAgo(now, 4),
      resolvedAt: daysAgo(now, 3),
      resolvedBy: "u_marina",
    },
  ]
}
