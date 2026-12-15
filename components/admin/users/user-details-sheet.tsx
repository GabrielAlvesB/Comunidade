"use client"

import { Ban, ExternalLink, Mail, MapPin, ShieldCheck, Target, UserCheck } from "lucide-react"
import Link from "next/link"

import { BadgeGrid } from "@/components/badges/badge-grid"
import { CoverArt } from "@/components/shared/cover-art"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { useAction } from "@/hooks/use-action"
import { formatDate, timeAgo } from "@/lib/dates"
import { getLevelInfo } from "@/lib/gamification"
import { ROLE_LABEL, USER_STATUS_LABEL } from "@/lib/labels"
import { userService } from "@/lib/services"
import { useDb } from "@/lib/store/db-store"
import { cn, formatNumber } from "@/lib/utils"

export function UserDetailsSheet({ userId, onOpenChange }: { userId: string | null; onOpenChange: (open: boolean) => void }) {
  // Read live from the store so actions taken in the sheet reflect immediately.
  const user = useDb((s) => s.users.find((u) => u.id === userId))
  const badges = useDb((s) => s.badges)
  const topicsCount = useDb((s) => (userId ? s.topics.filter((t) => t.memberIds.includes(userId)).length : 0))
  const { run, pending } = useAction()

  return (
    <Sheet open={Boolean(userId)} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 overflow-y-auto p-0 sm:max-w-md">
        {user && (
          <>
            <CoverArt value={user.banner} className="h-28 shrink-0" />
            <SheetHeader className="-mt-10 px-5">
              <UserAvatar user={user} className="size-20 border-4 border-background" fallbackClassName="text-xl" />
              <SheetTitle className="text-lg">{user.name}</SheetTitle>
              <SheetDescription className="font-mono">@{user.username}</SheetDescription>
              <div className="flex flex-wrap gap-1.5 pt-1">
                <Badge variant={user.role === "admin" ? "default" : "secondary"}>
                  {user.role === "admin" && <ShieldCheck />} {ROLE_LABEL[user.role]}
                </Badge>
                <Badge variant="outline" className={cn(user.status === "suspended" ? "border-destructive/40 text-destructive" : "border-success/40 text-success")}>
                  {USER_STATUS_LABEL[user.status]}
                </Badge>
                {user.warnings > 0 && <Badge variant="outline" className="border-amber-500/40 text-amber-500">{user.warnings} advertência(s)</Badge>}
              </div>
            </SheetHeader>
            <div className="space-y-5 px-5 pb-6">
              <div className="space-y-2 text-sm text-muted-foreground">
                <p className="flex items-center gap-2">
                  <Mail className="size-4" aria-hidden /> {user.email}
                </p>
                {user.city && (
                  <p className="flex items-center gap-2">
                    <MapPin className="size-4" aria-hidden /> {user.city}
                  </p>
                )}
                {user.goal && (
                  <p className="flex items-center gap-2">
                    <Target className="size-4" aria-hidden /> {user.goal}
                  </p>
                )}
              </div>
              <dl className="grid grid-cols-3 gap-2 text-center">
                {[
                  ["Nível", getLevelInfo(user.xp).level],
                  ["XP", formatNumber(user.xp)],
                  ["Streak", `${user.streak}d`],
                  ["Posts", user.postsCount],
                  ["Ajudou", user.helpedCount],
                  ["Assuntos", topicsCount],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-lg border bg-muted/30 p-2">
                    <dt className="text-[11px] text-muted-foreground">{label}</dt>
                    <dd className="font-mono text-sm font-semibold">{value}</dd>
                  </div>
                ))}
              </dl>
              <div className="text-xs text-muted-foreground">
                Entrou em {formatDate(user.joinedAt)} · último acesso {timeAgo(user.lastActiveAt)}
              </div>
              <Separator />
              <div className="space-y-2">
                <p className="text-sm font-medium">Conquistas</p>
                <BadgeGrid badges={badges} unlockedIds={user.badges} compact />
              </div>
              <Separator />
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/u/${user.username}`}>
                    <ExternalLink /> Perfil público
                  </Link>
                </Button>
                {user.status === "active" ? (
                  <Button
                    variant="destructive"
                    size="sm"
                    disabled={pending}
                    onClick={() => run(() => userService.setUserStatus([user.id], "suspended"), { success: `@${user.username} foi suspenso(a).` })}
                  >
                    <Ban /> Suspender
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    disabled={pending}
                    onClick={() => run(() => userService.setUserStatus([user.id], "active"), { success: `@${user.username} foi reativado(a).` })}
                  >
                    <UserCheck /> Reativar
                  </Button>
                )}
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
