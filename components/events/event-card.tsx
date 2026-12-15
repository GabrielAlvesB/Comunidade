"use client"

import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { BellRing, Check, Clock, LockKeyhole, Mic, Presentation, Ticket, Users, Video } from "lucide-react"

import { AccessBadge } from "@/components/billing/plan-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Spinner } from "@/components/ui/spinner"
import { useRequiredUser } from "@/hooks/use-current-user"
import { useAccess } from "@/hooks/use-access"
import { useAction } from "@/hooks/use-action"
import { PLAN_NAME } from "@/lib/access"
import { useUi } from "@/lib/store/ui-store"
import { useNow } from "@/hooks/use-now"
import { formatEventDate } from "@/lib/dates"
import { EVENT_TYPE_LABEL } from "@/lib/labels"
import type { CommunityEvent, EventType, PaidTier } from "@/lib/mock/types"
import { eventService } from "@/lib/services"
import { attendeeCount } from "@/lib/services/events"
import { cn, formatCurrency, formatNumber } from "@/lib/utils"

export const EVENT_TYPE_STYLE: Record<EventType, { icon: typeof Video; className: string; dot: string }> = {
  live: { icon: Video, className: "bg-red-500/15 text-red-500", dot: "bg-red-500" },
  workshop: { icon: Presentation, className: "bg-sky-500/15 text-sky-500", dot: "bg-sky-500" },
  mentoria: { icon: Mic, className: "bg-primary/15 text-primary", dot: "bg-primary" },
}

export function EventRegisterButton({
  event,
  variant = "register",
  size = "sm",
}: {
  event: CommunityEvent
  variant?: "register" | "remind"
  size?: "sm" | "default"
}) {
  const user = useRequiredUser()
  const { run, pending } = useAction()
  const registered = event.registeredIds.includes(user.id)
  const now = useNow()
  const past = new Date(event.startsAt).getTime() < now
  const access = useAccess("event", event)
  const openCheckout = useUi((s) => s.openCheckout)

  if (past) {
    return (
      <Button size={size} variant="secondary" disabled>
        Encerrado
      </Button>
    )
  }

  if (!registered && !access.allowed && access.required !== "free") {
    return access.price != null ? (
      <Button size={size} onClick={() => openCheckout({ type: "item", kind: "event", itemId: event.id })} aria-label={`Comprar ingresso para ${event.title}`}>
        <Ticket /> Comprar · {formatCurrency(access.price)}
      </Button>
    ) : (
      <Button size={size} variant="outline" onClick={() => openCheckout({ type: "plan", tier: access.required as PaidTier, cycle: "monthly" })}>
        <LockKeyhole /> Exclusivo {PLAN_NAME[access.required]}
      </Button>
    )
  }

  async function toggle() {
    await run(() => eventService.toggleEventRegistration(event.id), {
      success: (isRegistered) =>
        isRegistered
          ? variant === "remind"
            ? `Lembrete criado! Avisaremos antes de “${event.title}” começar.`
            : `Inscrição confirmada em “${event.title}” 🎉`
          : variant === "remind"
            ? "Lembrete removido."
            : "Inscrição cancelada.",
    })
  }

  return (
    <Button size={size} variant={registered ? "outline" : "default"} disabled={pending} onClick={toggle} aria-pressed={registered}>
      {pending ? <Spinner /> : registered ? <Check className="text-success" /> : <BellRing />}
      {registered ? (variant === "remind" ? "Lembrete ativo" : "Inscrito") : variant === "remind" ? "Lembrar-me" : "Inscrever-se"}
    </Button>
  )
}

export function EventCard({ event, compact = false }: { event: CommunityEvent; compact?: boolean }) {
  const style = EVENT_TYPE_STYLE[event.type]
  const date = new Date(event.startsAt)

  return (
    <Card className={cn("flex-col items-stretch gap-3 px-4 transition-colors hover:ring-primary/30 sm:flex-row sm:items-center sm:gap-4", compact && "py-3")}>
      <div className="flex min-w-0 flex-1 items-center gap-4">
      <div className="flex w-14 shrink-0 flex-col items-center rounded-xl border bg-muted/50 py-2 text-center">
        <span className="font-mono text-[11px] text-muted-foreground uppercase">{format(date, "MMM", { locale: ptBR }).replace(".", "")}</span>
        <span className="text-xl leading-tight font-bold">{format(date, "dd")}</span>
      </div>
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge className={cn("border-0", style.className)}>
            <style.icon /> {EVENT_TYPE_LABEL[event.type]}
          </Badge>
          <AccessBadge item={event} withPrice={!compact} />
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <Clock className="size-3" aria-hidden /> {formatEventDate(event.startsAt)} · {event.durationMin} min
          </span>
        </div>
        <h3 className="truncate text-sm font-semibold sm:text-base">{event.title}</h3>
        {!compact && <p className="line-clamp-2 text-sm text-muted-foreground">{event.description}</p>}
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span>
            com <span className="font-medium text-foreground">{event.host}</span> · {event.hostRole}
          </span>
          <span className="flex items-center gap-1">
            <Users className="size-3" aria-hidden /> {formatNumber(attendeeCount(event))} inscritos
          </span>
        </p>
      </div>
      </div>
      <div className="flex shrink-0 justify-end">
        <EventRegisterButton event={event} variant={compact ? "remind" : "register"} />
      </div>
    </Card>
  )
}
