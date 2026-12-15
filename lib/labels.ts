import type { Difficulty, EventType, Level, ReportStatus, Role, TopicCategory, TopicStatus, UserStatus } from "@/lib/mock/types"

/** UI labels (pt-BR) for domain enums. */
export const CATEGORY_LABEL: Record<TopicCategory, string> = {
  "front-end": "Front-end",
  "back-end": "Back-end",
  mobile: "Mobile",
  dados: "Dados",
  carreira: "Carreira",
}

export const LEVEL_LABEL: Record<Level, string> = {
  iniciante: "Iniciante",
  intermediario: "Intermediário",
  avancado: "Avançado",
}

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  facil: "Fácil",
  medio: "Médio",
  dificil: "Difícil",
}

export const EVENT_TYPE_LABEL: Record<EventType, string> = {
  live: "Live",
  workshop: "Workshop",
  mentoria: "Mentoria",
}

export const ROLE_LABEL: Record<Role, string> = {
  student: "Aluno",
  admin: "Admin",
}

export const USER_STATUS_LABEL: Record<UserStatus, string> = {
  active: "Ativo",
  suspended: "Suspenso",
}

export const TOPIC_STATUS_LABEL: Record<TopicStatus, string> = {
  open: "Inscrições abertas",
  closed: "Inscrições fechadas",
  archived: "Arquivado",
}

export const REPORT_STATUS_LABEL: Record<ReportStatus, string> = {
  pending: "Pendente",
  approved: "Aprovado",
  removed: "Removido",
  warned: "Autor advertido",
}
