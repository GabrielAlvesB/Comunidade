import { hoursAgo } from "./helpers"
import type { ChatChannel, ChatMessage, User } from "./types"
import { CURRENT_ADMIN_ID } from "./users"

type Line = [channel: ChatChannel, author: number | "admin", hoursAgo: number, content: string, replyTo?: number]

/** Conversation of the VIP area. Authors are indexes of the VIP/Elite members list. */
const SCRIPT: Line[] = [
  ["geral", 0, 50, "Bom dia, pessoal! Alguém mais vai participar do desafio de Natal? Tô pensando em fazer o calendário com animação de flip nas portinhas 🎄"],
  ["geral", 1, 49.5, "Eu vou! Vou tentar fazer só com CSS, sem JS pra animação.", 0],
  ["geral", "admin", 49, "Amei a ideia das duas abordagens! Lembrando que a regra de datas é o critério com mais peso, então capricha nela 😉", 0],
  ["geral", 2, 30, "Gente, terminei o módulo de testes da formação e finalmente entendi mocks. Valeu pela indicação do material, @marina!"],
  ["geral", "admin", 29.6, "Que demais! Se quiser, posta um resumo no assunto de Node.js, vai ajudar muita gente.", 3],
  ["geral", 3, 6, "Quem tá online pra um pair programming rápido hoje à noite? Quero revisar meu projeto do Kanban."],
  ["geral", 0, 5.5, "Topo! 20h?", 5],
  ["geral", 3, 5.2, "Fechado 🙌", 6],
  ["carreira", 1, 70, "Fiz minha primeira entrevista técnica ontem. Travei no live coding, mas o recrutador elogiou eu ter falado o raciocínio em voz alta."],
  ["carreira", "admin", 69, "Isso conta muito! Na mentoria do mês que vem vamos simular live coding. Anota as perguntas que te fizeram pra gente usar.", 8],
  ["carreira", 4, 26, "Alguém tem dica de como apresentar projetos pessoais no LinkedIn sem parecer que tá se gabando?"],
  ["carreira", 2, 25, "Conta o problema que você resolveu e o que aprendeu, não só a stack. Funcionou pra mim!", 10],
  ["carreira", "admin", 24.5, "Assino embaixo. E coloca um GIF curto do projeto funcionando: chama muito mais atenção que um print.", 10],
  ["carreira", 5, 3, "Atualizei meu currículo com o modelo do material de carreira. Alguém topa dar uma olhada?"],
  ["vagas", "admin", 90, "📌 Lembrete: neste canal só vale vaga com faixa salarial e modelo de trabalho (remoto/híbrido/presencial). Vagas sem essas informações serão removidas."],
  ["vagas", 4, 40, "Vaga de estágio em front-end, remoto, bolsa de R$ 1.800. Stack: React + TypeScript. Me chama que passo o contato da recrutadora."],
  ["vagas", 1, 39, "Valeu! Te chamei no privado.", 15],
  ["vagas", 5, 12, "Dev júnior back-end (Node.js), híbrido em Recife, R$ 4.000 a R$ 5.000. Processo com teste técnico de 3 dias."],
]

export function createChatMessages(now: number, users: User[]): ChatMessage[] {
  const members = users.filter((u) => u.role === "student" && u.status === "active" && (u.subscription?.tier === "vip" || u.subscription?.tier === "elite"))
  if (members.length === 0) return []
  return SCRIPT.map(([channel, author, hours, content, replyTo], index) => ({
    id: `msg_${index}`,
    channel,
    authorId: author === "admin" ? CURRENT_ADMIN_ID : members[author % members.length].id,
    content,
    replyToId: replyTo == null ? null : `msg_${replyTo}`,
    createdAt: hoursAgo(now, hours),
  }))
}
