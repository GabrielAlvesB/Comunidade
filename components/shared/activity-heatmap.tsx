"use client"

import { addDays, format, startOfWeek, subWeeks } from "date-fns"
import { ptBR } from "date-fns/locale"
import { useMemo } from "react"

import { createRandom, hashString } from "@/lib/mock/helpers"
import { cn } from "@/lib/utils"

const WEEKS = 52
const LEVEL_CLASSES = ["bg-muted", "bg-primary/25", "bg-primary/45", "bg-primary/70", "bg-lime"]

/**
 * GitHub-style activity heatmap. Activity is generated deterministically
 * from the user id (mock), weighted by the user's streak for realism.
 */
export function ActivityHeatmap({ seed, streak = 0, className }: { seed: string; streak?: number; className?: string }) {
  const { weeks, total, months } = useMemo(() => {
    const random = createRandom(hashString(seed))
    const today = new Date()
    const start = startOfWeek(subWeeks(today, WEEKS - 1), { weekStartsOn: 0 })
    let total = 0
    const months: Array<{ index: number; label: string }> = []
    const weeks = Array.from({ length: WEEKS }).map((_, w) => {
      const days = Array.from({ length: 7 }).map((_, d) => {
        const date = addDays(start, w * 7 + d)
        const future = date > today
        const daysAgo = Math.floor((today.getTime() - date.getTime()) / 86_400_000)
        const inStreak = daysAgo < streak
        const r = random()
        let count = future ? 0 : inStreak ? 1 + Math.floor(r * 6) : r > 0.55 ? Math.floor(r * 8) - 3 : 0
        count = Math.max(0, count)
        total += count
        return { date, count, future }
      })
      const first = days[0].date
      if (first.getDate() <= 7) months.push({ index: w, label: format(first, "MMM", { locale: ptBR }).replace(".", "") })
      return days
    })
    return { weeks, total, months }
  }, [seed, streak])

  const level = (count: number) => (count === 0 ? 0 : count <= 1 ? 1 : count <= 3 ? 2 : count <= 5 ? 3 : 4)

  return (
    <div className={cn("space-y-3", className)}>
      <div className="overflow-x-auto pb-1">
        <div className="inline-flex min-w-full flex-col gap-1.5">
          <div className="relative ml-0 h-4 text-[10px] text-muted-foreground">
            {months.map((m) => (
              <span key={`${m.index}-${m.label}`} className="absolute capitalize" style={{ left: m.index * 14 }}>
                {m.label}
              </span>
            ))}
          </div>
          <div role="img" aria-label={`${total} atividades no último ano`} className="flex gap-[3px]">
            {weeks.map((days, w) => (
              <div key={w} className="flex flex-col gap-[3px]">
                {days.map((day) => (
                  <span
                    key={day.date.toISOString()}
                    title={day.future ? undefined : `${day.count} atividade(s) em ${format(day.date, "dd/MM/yyyy")}`}
                    className={cn("size-[11px] rounded-[3px]", day.future ? "bg-transparent" : LEVEL_CLASSES[level(day.count)])}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>
          <strong className="font-semibold text-foreground">{total}</strong> atividades no último ano
        </span>
        <span className="flex items-center gap-1">
          Menos
          {LEVEL_CLASSES.map((c) => (
            <span key={c} className={cn("size-[11px] rounded-[3px]", c)} />
          ))}
          Mais
        </span>
      </div>
    </div>
  )
}
