"use client"

import { Award, Bell, CheckCheck, Inbox, Megaphone, MessageCircle, Rocket, CalendarDays, TriangleExclamationPoint, Info } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { EmptyState } from "@/components/shared/empty-state"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Skeleton } from "@/components/ui/skeleton"
import { useRequiredUser } from "@/hooks/use-current-user"
import { useQuery } from "@/hooks/use-query"
import { timeAgo } from "@/lib/dates"
import type { NotificationType } from "@/lib/mock/types"
import { notificationService } from "@/lib/services"
import { cn } from "@/lib/utils"

const TYPE_ICON: Record<NotificationType, { icon: typeof Bell; className: string }> = {
  announcement: { icon: Megaphone, className: "bg-primary/15 text-primary" },
  badge: { icon: Award, className: "bg-amber-500/15 text-amber-500" },
  reply: { icon: MessageCircle, className: "bg-sky-500/15 text-sky-500" },
  event: { icon: CalendarDays, className: "bg-pink-500/15 text-pink-500" },
  level: { icon: Rocket, className: "bg-lime/15 text-lime" },
  warning: { icon: TriangleExclamationPoint, className: "bg-destructive/15 text-destructive" },
  system: { icon: Info, className: "bg-muted text-muted-foreground" },
}

export function NotificationsPopover() {
  const user = useRequiredUser()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const { data, isLoading } = useQuery(`notifications:${user.id}`, notificationService.listMyNotifications)

  const unread = data?.filter((n) => !n.readBy.includes(user.id)).length ?? 0

  async function openNotification(id: string, href?: string) {
    await notificationService.markNotificationRead(id)
    if (href) {
      setOpen(false)
      router.push(href)
    }
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={unread ? `Notificações: ${unread} não lidas` : "Notificações"}>
          <Bell />
          {unread > 0 && (
            <span className="absolute top-1 right-1 flex min-w-4 items-center justify-center rounded-full bg-lime px-1 font-mono text-[10px] leading-4 font-bold text-lime-foreground">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(24rem,calc(100vw-1.5rem))] p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <div>
            <p className="text-sm font-semibold">Notificações</p>
            <p className="text-xs text-muted-foreground">{unread ? `${unread} não lida(s)` : "Tudo em dia ✨"}</p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={!unread}
            onClick={() => notificationService.markAllNotificationsRead()}
          >
            <CheckCheck /> Marcar como lidas
          </Button>
        </div>
        <div className="max-h-[min(26rem,70vh)] overflow-y-auto overscroll-contain">
          {isLoading ? (
            <div className="space-y-3 p-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex gap-3">
                  <Skeleton className="size-8 rounded-lg" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-3 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : !data?.length ? (
            <EmptyState icon={Inbox} title="Nenhuma notificação" description="Quando algo acontecer, você verá aqui." className="m-3 border-0" />
          ) : (
            <ul className="divide-y">
              {data.map((notification) => {
                const isUnread = !notification.readBy.includes(user.id)
                const { icon: Icon, className } = TYPE_ICON[notification.type]
                return (
                  <li key={notification.id}>
                    <button
                      type="button"
                      onClick={() => openNotification(notification.id, notification.href)}
                      className={cn(
                        "flex w-full gap-3 px-4 py-3 text-left transition-colors outline-none hover:bg-muted/60 focus-visible:bg-muted",
                        isUnread && "bg-primary/5",
                      )}
                    >
                      <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg", className)}>
                        <Icon className="size-4" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1 space-y-0.5">
                        <span className="flex items-start justify-between gap-2">
                          <span className={cn("text-sm", isUnread ? "font-semibold" : "font-medium")}>{notification.title}</span>
                          {isUnread && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-lime" aria-label="Não lida" />}
                        </span>
                        <span className="line-clamp-2 block text-xs text-muted-foreground">{notification.body}</span>
                        <span className="block font-mono text-[11px] text-muted-foreground/80">{timeAgo(notification.createdAt)}</span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
