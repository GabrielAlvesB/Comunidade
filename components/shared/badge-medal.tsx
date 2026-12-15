import { Lock } from "lucide-react"

import { DynamicIcon } from "@/components/shared/dynamic-icon"
import type { Badge } from "@/lib/mock/types"
import { cn } from "@/lib/utils"

const TONES: Record<Badge["tone"], string> = {
  violet: "from-violet-400 to-violet-700 shadow-violet-500/30",
  lime: "from-lime-300 to-green-600 shadow-lime-500/30",
  amber: "from-amber-300 to-orange-600 shadow-amber-500/30",
  sky: "from-sky-300 to-blue-600 shadow-sky-500/30",
  pink: "from-pink-300 to-fuchsia-600 shadow-pink-500/30",
}

export function BadgeMedal({ badge, locked = false, size = "md" }: { badge: Badge; locked?: boolean; size?: "sm" | "md" | "lg" }) {
  const dimension = { sm: "size-9", md: "size-12", lg: "size-16" }[size]
  const icon = { sm: "size-4", md: "size-5", lg: "size-7" }[size]
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-lg",
        dimension,
        locked ? "from-muted to-muted text-muted-foreground shadow-none grayscale" : TONES[badge.tone],
      )}
    >
      <DynamicIcon name={badge.icon} className={icon} />
      {locked && (
        <span className="absolute -right-1 -bottom-1 flex size-5 items-center justify-center rounded-full border bg-background">
          <Lock className="size-3 text-muted-foreground" aria-hidden />
        </span>
      )}
    </span>
  )
}
