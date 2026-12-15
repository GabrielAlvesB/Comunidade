import type { LucideIcon } from "lucide-react"

import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"

interface StatCardProps {
  icon: LucideIcon
  label: string
  value: React.ReactNode
  hint?: React.ReactNode
  tone?: "primary" | "lime" | "amber" | "sky"
  className?: string
  children?: React.ReactNode
}

const TONE: Record<NonNullable<StatCardProps["tone"]>, string> = {
  primary: "bg-primary/15 text-primary",
  lime: "bg-lime/15 text-lime",
  amber: "bg-amber-500/15 text-amber-500",
  sky: "bg-sky-500/15 text-sky-500",
}

export function StatCard({ icon: Icon, label, value, hint, tone = "primary", className, children }: StatCardProps) {
  return (
    <Card className={cn("gap-3 px-4 transition-colors hover:ring-primary/30", className)}>
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm text-muted-foreground">{label}</span>
        <span className={cn("flex size-8 items-center justify-center rounded-lg", TONE[tone])}>
          <Icon className="size-4" aria-hidden />
        </span>
      </div>
      <div className="text-2xl font-semibold tracking-tight tabular-nums">{value}</div>
      {hint && <div className="text-xs text-muted-foreground">{hint}</div>}
      {children}
    </Card>
  )
}
