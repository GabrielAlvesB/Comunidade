import { daysAgo, daysFromNow } from "./helpers"
import { mockupImage } from "./placeholder-images"
import type { Badge, Challenge } from "./types"
import { CURRENT_STUDENT_ID } from "./users"

const DEFAULT_DELIVERY = "Envie o link do repositório público no GitHub (com README explicando como rodar). Link do deploy é opcional, mas conta pontos."
const DEFAULT_RULES =
  "Individual. Envios até o prazo (horário de Brasília). Critérios: funcionamento (40%), organização do código (30%), README (20%) e capricho visual (10%)."

type ChallengeSeed = Omit<Challenge, "deliverable" | "rules" | "restrictions" | "exampleImages" | "season" | "badgeId"> &
  Partial<Pick<Challenge, "deliverable" | "rules" | "restrictions" | "exampleImages" | "season" | "badgeId">>

export function createChallenges(now: number): Challenge[] {
  const seeds: ChallengeSeed[] = [
    {
      id: "c_natal",
      title: "Calendário do advento interativo",
      description:
        "Edição de Natal! Crie um calendário do advento com 24 portinhas: cada uma revela uma dica de programação e só pode ser aberta no dia certo.",
      deliverable: "Link do repositório no GitHub + link do deploy (qualquer hospedagem gratuita). Inclua um GIF do calendário no README.",
      rules:
        "Vale até 24/12. Portinhas de dias futuros ficam travadas (use a data do sistema). Critérios: regra de datas correta (40%), animação ao abrir (30%), responsividade (30%).",
      restrictions: "Sem bibliotecas de calendário prontas. CSS puro ou Tailwind, nada de templates prontos. Precisa funcionar no celular.",
      exampleImages: [mockupImage("calendar", 350), mockupImage("terminal", 350)],
      season: "Natal 2026",
      badgeId: "season-c_natal",
      difficulty: "medio",
      xp: 400,
      tags: ["JavaScript", "CSS", "Datas"],
      startsAt: daysAgo(now, 3),
      deadline: daysFromNow(now, 9),
      baseParticipants: 268,
      joinedIds: [],
      submissions: {},
      weekly: false,
    },
    {
      id: "c_retro",
      title: "Retrospectiva dev 2026",
      description: "Monte um dashboard com a sua retrospectiva do ano: commits por mês, linguagens mais usadas e as conquistas do ano na comunidade.",
      deliverable: "Repositório público + print do dashboard no README. Os dados podem vir da API pública do GitHub ou de um JSON seu.",
      rules: "Prazo até 05/01. Critérios: escolha dos gráficos (35%), clareza dos dados (35%), código (30%). Os 10 melhores aparecem na live de abertura de 2027.",
      restrictions: "Pelo menos 3 visualizações diferentes. Não use dados fictícios de terceiros: os números têm que ser seus.",
      exampleImages: [mockupImage("dashboard", 200)],
      season: "Virada 2026/2027",
      badgeId: "season-c_retro",
      difficulty: "facil",
      xp: 250,
      tags: ["Dados", "Gráficos", "API"],
      startsAt: daysAgo(now, 1),
      deadline: daysFromNow(now, 21),
      baseParticipants: 94,
      joinedIds: [],
      submissions: {},
      weekly: false,
    },
    {
      id: "c_todo_api",
      title: "API de tarefas com autenticação",
      description:
        "Crie uma API REST de tarefas com cadastro, login via JWT e CRUD completo. Bônus: testes automatizados e documentação com Swagger.",
      restrictions: "Senhas sempre com hash. Nada de guardar o token no banco. Qualquer framework Node.js.",
      exampleImages: [mockupImage("terminal", 150)],
      difficulty: "medio",
      xp: 300,
      tags: ["Node.js", "API", "JWT"],
      startsAt: daysAgo(now, 2),
      deadline: daysFromNow(now, 5, 6),
      baseParticipants: 184,
      joinedIds: [],
      submissions: {},
      weekly: true,
    },
    {
      id: "c_landing",
      title: "Landing page responsiva",
      description:
        "Recrie uma landing page a partir de um layout no Figma usando HTML, CSS e um pouco de JavaScript. Precisa funcionar bem no celular!",
      restrictions: "Sem frameworks de UI prontos (Bootstrap e afins). Imagens otimizadas (máx. 200 KB cada).",
      exampleImages: [mockupImage("landing", 265)],
      difficulty: "facil",
      xp: 120,
      tags: ["HTML", "CSS", "Responsivo"],
      startsAt: daysAgo(now, 4),
      deadline: daysFromNow(now, 3),
      baseParticipants: 412,
      joinedIds: [CURRENT_STUDENT_ID],
      submissions: {},
      weekly: false,
    },
    {
      id: "c_kanban",
      title: "Quadro Kanban com drag and drop",
      description: "Construa um quadro Kanban em React com colunas, cartões arrastáveis e persistência no localStorage.",
      restrictions: "Acessível pelo teclado (mover cartões sem mouse). Pode usar bibliotecas de drag and drop.",
      exampleImages: [mockupImage("kanban", 265), mockupImage("kanban", 190)],
      difficulty: "dificil",
      xp: 500,
      tags: ["React", "TypeScript", "DnD"],
      startsAt: daysAgo(now, 1),
      deadline: daysFromNow(now, 9),
      baseParticipants: 97,
      joinedIds: [],
      submissions: {},
      weekly: false,
      access: { minPlan: "vip", price: null },
    },
    {
      id: "c_sql",
      title: "Desafio SQL: relatório de vendas",
      description:
        "A partir do banco de exemplo, escreva consultas para gerar o relatório mensal de vendas por categoria e o top 5 clientes.",
      deliverable: "Um arquivo .sql com as consultas comentadas + print do resultado de cada uma.",
      restrictions: "Somente SQL (PostgreSQL). Nada de processar os dados em outra linguagem.",
      difficulty: "medio",
      xp: 250,
      tags: ["SQL", "PostgreSQL"],
      startsAt: daysAgo(now, 3),
      deadline: daysFromNow(now, 4),
      baseParticipants: 143,
      joinedIds: [],
      submissions: {},
      weekly: false,
    },
    {
      id: "c_pandas",
      title: "Análise exploratória com Pandas",
      description: "Analise um dataset de filmes e responda 8 perguntas usando Pandas e gráficos.",
      deliverable: "Notebook (.ipynb) no GitHub com as respostas e os gráficos já renderizados.",
      difficulty: "facil",
      xp: 150,
      tags: ["Python", "Pandas", "Dados"],
      startsAt: daysAgo(now, 12),
      deadline: daysFromNow(now, 1),
      baseParticipants: 220,
      joinedIds: [CURRENT_STUDENT_ID],
      submissions: {
        [CURRENT_STUDENT_ID]: { url: "https://github.com/gabriel-dev/analise-filmes", submittedAt: daysAgo(now, 3) },
      },
      weekly: false,
    },
    {
      id: "c_cli",
      title: "CLI de conversão de moedas",
      description: "Crie uma ferramenta de linha de comando que converte moedas consumindo uma API pública.",
      exampleImages: [mockupImage("terminal", 120)],
      difficulty: "facil",
      xp: 100,
      tags: ["Node.js", "CLI"],
      startsAt: daysAgo(now, 20),
      deadline: daysAgo(now, 6),
      baseParticipants: 301,
      joinedIds: [CURRENT_STUDENT_ID],
      submissions: {
        [CURRENT_STUDENT_ID]: { url: "https://github.com/gabriel-dev/conversor-cli", submittedAt: daysAgo(now, 8) },
      },
      weekly: false,
    },
    {
      id: "c_chat",
      title: "Chat em tempo real com WebSockets",
      description: "Implemente salas de chat com WebSockets, indicador de digitação e histórico de mensagens.",
      exampleImages: [mockupImage("chat", 30)],
      difficulty: "dificil",
      xp: 450,
      tags: ["WebSocket", "Node.js", "React"],
      startsAt: daysAgo(now, 25),
      deadline: daysAgo(now, 11),
      baseParticipants: 76,
      joinedIds: [],
      submissions: {},
      weekly: false,
      access: { minPlan: "elite", price: null },
    },
  ]

  return seeds.map((seed) => ({
    deliverable: DEFAULT_DELIVERY,
    rules: DEFAULT_RULES,
    restrictions: "",
    exampleImages: [],
    season: null,
    badgeId: null,
    access: { minPlan: "pro", price: null },
    ...seed,
  }))
}

/** Limited-edition achievements of the seasonal challenges. */
export function createSeasonalBadges(): Badge[] {
  return [
    {
      id: "season-c_natal",
      name: "Elfo do Código",
      description: "Concluiu o desafio de Natal 2026: calendário do advento interativo.",
      hint: "Conclua o desafio “Calendário do advento interativo” até o prazo.",
      icon: "Gift",
      tone: "pink",
      challengeId: "c_natal",
      season: "Natal 2026",
    },
    {
      id: "season-c_retro",
      name: "Retrospectiva 2026",
      description: "Fechou o ano montando sua retrospectiva dev.",
      hint: "Conclua o desafio “Retrospectiva dev 2026” até o prazo.",
      icon: "PartyPopper",
      tone: "amber",
      challengeId: "c_retro",
      season: "Virada 2026/2027",
    },
  ]
}
