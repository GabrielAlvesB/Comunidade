import type { User } from "@/lib/mock/types"
import { read, simulateLatency } from "./client"

export type RankingPeriod = "weekly" | "monthly" | "all"

export interface RankingEntry {
  position: number
  user: User
  score: number
}

const scoreOf = (user: User, period: RankingPeriod) =>
  period === "weekly" ? user.weeklyXp : period === "monthly" ? user.monthlyXp : user.xp

export function computeRanking(users: User[], period: RankingPeriod): RankingEntry[] {
  return users
    .filter((u) => u.status === "active")
    .map((user) => ({ user, score: scoreOf(user, period) }))
    .sort((a, b) => b.score - a.score)
    .map((entry, index) => ({ ...entry, position: index + 1 }))
}

export async function getLeaderboard(period: RankingPeriod): Promise<RankingEntry[]> {
  await simulateLatency()
  return computeRanking(read().users, period)
}
