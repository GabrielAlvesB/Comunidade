import { daysAgo, hoursAgo } from "./helpers"
import type { AppNotification } from "./types"
import { CURRENT_ADMIN_ID, CURRENT_STUDENT_ID } from "./users"

export function createNotifications(now: number): AppNotification[] {
  return [
    {
      id: "n_1",
      type: "reply",
      title: "Nova resposta no seu post",
      body: "Lucas Ferreira respondeu “Code review: meu primeiro projeto com React + TypeScript”.",
      href: "/assuntos/react/posts/post_4",
      target: { kind: "user", userId: CURRENT_STUDENT_ID },
      readBy: [],
      createdAt: hoursAgo(now, 1),
    },
    {
      id: "n_2",
      type: "announcement",
      title: "🔥 Black Week Hora de Codar",
      body: "Todos os cursos com até 55% de desconto. Aproveite antes que acabe!",
      href: "/",
      target: { kind: "all" },
      readBy: [],
      createdAt: hoursAgo(now, 5),
      authorId: CURRENT_ADMIN_ID,
    },
    {
      id: "n_3",
      type: "event",
      title: "Live amanhã às 19h",
      body: "“Novidades do React na prática” começa amanhã. Garanta seu lembrete!",
      href: "/eventos",
      target: { kind: "topic", topicId: "t_react" },
      readBy: [],
      createdAt: hoursAgo(now, 20),
    },
    {
      id: "n_4",
      type: "badge",
      title: "Conquista desbloqueada: Explorador",
      body: "Você participa de 3 ou mais assuntos. Continue explorando!",
      href: "/conquistas",
      target: { kind: "user", userId: CURRENT_STUDENT_ID },
      readBy: [CURRENT_STUDENT_ID],
      createdAt: daysAgo(now, 2),
    },
    {
      id: "n_5",
      type: "system",
      title: "Bem-vindo(a) à nova comunidade!",
      body: "Atualizamos a plataforma com desafios, ranking e eventos ao vivo.",
      target: { kind: "all" },
      readBy: [CURRENT_STUDENT_ID],
      createdAt: daysAgo(now, 6),
      authorId: CURRENT_ADMIN_ID,
    },
  ]
}
