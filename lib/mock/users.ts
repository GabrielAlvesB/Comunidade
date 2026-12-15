import { between, createRandom, daysAgo, hoursAgo, pick, pickMany } from "./helpers"
import type { CoverKey, User } from "./types"

export const CURRENT_STUDENT_ID = "u_gabriel"
export const CURRENT_ADMIN_ID = "u_marina"

export const STACK_OPTIONS = [
  "JavaScript",
  "TypeScript",
  "React",
  "Next.js",
  "Node.js",
  "Python",
  "Django",
  "FastAPI",
  "Java",
  "Spring",
  "C#",
  ".NET",
  "Go",
  "PHP",
  "Laravel",
  "SQL",
  "PostgreSQL",
  "MongoDB",
  "Prisma",
  "Docker",
  "AWS",
  "Git",
  "Tailwind CSS",
  "Vue",
  "Angular",
  "React Native",
  "Flutter",
  "Kotlin",
  "Swift",
  "Pandas",
  "Power BI",
] as const

const CITIES = [
  "São Paulo, SP",
  "Rio de Janeiro, RJ",
  "Belo Horizonte, MG",
  "Curitiba, PR",
  "Porto Alegre, RS",
  "Recife, PE",
  "Salvador, BA",
  "Fortaleza, CE",
  "Florianópolis, SC",
  "Goiânia, GO",
  "Brasília, DF",
  "Manaus, AM",
  "Belém, PA",
  "Campinas, SP",
  "Natal, RN",
]

const GOALS = [
  "Buscando primeira vaga",
  "Desenvolvedor(a) Júnior",
  "Migrando de carreira",
  "Desenvolvedor(a) Pleno",
  "Estudante de Ciência da Computação",
  "Freelancer",
  "Tech Lead",
  "Analista de Dados",
]

const BIOS = [
  "Apaixonado(a) por front-end e acessibilidade. Sempre aprendendo algo novo.",
  "Ex-professor(a) migrando para tecnologia. Café e código todos os dias ☕",
  "Construindo APIs e quebrando a cabeça com bancos de dados.",
  "Curto transformar dados em histórias. Python é meu idioma favorito.",
  "Mobile first! React Native e Flutter no coração.",
  "Aprendendo em público e ajudando quem está começando.",
  "Do suporte técnico para o desenvolvimento. Bora codar!",
  "Gosto de entender como as coisas funcionam por baixo dos panos.",
]

const PEOPLE: Array<[string, string]> = [
  ["Ana Beatriz Lima", "anabia"],
  ["Lucas Ferreira", "lucasf"],
  ["Juliana Rocha", "juh.rocha"],
  ["Pedro Henrique Alves", "pedrohdev"],
  ["Camila Santos", "camilasantos"],
  ["Rafael Oliveira", "rafa.codes"],
  ["Larissa Mendes", "lari.mendes"],
  ["Thiago Ribeiro", "thiagorib"],
  ["Beatriz Carvalho", "biacarvalho"],
  ["Mateus Gomes", "mateusgomes"],
  ["Fernanda Araújo", "fe.araujo"],
  ["Gustavo Pereira", "gustavop"],
  ["Isabela Nunes", "isanunes"],
  ["Bruno Teixeira", "brunotx"],
  ["Letícia Barbosa", "leticiab"],
  ["Felipe Cardoso", "felipecardoso"],
  ["Mariana Duarte", "mari.duarte"],
  ["Vinícius Moreira", "vini.moreira"],
  ["Carolina Pires", "carolpires"],
  ["Diego Martins", "diegom"],
  ["Amanda Freitas", "amandafreitas"],
  ["Rodrigo Azevedo", "rodrigoaz"],
  ["Natália Correia", "nati.correia"],
  ["Eduardo Lopes", "edulopes"],
  ["Priscila Monteiro", "pri.monteiro"],
  ["André Vieira", "andrevieira"],
  ["Sofia Cavalcanti", "sofiacaval"],
  ["Leonardo Castro", "leocastro"],
  ["Yasmin Farias", "yasminf"],
  ["Caio Batista", "caiobatista"],
  ["Helena Rezende", "helenarez"],
  ["João Victor Dias", "jvdias"],
  ["Paula Machado", "paulamachado"],
  ["Ricardo Nogueira", "ricnogueira"],
]

const COVERS: CoverKey[] = ["violet", "lime", "ocean", "sunset", "pink", "terminal", "aurora", "midnight"]

const BADGE_POOL = ["first-post", "streak-7", "helper-10", "first-challenge", "explorer", "top-10-month", "night-owl"]

function baseUser(overrides: Partial<User> & Pick<User, "id" | "name" | "username">): User {
  return {
    email: `${overrides.username.replace(/\./g, "")}@email.com`,
    avatar: null,
    banner: "violet",
    bio: "",
    city: "",
    goal: "",
    stack: [],
    links: { github: "", linkedin: "", portfolio: "" },
    preferences: { theme: "dark", emailNotifications: true, weeklyDigest: true, publicProfile: true },
    role: "student",
    status: "active",
    xp: 0,
    weeklyXp: 0,
    monthlyXp: 0,
    streak: 0,
    badges: [],
    postsCount: 0,
    helpedCount: 0,
    joinedAt: new Date().toISOString(),
    lastActiveAt: new Date().toISOString(),
    warnings: 0,
    ...overrides,
  }
}

export function createUsers(now: number): User[] {
  const random = createRandom(42)

  const gabriel = baseUser({
    id: CURRENT_STUDENT_ID,
    name: "Gabriel Martins",
    username: "gabriel.dev",
    email: "gabriel.martins@email.com",
    banner: "aurora",
    bio: "Estudando React e Node.js para conseguir minha primeira vaga como dev. Bora codar! 🚀",
    city: "São Paulo, SP",
    goal: "Buscando primeira vaga",
    stack: ["JavaScript", "TypeScript", "React", "Node.js", "Git"],
    links: { github: "https://github.com/gabriel-dev", linkedin: "https://linkedin.com/in/gabriel-dev", portfolio: "" },
    xp: 2380,
    weeklyXp: 340,
    monthlyXp: 1120,
    streak: 12,
    badges: ["first-post", "streak-7", "first-challenge", "explorer"],
    postsCount: 9,
    helpedCount: 7,
    joinedAt: daysAgo(now, 140),
    lastActiveAt: hoursAgo(now, 0),
  })

  const marina = baseUser({
    id: CURRENT_ADMIN_ID,
    name: "Marina Costa",
    username: "marina.admin",
    email: "marina@horadecodar.dev",
    banner: "terminal",
    bio: "Community manager na Hora de Codar. Aqui pra ajudar vocês a evoluírem! 💜",
    city: "Curitiba, PR",
    goal: "Tech Lead",
    stack: ["TypeScript", "React", "Next.js", "Node.js", "PostgreSQL", "Docker"],
    links: { github: "https://github.com/marina-hdc", linkedin: "https://linkedin.com/in/marina-hdc", portfolio: "https://marina.dev" },
    role: "admin",
    xp: 6120,
    weeklyXp: 210,
    monthlyXp: 980,
    streak: 34,
    badges: ["first-post", "streak-7", "streak-30", "helper-10", "mentor"],
    postsCount: 58,
    helpedCount: 143,
    joinedAt: daysAgo(now, 520),
    lastActiveAt: hoursAgo(now, 1),
  })

  const others = PEOPLE.map(([name, username], index) => {
    const xp = between(random, 150, 7200)
    const status = index === 12 || index === 27 ? "suspended" : "active"
    return baseUser({
      id: `u_${username.replace(/\W/g, "")}`,
      name,
      username,
      banner: pick(random, COVERS),
      bio: pick(random, BIOS),
      city: pick(random, CITIES),
      goal: pick(random, GOALS),
      stack: pickMany(random, STACK_OPTIONS, between(random, 2, 6)),
      links: {
        github: `https://github.com/${username.replace(/\./g, "-")}`,
        linkedin: random() > 0.3 ? `https://linkedin.com/in/${username.replace(/\./g, "-")}` : "",
        portfolio: random() > 0.7 ? `https://${username.replace(/\./g, "")}.dev` : "",
      },
      preferences: {
        theme: "dark",
        emailNotifications: random() > 0.3,
        weeklyDigest: random() > 0.5,
        publicProfile: index !== 5,
      },
      role: index === 3 ? "admin" : "student",
      status,
      xp,
      weeklyXp: between(random, 0, 520),
      monthlyXp: between(random, 80, 1700),
      streak: between(random, 0, 40),
      badges: pickMany(random, BADGE_POOL, between(random, 0, 5)),
      postsCount: between(random, 0, 60),
      helpedCount: between(random, 0, 90),
      joinedAt: daysAgo(now, between(random, 2, 600)),
      lastActiveAt: hoursAgo(now, between(random, 0, 24 * 20)),
      warnings: status === "suspended" ? 2 : 0,
    })
  })

  return [gabriel, marina, ...others]
}
