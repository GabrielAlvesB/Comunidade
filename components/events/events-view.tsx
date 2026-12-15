"use client"

import { isSameDay, startOfDay } from "date-fns"
import { ptBR } from "date-fns/locale"
import { CalendarDays, CalendarX, List } from "lucide-react"
import { useMemo, useState } from "react"

import { EmptyState } from "@/components/shared/empty-state"
import { Stagger, StaggerItem } from "@/components/shared/motion"
import { PageHeader } from "@/components/shared/page-header"
import { Calendar } from "@/components/ui/calendar"
import { Card } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useQuery } from "@/hooks/use-query"
import { formatDate } from "@/lib/dates"
import { EVENT_TYPE_LABEL } from "@/lib/labels"
import type { CommunityEvent, EventType } from "@/lib/mock/types"
import { eventService } from "@/lib/services"
import { cn } from "@/lib/utils"
import { EVENT_TYPE_STYLE, EventCard } from "./event-card"

type View = "list" | "calendar"

export function EventsView() {
  const { data, isLoading } = useQuery("events", eventService.listEvents)
  const [view, setView] = useState<View>("list")
  const [type, setType] = useState<EventType | "all">("all")
  const [selectedDay, setSelectedDay] = useState<Date | undefined>(() => new Date())

  const events = useMemo(() => (data ?? []).filter((e) => type === "all" || e.type === type), [data, type])
  const upcoming = events.filter((e) => new Date(e.startsAt).getTime() >= startOfDay(new Date()).getTime())
  const past = events.filter((e) => new Date(e.startsAt).getTime() < startOfDay(new Date()).getTime()).reverse()

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="agenda"
        title="Eventos"
        description="Lives, workshops e mentorias ao vivo com a comunidade Hora de Codar."
        actions={
          <>
            <Select value={type} onValueChange={(value) => setType(value as EventType | "all")}>
              <SelectTrigger className="w-40" aria-label="Filtrar por tipo">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os tipos</SelectItem>
                {(Object.keys(EVENT_TYPE_LABEL) as EventType[]).map((value) => (
                  <SelectItem key={value} value={value}>
                    {EVENT_TYPE_LABEL[value]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <ToggleGroup type="single" variant="outline" value={view} onValueChange={(value) => value && setView(value as View)} aria-label="Modo de visualização">
              <ToggleGroupItem value="list" aria-label="Lista">
                <List /> <span className="hidden sm:inline">Lista</span>
              </ToggleGroupItem>
              <ToggleGroupItem value="calendar" aria-label="Calendário">
                <CalendarDays /> <span className="hidden sm:inline">Calendário</span>
              </ToggleGroupItem>
            </ToggleGroup>
          </>
        }
      />

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
      ) : view === "list" ? (
        <div className="space-y-8">
          <EventGroup title="Próximos eventos" events={upcoming} emptyText="Nenhum evento agendado para os próximos dias." />
          {past.length > 0 && <EventGroup title="Eventos anteriores" events={past} muted />}
        </div>
      ) : (
        <CalendarView events={events} selectedDay={selectedDay} onSelectDay={setSelectedDay} />
      )}
    </div>
  )
}

function EventGroup({ title, events, emptyText, muted }: { title: string; events: CommunityEvent[]; emptyText?: string; muted?: boolean }) {
  return (
    <section className="space-y-3">
      <h2 className="text-base font-semibold">{title}</h2>
      {events.length === 0 ? (
        <EmptyState icon={CalendarX} title="Agenda livre" description={emptyText} />
      ) : (
        <Stagger className={cn("space-y-3", muted && "opacity-70")}>
          {events.map((event) => (
            <StaggerItem key={event.id}>
              <EventCard event={event} />
            </StaggerItem>
          ))}
        </Stagger>
      )}
    </section>
  )
}

function CalendarView({
  events,
  selectedDay,
  onSelectDay,
}: {
  events: CommunityEvent[]
  selectedDay: Date | undefined
  onSelectDay: (day: Date | undefined) => void
}) {
  const eventDays = events.map((e) => new Date(e.startsAt))
  const dayEvents = selectedDay ? events.filter((e) => isSameDay(new Date(e.startsAt), selectedDay)) : []
  const byType = (t: EventType) => events.filter((e) => e.type === t).map((e) => new Date(e.startsAt))

  return (
    <div className="grid gap-6 lg:grid-cols-[auto_1fr]">
      <Card className="items-center px-2 py-3 lg:self-start">
        <Calendar
          mode="single"
          locale={ptBR}
          selected={selectedDay}
          onSelect={onSelectDay}
          modifiers={{ hasEvent: eventDays, live: byType("live"), workshop: byType("workshop"), mentoria: byType("mentoria") }}
          modifiersClassNames={{
            hasEvent: "font-semibold [&>button]:after:absolute [&>button]:after:bottom-1 [&>button]:after:left-1/2 [&>button]:after:size-1 [&>button]:after:-translate-x-1/2 [&>button]:after:rounded-full [&>button]:after:bg-lime",
          }}
          className="[--cell-size:--spacing(10)] sm:[--cell-size:--spacing(11)]"
        />
        <div className="flex flex-wrap justify-center gap-3 px-2 pt-2 text-xs text-muted-foreground">
          {(Object.keys(EVENT_TYPE_LABEL) as EventType[]).map((t) => (
            <span key={t} className="flex items-center gap-1.5">
              <span className={cn("size-2 rounded-full", EVENT_TYPE_STYLE[t].dot)} /> {EVENT_TYPE_LABEL[t]}
            </span>
          ))}
        </div>
      </Card>
      <section className="space-y-3" aria-live="polite">
        <h2 className="text-base font-semibold first-letter:uppercase">{selectedDay ? formatDate(selectedDay, "EEEE, dd 'de' MMMM") : "Selecione um dia"}</h2>
        {dayEvents.length === 0 ? (
          <EmptyState icon={CalendarX} title="Nenhum evento neste dia" description="Os dias com eventos estão marcados com um ponto verde no calendário." />
        ) : (
          <div className="space-y-3">
            {dayEvents.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
