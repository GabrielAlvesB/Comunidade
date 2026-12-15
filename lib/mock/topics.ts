import { createRandom, daysAgo, pickMany } from "./helpers"
import type { Material, Topic, User } from "./types"
import { CURRENT_ADMIN_ID, CURRENT_STUDENT_ID } from "./users"

const DEFAULT_RULES = [
  "Seja respeitoso(a): críticas ao código, nunca à pessoa.",
  "Antes de perguntar, pesquise se a dúvida já foi respondida.",
  "Compartilhe o código com blocos formatados, nada de print de tela.",
  "Marque a melhor resposta quando sua dúvida for resolvida.",
]

function materials(prefix: string, items: Array<[string, Material["kind"], string?]>): Material[] {
  return items.map(([title, kind, size], index) => ({
    id: `${prefix}_m${index}`,
    title,
    kind,
    url: kind === "repo" ? "https://github.com/exemplo/repositorio" : "https://example.com/material",
    size,
  }))
}

type TopicSeed = Omit<Topic, "memberIds" | "moderatorIds" | "rules" | "createdAt" | "status"> & {
  extraMembers?: string[]
  status?: Topic["status"]
}

const SEEDS: TopicSeed[] = [
  {
    id: "t_react",
    slug: "react",
    name: "React",
    description: "Componentes, hooks, estado e todo o ecossistema React.",
    longDescription:
      "O lugar para tirar dúvidas sobre React: hooks, gerenciamento de estado, performance, testes e boas práticas. Compartilhe projetos e peça code review!",
    icon: "Atom",
    cover: "ocean",
    category: "front-end",
    level: "intermediario",
    baseMembers: 1824,
    trending: true,
    materials: materials("react", [
      ["Guia de hooks avançados", "pdf", "2,4 MB"],
      ["Template de projeto com Vite + TS", "repo"],
      ["Aula: React Server Components explicado", "video"],
      ["Documentação oficial do React", "link"],
    ]),
    extraMembers: [CURRENT_STUDENT_ID],
  },
  {
    id: "t_node",
    slug: "node-js",
    name: "Node.js",
    description: "APIs, Express, Fastify, filas e tudo que roda no servidor com JS.",
    longDescription:
      "Discussões sobre back-end com Node.js: construção de APIs REST e GraphQL, autenticação, filas, testes e deploy.",
    icon: "Server",
    cover: "terminal",
    category: "back-end",
    level: "intermediario",
    baseMembers: 1290,
    trending: true,
    materials: materials("node", [
      ["Checklist de segurança para APIs", "pdf", "1,1 MB"],
      ["Boilerplate API Node + Prisma", "repo"],
      ["Aula: Streams na prática", "video"],
    ]),
    extraMembers: [CURRENT_STUDENT_ID],
  },
  {
    id: "t_nextjs",
    slug: "next-js",
    name: "Next.js",
    description: "App Router, Server Components, cache e deploy de apps Next.",
    longDescription:
      "Tudo sobre Next.js moderno: App Router, Server Actions, estratégias de cache, autenticação e otimização de performance.",
    icon: "Triangle",
    cover: "midnight",
    category: "front-end",
    level: "avancado",
    baseMembers: 964,
    trending: true,
    materials: materials("next", [
      ["Mapa mental do App Router", "pdf", "860 KB"],
      ["Starter Next.js + shadcn/ui", "repo"],
    ]),
  },
  {
    id: "t_python",
    slug: "python",
    name: "Python",
    description: "Da sintaxe básica a automações, APIs e ciência de dados.",
    longDescription:
      "Comunidade de Python para todos os níveis. Scripts, automações, FastAPI, Django e muito mais.",
    icon: "FileCode2",
    cover: "lime",
    category: "back-end",
    level: "iniciante",
    baseMembers: 1530,
    trending: false,
    materials: materials("py", [
      ["Exercícios de lógica com Python", "pdf", "3,2 MB"],
      ["Aula: List comprehensions", "video"],
      ["Documentação oficial do Python", "link"],
    ]),
  },
  {
    id: "t_javascript",
    slug: "javascript",
    name: "JavaScript do Zero",
    description: "Fundamentos de JS para quem está começando agora.",
    longDescription:
      "Para quem está dando os primeiros passos: variáveis, funções, arrays, DOM e assincronismo, sem medo de perguntar.",
    icon: "Braces",
    cover: "sunset",
    category: "front-end",
    level: "iniciante",
    baseMembers: 2410,
    trending: false,
    materials: materials("js", [
      ["Apostila de fundamentos", "pdf", "4,8 MB"],
      ["50 exercícios resolvidos", "repo"],
    ]),
    extraMembers: [CURRENT_STUDENT_ID],
  },
  {
    id: "t_db",
    slug: "banco-de-dados",
    name: "Banco de Dados",
    description: "SQL, modelagem, PostgreSQL, MongoDB e ORMs.",
    longDescription:
      "Modelagem de dados, consultas SQL, índices, transações e ORMs como Prisma e TypeORM.",
    icon: "Database",
    cover: "violet",
    category: "dados",
    level: "intermediario",
    baseMembers: 812,
    trending: false,
    materials: materials("db", [
      ["Cheatsheet de SQL", "pdf", "540 KB"],
      ["Aula: Índices e EXPLAIN", "video"],
    ]),
  },
  {
    id: "t_dados",
    slug: "analise-de-dados",
    name: "Análise de Dados",
    description: "Pandas, visualização, estatística e dashboards.",
    longDescription:
      "Espaço para quem trabalha (ou quer trabalhar) com dados: Pandas, Power BI, estatística e storytelling com dados.",
    icon: "ChartColumn",
    cover: "aurora",
    category: "dados",
    level: "intermediario",
    baseMembers: 640,
    trending: true,
    materials: materials("dados", [["Datasets públicos para praticar", "link"]]),
  },
  {
    id: "t_mobile",
    slug: "mobile",
    name: "Mobile",
    description: "React Native, Flutter e desenvolvimento de apps.",
    longDescription:
      "Desenvolvimento mobile multiplataforma com React Native e Flutter: navegação, estado, publicação nas lojas.",
    icon: "Smartphone",
    cover: "pink",
    category: "mobile",
    level: "intermediario",
    baseMembers: 530,
    trending: false,
    materials: materials("mobile", [["Guia de publicação na Play Store", "pdf", "1,9 MB"]]),
  },
  {
    id: "t_carreira",
    slug: "carreira-dev",
    name: "Carreira Dev",
    description: "Currículo, entrevistas, LinkedIn e primeira vaga.",
    longDescription:
      "Dicas de carreira, revisão de currículo e portfólio, simulações de entrevista e relatos de quem conseguiu a primeira vaga.",
    icon: "Briefcase",
    cover: "sunset",
    category: "carreira",
    level: "iniciante",
    baseMembers: 3105,
    trending: true,
    materials: materials("carreira", [
      ["Modelo de currículo para devs", "pdf", "320 KB"],
      ["Roteiro de estudos para entrevistas", "link"],
    ]),
    extraMembers: [CURRENT_STUDENT_ID],
  },
  {
    id: "t_devops",
    slug: "devops-e-cloud",
    name: "DevOps & Cloud",
    description: "Docker, CI/CD, AWS e infraestrutura como código.",
    longDescription: "Containers, pipelines, observabilidade e cloud. Para quem quer ir além do localhost.",
    icon: "Cloud",
    cover: "ocean",
    category: "back-end",
    level: "avancado",
    baseMembers: 410,
    trending: false,
    status: "closed",
    materials: materials("devops", [["Docker para devs", "pdf", "2,0 MB"]]),
  },
  {
    id: "t_formacao",
    slug: "formacao-full-stack",
    name: "Formação Full Stack (pré-lançamento)",
    description: "Acesso antecipado à nova formação: aulas em primeira mão e conversa direta com os instrutores.",
    longDescription:
      "A turma de pré-lançamento da Formação Full Stack. Quem entra agora assiste aos primeiros módulos antes de todo mundo, dá feedback sobre o conteúdo e ajuda a moldar a formação.",
    icon: "GraduationCap",
    cover: "aurora",
    category: "carreira",
    level: "intermediario",
    baseMembers: 138,
    trending: true,
    materials: materials("formacao", [
      ["Módulo 0: boas-vindas e roteiro", "video"],
      ["Ementa completa da formação", "pdf", "640 KB"],
    ]),
  },
]

export function createTopics(now: number, users: User[]): Topic[] {
  const random = createRandom(7)
  const studentIds = users.filter((u) => u.id !== CURRENT_STUDENT_ID && u.id !== CURRENT_ADMIN_ID).map((u) => u.id)

  return SEEDS.map((seed, index) => {
    const { extraMembers = [], status = "open", ...topic } = seed
    const members = pickMany(random, studentIds, 6 + Math.floor(random() * 10))
    const moderators = [CURRENT_ADMIN_ID, members[0]]
    return {
      ...topic,
      status,
      memberIds: Array.from(new Set([...moderators, ...members, ...extraMembers])),
      moderatorIds: moderators,
      rules: DEFAULT_RULES,
      createdAt: daysAgo(now, 400 - index * 30),
    }
  })
}
