"use client"

import { useCountdown } from "@/hooks/use-countdown"
import { cn } from "@/lib/utils"

const pad = (value: number) => String(value).padStart(2, "0")

export function Countdown({ to, className, size = "default" }: { to: string; className?: string; size?: "default" | "sm" }) {
  const { days, hours, minutes, seconds, expired } = useCountdown(to)

  if (expired) return <span className={cn("font-mono text-xs text-muted-foreground", className)}>Promoção encerrada</span>

  const units = [
    { value: days, label: "dias" },
    { value: hours, label: "h" },
    { value: minutes, label: "min" },
    { value: seconds, label: "s" },
  ]

  return (
    <div
      role="timer"
      aria-label={`Termina em ${days} dias, ${hours} horas, ${minutes} minutos e ${seconds} segundos`}
      className={cn("flex items-center gap-1.5", className)}
    >
      {units.map((unit) => (
        <div
          key={unit.label}
          className={cn(
            "flex flex-col items-center rounded-lg border border-white/15 bg-black/30 font-mono text-white backdrop-blur-sm",
            size === "sm" ? "min-w-10 px-1.5 py-1" : "min-w-13 px-2 py-1.5",
          )}
        >
          <span aria-hidden className={cn("leading-none font-semibold tabular-nums", size === "sm" ? "text-sm" : "text-lg")}>
            {pad(unit.value)}
          </span>
          <span aria-hidden className="mt-0.5 text-[10px] text-white/70 uppercase">
            {unit.label}
          </span>
        </div>
      ))}
    </div>
  )
}
