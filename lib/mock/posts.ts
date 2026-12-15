import { autoCloseAt, computeLastActivity, INACTIVITY_MS } from "../inactivity"
import { between, createRandom, daysAgo, hoursAgo, pick, pickMany } from "./helpers"
import type { CodeBlock, Post, Reply, Topic, User } from "./types"
import { CURRENT_STUDENT_ID } from "./users"

interface PostTemplate {
  topic: string
  title: string
  content: string
  tags: string[]
  code?: CodeBlock
  solved?: boolean
}

const TEMPLATES: PostTemplate[] = [
  {
    topic: "t_react",
    title: "useEffect rodando duas vezes no modo de desenvolvimento?",
    content:
      "Meu useEffect que busca dados da API está sendo chamado duas vezes quando rodo o projeto localmente. Em produção funciona normal. Isso é bug?",
    tags: ["hooks", "useEffect"],
    code: {
      language: "tsx",
      code: `useEffect(() => {\n  fetch("/api/cursos")\n    .then((res) => res.json())\n    .then(setCursos)\n}, [])`,
    },
    solved: true,
  },
  {
    topic: "t_react",
    title: "Qual a melhor forma de gerenciar estado global em 2026?",
    content:
      "Estou começando um projeto médio e fiquei na dúvida entre Context API, Zustand e Redux Toolkit. O que vocês estão usando no dia a dia?",
    tags: ["estado", "zustand", "redux"],
  },
  {
    topic: "t_react",
    title: "Lista renderizando lenta com 2 mil itens",
    content: "Tenho uma tabela com cerca de 2 mil linhas e a digitação no filtro fica travando. Já tentei useMemo, mas não resolveu muito.",
    tags: ["performance", "virtualização"],
    solved: true,
  },
  {
    topic: "t_react",
    title: "Code review: meu primeiro projeto com React + TypeScript",
    content: "Fiz um app de lista de tarefas com filtros e persistência no localStorage. Aceito qualquer feedback sobre organização de pastas e tipagem!",
    tags: ["code-review", "typescript", "projeto"],
  },
  {
    topic: "t_node",
    title: "Como estruturar pastas numa API Express grande?",
    content: "Minha API começou pequena e agora tem mais de 40 rotas no mesmo arquivo. Qual estrutura vocês recomendam? Controllers, services, repositories?",
    tags: ["arquitetura", "express"],
    solved: true,
  },
  {
    topic: "t_node",
    title: "Erro: Cannot set headers after they are sent to the client",
    content: "Recebo esse erro de vez em quando na rota de login. Alguém já passou por isso?",
    tags: ["express", "erro"],
    code: {
      language: "js",
      code: `app.post("/login", async (req, res) => {\n  const user = await findUser(req.body.email)\n  if (!user) res.status(404).json({ error: "Não encontrado" })\n  res.json(user)\n})`,
    },
    solved: true,
  },
  {
    topic: "t_node",
    title: "JWT no cookie ou no localStorage?",
    content: "Vi opiniões muito diferentes sobre onde guardar o token. Qual a abordagem mais segura para uma SPA consumindo minha API?",
    tags: ["autenticação", "jwt", "segurança"],
  },
  {
    topic: "t_nextjs",
    title: "Diferença entre Server Actions e Route Handlers",
    content: "Quando faz mais sentido usar Server Actions e quando criar uma rota em app/api? Estou montando um formulário de contato.",
    tags: ["server-actions", "app-router"],
    solved: true,
  },
  {
    topic: "t_nextjs",
    title: "Cache não atualiza depois do deploy",
    content: "Atualizei os dados no banco mas a página continua mostrando a versão antiga. Estou usando fetch dentro de um Server Component.",
    tags: ["cache", "revalidação"],
  },
  {
    topic: "t_python",
    title: "Diferença entre lista e tupla na prática",
    content: "Entendi a teoria (uma é mutável e a outra não), mas quando eu deveria escolher uma tupla no dia a dia?",
    tags: ["iniciante", "estruturas-de-dados"],
    solved: true,
  },
  {
    topic: "t_python",
    title: "Script para renomear arquivos em massa",
    content: "Compartilhando um script que fiz para organizar minhas fotos por data. Sugestões de melhoria são bem-vindas!",
    tags: ["automação", "projeto"],
    code: {
      language: "python",
      code: `from pathlib import Path\n\nfor i, arquivo in enumerate(sorted(Path("fotos").glob("*.jpg"))):\n    arquivo.rename(arquivo.with_name(f"foto_{i:03}.jpg"))`,
    },
  },
  {
    topic: "t_python",
    title: "FastAPI ou Django para o meu primeiro back-end?",
    content: "Quero criar uma API para um projeto de portfólio. Qual dos dois é mais tranquilo para quem está começando?",
    tags: ["fastapi", "django"],
  },
  {
    topic: "t_javascript",
    title: "Não entendo a diferença entre == e ===",
    content: "Sempre usei == e funcionava. Por que todo mundo fala para usar ===?",
    tags: ["fundamentos"],
    solved: true,
  },
  {
    topic: "t_javascript",
    title: "Como funciona o async/await por baixo dos panos?",
    content: "Sei usar, mas queria entender o que realmente acontece com o event loop quando uso await.",
    tags: ["assíncrono", "event-loop"],
    code: {
      language: "js",
      code: `async function carregar() {\n  console.log("1")\n  await Promise.resolve()\n  console.log("3")\n}\ncarregar()\nconsole.log("2")`,
    },
  },
  {
    topic: "t_javascript",
    title: "Exercício: inverter uma string sem usar reverse()",
    content: "Consegui com um for, mas queria ver outras soluções criativas da galera!",
    tags: ["exercício", "lógica"],
  },
  {
    topic: "t_db",
    title: "Quando usar índice composto?",
    content: "Tenho uma consulta filtrando por status e data de criação que está lenta. Criar um índice para cada coluna resolve ou preciso de um composto?",
    tags: ["postgresql", "performance"],
    code: { language: "sql", code: `SELECT * FROM pedidos\nWHERE status = 'pago'\n  AND criado_em > now() - interval '30 days'\nORDER BY criado_em DESC;` },
    solved: true,
  },
  {
    topic: "t_db",
    title: "Prisma vs SQL puro: vale a pena?",
    content: "Para projetos pequenos, um ORM ajuda ou atrapalha o aprendizado de SQL?",
    tags: ["prisma", "orm"],
  },
  {
    topic: "t_dados",
    title: "Como tratar valores nulos no Pandas?",
    content: "Meu dataset tem várias colunas com valores faltando. É melhor remover as linhas ou preencher com a média?",
    tags: ["pandas", "limpeza-de-dados"],
    solved: true,
  },
  {
    topic: "t_dados",
    title: "Dashboard de vendas que fiz no fim de semana",
    content: "Usei um dataset público de e-commerce e montei um painel com os principais KPIs. O que vocês acrescentariam?",
    tags: ["projeto", "visualização"],
  },
  {
    topic: "t_mobile",
    title: "Expo ou React Native CLI em 2026?",
    content: "Vou começar um app pessoal. Ainda existe motivo para não usar Expo?",
    tags: ["expo", "react-native"],
    solved: true,
  },
  {
    topic: "t_carreira",
    title: "Consegui minha primeira vaga! 🎉 Compartilhando o processo",
    content:
      "Depois de 8 meses estudando e 47 candidaturas, fui contratado como dev júnior. Vou contar o que funcionou para mim: portfólio com 3 projetos bem feitos, LinkedIn ativo e muita prática de entrevista.",
    tags: ["primeira-vaga", "relato"],
  },
  {
    topic: "t_carreira",
    title: "Meu currículo não passa da triagem. Alguém revisa?",
    content: "Já mandei para mais de 30 vagas e não recebi retorno. Será que o problema é o formato do currículo?",
    tags: ["currículo", "feedback"],
  },
  {
    topic: "t_carreira",
    title: "Como responder 'qual sua pretensão salarial?'",
    content: "Sempre travo nessa pergunta nas entrevistas. Como vocês pesquisam e respondem?",
    tags: ["entrevista", "salário"],
    solved: true,
  },
  {
    topic: "t_devops",
    title: "Docker Compose para ambiente de desenvolvimento",
    content: "Compartilhando meu docker-compose com Postgres, Redis e a API rodando com hot reload.",
    tags: ["docker", "ambiente"],
  },
]

const REPLY_TEXTS = [
  "Isso acontece por causa do StrictMode no React 18+. Ele monta o componente duas vezes em dev para ajudar a encontrar efeitos sem cleanup.",
  "Tive o mesmo problema semana passada! O que resolveu pra mim foi revisar a lista de dependências.",
  "Recomendo dar uma olhada na documentação oficial, tem uma seção só sobre isso.",
  "Boa pergunta! Eu separaria em camadas: rotas → controllers → services. Facilita muito os testes.",
  "Faltou um return depois de enviar a resposta. Sem ele, o código continua executando e tenta responder de novo.",
  "Parabéns pelo projeto! Uma sugestão: extraia essa lógica para um hook customizado.",
  "Eu usaria um índice composto (status, criado_em), na ordem do filtro mais seletivo.",
  "Depende muito do contexto. Para projetos pequenos, Context resolve bem.",
  "Muito bom! Salvei aqui para consultar depois 🙌",
  "Já tentou rodar com o modo debug ativado? Ajuda bastante a enxergar o que está acontecendo.",
  "Na minha experiência, o mais importante é consistência. Escolhe uma abordagem e documenta para o time.",
  "Valeu por compartilhar! Me ajudou demais.",
]

export function createPosts(now: number, users: User[], topics: Topic[]): Post[] {
  const random = createRandom(99)
  const activeUsers = users.filter((u) => u.status === "active")
  const userIds = activeUsers.map((u) => u.id)

  return TEMPLATES.map((template, index) => {
    const topic = topics.find((t) => t.id === template.topic)!
    const authorId = index === 3 || index === 14 ? CURRENT_STUDENT_ID : pick(random, topic.memberIds.length ? topic.memberIds : userIds)
    const createdAt = index < 4 ? hoursAgo(now, 2 + index * 5) : daysAgo(now, between(random, 1, 40), between(random, 0, 20))
    const replyCount = between(random, 0, 6)
    const replies: Reply[] = Array.from({ length: replyCount }).map((_, replyIndex) => ({
      id: `r_${index}_${replyIndex}`,
      authorId: pick(random, userIds.filter((id) => id !== authorId)),
      content: replyIndex === 0 && template.solved ? REPLY_TEXTS[index % 5 === 0 ? 0 : 4] : pick(random, REPLY_TEXTS),
      likes: pickMany(random, userIds, between(random, 0, 8)),
      createdAt: new Date(new Date(createdAt).getTime() + (replyIndex + 1) * 1000 * 60 * 47).toISOString(),
    }))
    const solved = Boolean(template.solved && replies.length > 0)

    // Most discussions had a recent interaction (reply or like); the rest went
    // quiet for more than INACTIVITY_DAYS and were closed automatically.
    let lastActivityAt = computeLastActivity({ createdAt, replies })
    const keepAlive = index < 4 || random() < 0.65
    if (keepAlive && now - new Date(lastActivityAt).getTime() > INACTIVITY_MS) lastActivityAt = hoursAgo(now, between(random, 2, 60))
    const closedAt = now >= autoCloseAt({ lastActivityAt }) ? new Date(autoCloseAt({ lastActivityAt })).toISOString() : null

    return {
      id: `post_${index + 1}`,
      topicId: template.topic,
      authorId,
      title: template.title,
      content: template.content,
      code: template.code,
      tags: template.tags,
      likes: pickMany(random, userIds, between(random, 0, 12)),
      baseLikes: between(random, 0, 40),
      replies,
      solved,
      bestReplyId: solved ? replies[0].id : null,
      status: "published" as const,
      createdAt,
      lastActivityAt,
      closedAt,
      closedReason: closedAt ? ("inactivity" as const) : null,
    }
  })
}
