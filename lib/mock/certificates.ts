import { between, createRandom, daysAgo, pickMany } from "./helpers"
import type { Certificate, User } from "./types"
import { CURRENT_ADMIN_ID, CURRENT_STUDENT_ID } from "./users"

/** Courses of the Hora de Codar school that issue certificates. */
export const COURSES: Array<{ course: string; hours: number; skills: string[] }> = [
  { course: "JavaScript do Zero ao Profissional", hours: 40, skills: ["JavaScript", "DOM", "Async"] },
  { course: "React na Prática", hours: 32, skills: ["React", "Hooks", "TypeScript"] },
  { course: "APIs REST com Node.js", hours: 28, skills: ["Node.js", "Express", "JWT"] },
  { course: "Git e GitHub para Times", hours: 8, skills: ["Git", "GitHub", "Pull requests"] },
  { course: "SQL para Desenvolvedores", hours: 20, skills: ["SQL", "PostgreSQL", "Modelagem"] },
  { course: "HTML e CSS Responsivo", hours: 24, skills: ["HTML", "CSS", "Flexbox", "Grid"] },
  { course: "Python para Análise de Dados", hours: 30, skills: ["Python", "Pandas", "Visualização"] },
  { course: "Lógica de Programação", hours: 16, skills: ["Algoritmos", "Lógica"] },
]

function code(random: () => number, year: number) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
  const part = () => Array.from({ length: 4 }, () => chars[Math.floor(random() * chars.length)]).join("")
  return `HDC-${year}-${part()}-${part()}`
}

/**
 * The school's certificate registry. Each student has some certificates; a few
 * are already imported to the profile. The demo student has pending ones so the
 * import flow can be tested.
 */
export function createCertificates(now: number, users: User[]): Certificate[] {
  const random = createRandom(2026)
  const certificates: Certificate[] = []
  let seq = 0
  const issue = (userId: string, course: (typeof COURSES)[number], daysBack: number, imported: boolean) => {
    const issuedAt = daysAgo(now, daysBack)
    certificates.push({
      id: `cert_${++seq}`,
      userId,
      course: course.course,
      workloadHours: course.hours,
      skills: course.skills,
      issuedAt,
      code: code(random, new Date(issuedAt).getFullYear()),
      imported,
      importedAt: imported ? daysAgo(now, Math.max(0, daysBack - 3)) : null,
    })
  }

  // Demo student: 1 already on the profile, 3 waiting to be imported.
  issue(CURRENT_STUDENT_ID, COURSES[0], 210, true)
  issue(CURRENT_STUDENT_ID, COURSES[3], 160, false)
  issue(CURRENT_STUDENT_ID, COURSES[1], 75, false)
  issue(CURRENT_STUDENT_ID, COURSES[6], 20, false)

  for (const user of users) {
    if (user.id === CURRENT_STUDENT_ID || user.id === CURRENT_ADMIN_ID || user.role === "admin") continue
    for (const course of pickMany(random, COURSES, between(random, 0, 3))) issue(user.id, course, between(random, 10, 500), random() < 0.75)
  }
  return certificates
}
