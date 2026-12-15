import type { Level } from "@/lib/mock/types"

/** XP needed to reach a level: 100 · (level - 1)² */
export function xpForLevel(level: number) {
  return 100 * (level - 1) ** 2
}

export function getLevel(xp: number) {
  return Math.floor(Math.sqrt(Math.max(0, xp) / 100)) + 1
}

const LEVEL_TITLES: Array<[number, string]> = [
  [1, "Hello World"],
  [3, "Aprendiz"],
  [5, "Dev em formação"],
  [7, "Codador(a)"],
  [9, "Arquiteto(a) de código"],
  [12, "Lenda da comunidade"],
]

export function getLevelInfo(xp: number) {
  const level = getLevel(xp)
  const currentLevelXp = xpForLevel(level)
  const nextLevelXp = xpForLevel(level + 1)
  const progress = Math.min(100, Math.round(((xp - currentLevelXp) / (nextLevelXp - currentLevelXp)) * 100))
  const title = [...LEVEL_TITLES].reverse().find(([min]) => level >= min)?.[1] ?? "Hello World"
  return { level, currentLevelXp, nextLevelXp, progress, title, xpToNext: nextLevelXp - xp }
}

/** Groups gamification levels into the course-level buckets used by the admin dashboard. */
export function levelBucket(xp: number): Level {
  const level = getLevel(xp)
  if (level <= 3) return "iniciante"
  if (level <= 6) return "intermediario"
  return "avancado"
}
