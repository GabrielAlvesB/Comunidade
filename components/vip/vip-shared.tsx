import { CalendarHeart, Crown, Gem, Newspaper, Rocket, Shield, Sparkles, type LucideIcon } from "lucide-react"

import type { VipAudience, VipHighlightKind } from "@/lib/mock/types"
import type { VipViewer } from "@/lib/services/vip"
import { cn } from "@/lib/utils"

export const KIND_META: Record<VipHighlightKind, { label: string; icon: LucideIcon }> = {
  novidade: { label: "Novidade", icon: Newspaper },
  "em-breve": { label: "Em breve", icon: Rocket },
  evento: { label: "Evento exclusivo", icon: CalendarHeart },
  conteudo: { label: "Conteúdo exclusivo", icon: Sparkles },
}

/** Visual identity of each member type inside the VIP area. */
export const VIEWER_THEME: Record<VipViewer, { label: string; icon: LucideIcon; card: string; glow: string; accent: string; ring: string }> = {
  vip: {
    label: "Membro VIP",
    icon: Gem,
    card: "from-sky-400 via-cyan-500 to-blue-700",
    glow: "bg-sky-500/30",
    accent: "text-sky-300",
    ring: "ring-sky-400/40",
  },
  elite: {
    label: "Membro Elite",
    icon: Crown,
    card: "from-amber-300 via-amber-500 to-orange-700",
    glow: "bg-amber-500/30",
    accent: "text-amber-300",
    ring: "ring-amber-400/40",
  },
  admin: {
    label: "Equipe Hora de Codar",
    icon: Shield,
    card: "from-violet-400 via-fuchsia-500 to-violet-800",
    glow: "bg-violet-500/30",
    accent: "text-violet-300",
    ring: "ring-violet-400/40",
  },
}

/** "Exclusivo Elite" / "Exclusivo VIP" / "VIP e Elite". */
export function AudienceBadge({ audience, className }: { audience: VipAudience[]; className?: string }) {
  const onlyElite = audience.length === 1 && audience[0] === "elite"
  const onlyVip = audience.length === 1 && audience[0] === "vip"
  const Icon = onlyElite ? Crown : Gem
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold tracking-wide uppercase backdrop-blur",
        onlyElite ? "border-amber-300/50 bg-amber-400/20 text-amber-100" : onlyVip ? "border-sky-300/50 bg-sky-400/20 text-sky-100" : "border-white/30 bg-white/15 text-white",
        className,
      )}
    >
      <Icon className="size-3" aria-hidden />
      {onlyElite ? "Exclusivo Elite" : onlyVip ? "Exclusivo VIP" : "VIP e Elite"}
    </span>
  )
}

/** Same as AudienceBadge, for light/neutral surfaces. */
export function AudienceTag({ audience }: { audience: VipAudience[] }) {
  const onlyElite = audience.length === 1 && audience[0] === "elite"
  const onlyVip = audience.length === 1 && audience[0] === "vip"
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium",
        onlyElite
          ? "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300"
          : onlyVip
            ? "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300"
            : "border-border bg-muted text-muted-foreground",
      )}
    >
      {onlyElite ? <Crown className="size-3" aria-hidden /> : <Gem className="size-3" aria-hidden />}
      {onlyElite ? "Só Elite" : onlyVip ? "Só VIP" : "VIP e Elite"}
    </span>
  )
}
