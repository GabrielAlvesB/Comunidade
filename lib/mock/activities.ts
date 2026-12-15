import { daysAgo, hoursAgo } from "./helpers"
import type { Activity, AuditLog } from "./types"
import { CURRENT_ADMIN_ID } from "./users"

/** Community activity feed (shown on the Home). */
export function createActivities(now: number): Activity[] {
  return [
    { id: "a_1", type: "challenge", actorId: "u_juhrocha", message: "concluiu o desafio “Landing page responsiva”", href: "/desafios", createdAt: hoursAgo(now, 0.3) },
    { id: "a_2", type: "post", actorId: "u_pedrohdev", message: "publicou “JWT no cookie ou no localStorage?” em Node.js", href: "/assuntos/node-js/posts/post_7", createdAt: hoursAgo(now, 1) },
    { id: "a_3", type: "badge", actorId: "u_camilasantos", message: "desbloqueou a conquista “7 dias de streak” 🔥", href: "/conquistas", createdAt: hoursAgo(now, 2) },
    { id: "a_4", type: "join", actorId: "u_thiagorib", message: "entrou no assunto Análise de Dados", href: "/assuntos/analise-de-dados", createdAt: hoursAgo(now, 3) },
    { id: "a_5", type: "reply", actorId: "u_anabia", message: "respondeu “Qual a melhor forma de gerenciar estado global?”", href: "/assuntos/react/posts/post_2", createdAt: hoursAgo(now, 4) },
    { id: "a_6", type: "level", actorId: "u_rafacodes", message: "subiu para o nível 8 🚀", createdAt: hoursAgo(now, 6) },
    { id: "a_7", type: "event", actorId: "u_biacarvalho", message: "se inscreveu na live “Novidades do React na prática”", href: "/eventos", createdAt: hoursAgo(now, 8) },
    { id: "a_8", type: "post", actorId: "u_lucasf", message: "publicou “Consegui minha primeira vaga! 🎉” em Carreira Dev", href: "/assuntos/carreira-dev/posts/post_21", createdAt: daysAgo(now, 1) },
  ]
}

/** Admin audit log. */
export function createAuditLogs(now: number): AuditLog[] {
  return [
    { id: "log_1", actorId: CURRENT_ADMIN_ID, action: "Criou promoção", entity: "promocao", details: "Formação Full Stack JavaScript", createdAt: daysAgo(now, 3) },
    { id: "log_2", actorId: CURRENT_ADMIN_ID, action: "Fechou inscrições", entity: "assunto", details: "DevOps & Cloud", createdAt: daysAgo(now, 3, 2) },
    { id: "log_3", actorId: "u_pedrohdev", action: "Suspendeu usuário", entity: "usuario", details: "@isanunes por violação das regras", createdAt: daysAgo(now, 5) },
    { id: "log_4", actorId: CURRENT_ADMIN_ID, action: "Aprovou denúncia", entity: "post", details: "Script para renomear arquivos em massa", createdAt: daysAgo(now, 3, 5) },
    { id: "log_5", actorId: CURRENT_ADMIN_ID, action: "Enviou comunicado", entity: "comunicado", details: "Bem-vindo(a) à nova comunidade! → Todos", createdAt: daysAgo(now, 6) },
    { id: "log_6", actorId: CURRENT_ADMIN_ID, action: "Criou desafio", entity: "desafio", details: "API de tarefas com autenticação", createdAt: daysAgo(now, 2) },
  ]
}
