"use client"

import { CalendarX, EllipsisVertical, Medal, Pencil, Plus, Sparkles, Swords, Trash } from "lucide-react"
import { useState } from "react"

import { AccessBadge, PlanBadge } from "@/components/billing/plan-badge"
import { resolveAccess } from "@/lib/access"
import { DifficultyBadge } from "@/components/challenges/challenge-meta"
import { EVENT_TYPE_STYLE } from "@/components/events/event-card"
import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useAction } from "@/hooks/use-action"
import { useNow } from "@/hooks/use-now"
import { useQuery } from "@/hooks/use-query"
import { formatDateTime } from "@/lib/dates"
import { EVENT_TYPE_LABEL } from "@/lib/labels"
import type { Challenge, CommunityEvent } from "@/lib/mock/types"
import { challengeService, eventService } from "@/lib/services"
import { participantCount } from "@/lib/services/challenges"
import { attendeeCount } from "@/lib/services/events"
import { cn, formatNumber } from "@/lib/utils"
import { ChallengeFormDialog } from "./challenge-form-dialog"
import { EventFormDialog } from "./event-form-dialog"

type Deleting = { kind: "challenge"; item: Challenge } | { kind: "event"; item: CommunityEvent } | null

export function ChallengesEventsView() {
  const challenges = useQuery("admin:challenges", challengeService.listChallenges)
  const events = useQuery("admin:events", eventService.listEvents)
  const { run } = useAction()
  const now = useNow()
  const [tab, setTab] = useState("challenges")
  const [editingChallenge, setEditingChallenge] = useState<{ item?: Challenge } | null>(null)
  const [editingEvent, setEditingEvent] = useState<{ item?: CommunityEvent } | null>(null)
  const [deleting, setDeleting] = useState<Deleting>(null)

  function confirmDelete() {
    if (!deleting) return
    if (deleting.kind === "challenge") void run(() => challengeService.deleteChallenge(deleting.item.id), { success: "Desafio excluído." })
    else void run(() => eventService.deleteEvent(deleting.item.id), { success: "Evento excluído." })
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Desafios e eventos"
        description="Crie e edite desafios semanais e a agenda de lives, workshops e mentorias."
        actions={
          <Button onClick={() => (tab === "challenges" ? setEditingChallenge({}) : setEditingEvent({}))}>
            <Plus /> {tab === "challenges" ? "Novo desafio" : "Novo evento"}
          </Button>
        }
      />
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="challenges">Desafios</TabsTrigger>
          <TabsTrigger value="events">Eventos</TabsTrigger>
        </TabsList>

        <TabsContent value="challenges" className="mt-4">
          {challenges.isLoading ? (
            <Skeleton className="h-80 rounded-xl" />
          ) : !challenges.data?.length ? (
            <EmptyState icon={Swords} title="Nenhum desafio" />
          ) : (
            <div className="overflow-hidden rounded-xl border bg-card">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Desafio</TableHead>
                    <TableHead>Dificuldade</TableHead>
                    <TableHead>XP</TableHead>
                    <TableHead className="hidden md:table-cell">Prazo</TableHead>
                    <TableHead className="hidden sm:table-cell">Participantes</TableHead>
                    <TableHead className="w-12">
                      <span className="sr-only">Ações</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {challenges.data.map((c) => {
                    const expired = new Date(c.deadline).getTime() < now
                    return (
                      <TableRow key={c.id} className={cn(expired && "opacity-60")}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{c.title}</span>
                            <PlanBadge tier={resolveAccess("challenge", c).minPlan} />
                            {c.season && <Badge className="border-0 bg-pink-500/15 text-pink-600 dark:text-pink-400">🎉 {c.season}</Badge>}
                            {c.badgeId && (
                              <Badge variant="outline" className="gap-1">
                                <Medal /> Conquista
                              </Badge>
                            )}
                            {c.weekly && (
                              <Badge className="border-0 bg-primary/15 text-primary">
                                <Sparkles /> Semana
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <DifficultyBadge difficulty={c.difficulty} />
                        </TableCell>
                        <TableCell className="font-mono text-sm text-lime">+{c.xp}</TableCell>
                        <TableCell className="hidden text-sm text-muted-foreground md:table-cell">
                          {formatDateTime(c.deadline)} {expired && "(encerrado)"}
                        </TableCell>
                        <TableCell className="hidden font-mono text-sm sm:table-cell">{formatNumber(participantCount(c))}</TableCell>
                        <TableCell>
                          <RowActions label={c.title} onEdit={() => setEditingChallenge({ item: c })} onDelete={() => setDeleting({ kind: "challenge", item: c })} />
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="events" className="mt-4">
          {events.isLoading ? (
            <Skeleton className="h-80 rounded-xl" />
          ) : !events.data?.length ? (
            <EmptyState icon={CalendarX} title="Nenhum evento" />
          ) : (
            <div className="overflow-hidden rounded-xl border bg-card">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Evento</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead className="hidden md:table-cell">Data</TableHead>
                    <TableHead className="hidden lg:table-cell">Apresentação</TableHead>
                    <TableHead className="hidden sm:table-cell">Inscritos</TableHead>
                    <TableHead className="w-12">
                      <span className="sr-only">Ações</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {events.data.map((e) => {
                    const style = EVENT_TYPE_STYLE[e.type]
                    const past = new Date(e.startsAt).getTime() < now
                    return (
                      <TableRow key={e.id} className={cn(past && "opacity-60")}>
                        <TableCell className="max-w-80">
                          <div className="flex items-center gap-2">
                            <span className="truncate font-medium">{e.title}</span>
                            <AccessBadge item={e} />
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge className={cn("border-0", style.className)}>
                            <style.icon /> {EVENT_TYPE_LABEL[e.type]}
                          </Badge>
                        </TableCell>
                        <TableCell className="hidden text-sm text-muted-foreground md:table-cell">{formatDateTime(e.startsAt)}</TableCell>
                        <TableCell className="hidden text-sm lg:table-cell">{e.host}</TableCell>
                        <TableCell className="hidden font-mono text-sm sm:table-cell">{formatNumber(attendeeCount(e))}</TableCell>
                        <TableCell>
                          <RowActions label={e.title} onEdit={() => setEditingEvent({ item: e })} onDelete={() => setDeleting({ kind: "event", item: e })} />
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>
      </Tabs>

      <ChallengeFormDialog challenge={editingChallenge?.item} open={editingChallenge !== null} onOpenChange={(open) => !open && setEditingChallenge(null)} />
      <EventFormDialog event={editingEvent?.item} open={editingEvent !== null} onOpenChange={(open) => !open && setEditingEvent(null)} />

      <AlertDialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir {deleting?.kind === "challenge" ? "desafio" : "evento"}?</AlertDialogTitle>
            <AlertDialogDescription>“{deleting?.item.title}” será removido para todos os alunos.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={confirmDelete}>
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function RowActions({ label, onEdit, onDelete }: { label: string; onEdit: () => void; onDelete: () => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`Ações para ${label}`}>
          <EllipsisVertical />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={onEdit}>
          <Pencil /> Editar
        </DropdownMenuItem>
        <DropdownMenuItem variant="destructive" onSelect={onDelete}>
          <Trash /> Excluir
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
