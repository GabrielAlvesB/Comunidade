import { Crown, Gem, Sparkles, Ticket } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { getAccess, PLAN_NAME } from "@/lib/access"
import type { ContentAccess, PaidTier, PlanTier } from "@/lib/mock/types"
import { cn, formatCurrency } from "@/lib/utils"

export const PLAN_STYLE: Record<PaidTier, { icon: typeof Crown; className: string; gradient: string }> = {
  pro: {
    icon: Sparkles,
    className: "border-primary/30 bg-primary/15 text-primary",
    gradient: "from-violet-600 to-fuchsia-500",
  },
  vip: {
    icon: Gem,
    className: "border-sky-500/40 bg-sky-500/15 text-sky-600 dark:text-sky-400",
    gradient: "from-sky-500 to-cyan-400",
  },
  elite: {
    icon: Crown,
    className: "border-amber-500/40 bg-amber-500/15 text-amber-600 dark:text-amber-400",
    gradient: "from-amber-500 to-orange-500",
  },
}

/** Style of purchase-only content (course launches). */
export const PAID_STYLE = { icon: Ticket, className: "border-lime/40 bg-lime/15 text-lime-700 dark:text-lime", gradient: "from-lime-400 to-emerald-500" }

/** "Pro" / "VIP" / "Elite" chip. Renders nothing for the free tier unless `showFree`. */
export function PlanBadge({ tier, className, showFree = false }: { tier: PlanTier; className?: string; showFree?: boolean }) {
  if (tier === "free") {
    return showFree ? (
      <Badge variant="secondary" className={className}>
        {PLAN_NAME.free}
      </Badge>
    ) : null
  }
  const style = PLAN_STYLE[tier]
  return (
    <Badge variant="outline" className={cn("gap-1", style.className, className)}>
      <style.icon /> {PLAN_NAME[tier]}
    </Badge>
  )
}

/** Badge for paid content: "Pro · ou R$ 39" or "Pago · R$ 19,90". */
export function AccessBadge({ item, className, withPrice = true }: { item: { access?: ContentAccess }; className?: string; withPrice?: boolean }) {
  const access = getAccess(item)
  if (access.purchaseOnly && access.price != null) {
    return (
      <Badge variant="outline" className={cn("gap-1", PAID_STYLE.className, className)}>
        <PAID_STYLE.icon /> Pago{withPrice && ` · ${formatCurrency(access.price)}`}
      </Badge>
    )
  }
  if (access.minPlan === "free") return null
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <PlanBadge tier={access.minPlan} />
      {withPrice && access.price != null && <span className="text-xs text-muted-foreground">ou {formatCurrency(access.price)}</span>}
    </span>
  )
}
