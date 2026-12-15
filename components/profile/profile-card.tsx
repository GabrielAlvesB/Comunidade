import { Briefcase, FolderGit2, Globe, MapPin, Target } from "lucide-react"

import { CoverArt } from "@/components/shared/cover-art"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { getLevelInfo } from "@/lib/gamification"
import type { PlanTier, User } from "@/lib/mock/types"
import { PlanBadge } from "@/components/billing/plan-badge"
import { cn } from "@/lib/utils"

export type ProfileCardData = Pick<User, "name" | "username" | "avatar" | "banner" | "bio" | "city" | "goal" | "stack" | "links" | "xp">

/** Public profile card. Used for the live preview and for /u/[username]. */
export function ProfileCard({
  data,
  className,
  size = "default",
  tier = "free",
}: {
  data: ProfileCardData
  className?: string
  size?: "default" | "lg"
  /** paid plan shown as a badge next to the name */
  tier?: PlanTier
}) {
  const level = getLevelInfo(data.xp)
  const links = [
    { href: data.links.github, icon: FolderGit2, label: "GitHub" },
    { href: data.links.linkedin, icon: Briefcase, label: "LinkedIn" },
    { href: data.links.portfolio, icon: Globe, label: "Portfólio" },
  ].filter((link) => link.href)

  return (
    <Card className={cn("gap-0 overflow-hidden py-0", className)}>
      <CoverArt value={data.banner} alt="Capa do perfil" className={size === "lg" ? "h-36 sm:h-48" : "h-24"} />
      <div className="space-y-4 px-5 pb-5">
        <div className="flex items-end justify-between gap-3">
          <UserAvatar
            user={data}
            className={cn("-mt-10 border-4 border-card shadow-md", size === "lg" ? "size-24 sm:-mt-14 sm:size-28" : "size-20")}
            fallbackClassName={size === "lg" ? "text-2xl" : "text-xl"}
          />
          <Badge className="mb-1 border-0 bg-lime font-mono text-lime-foreground">
            Nv. {level.level} · {level.title}
          </Badge>
        </div>
        <div className="space-y-1">
          <h2 className={cn("flex flex-wrap items-center gap-2 font-semibold tracking-tight", size === "lg" ? "text-2xl" : "text-lg")}>
            {data.name || "Seu nome"} <PlanBadge tier={tier} />
          </h2>
          <p className="font-mono text-sm text-muted-foreground">@{data.username || "username"}</p>
        </div>
        {data.bio && <p className="text-sm leading-relaxed text-foreground/90">{data.bio}</p>}
        {(data.goal || data.city) && (
          <div className="flex flex-col gap-1.5 text-sm text-muted-foreground">
            {data.goal && (
              <span className="flex items-center gap-2">
                <Target className="size-4 text-primary" aria-hidden /> {data.goal}
              </span>
            )}
            {data.city && (
              <span className="flex items-center gap-2">
                <MapPin className="size-4 text-primary" aria-hidden /> {data.city}
              </span>
            )}
          </div>
        )}
        {data.stack.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {data.stack.map((tech) => (
              <Badge key={tech} variant="secondary" className="font-mono text-[11px]">
                {tech}
              </Badge>
            ))}
          </div>
        )}
        {links.length > 0 && (
          <div className="flex flex-wrap gap-2 border-t pt-4">
            {links.map(({ href, icon: Icon, label }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors outline-none hover:border-primary/50 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Icon className="size-3.5" aria-hidden /> {label}
              </a>
            ))}
          </div>
        )}
      </div>
    </Card>
  )
}
