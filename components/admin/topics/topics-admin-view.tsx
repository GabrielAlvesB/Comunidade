"use client"

import { Archive, ArchiveArrowUp, EllipsisVertical, ExternalLink, KeyRound, Lock, LockOpen, MessagesSquare, Pencil, Plus, Search, Trash } from "lucide-react"
import Link from "next/link"
import { useMemo, useState } from "react"
import { useShallow } from "zustand/react/shallow"

import { AccessBadge } from "@/components/billing/plan-badge"
import { AvatarStack } from "@/components/shared/avatar-stack"
import { DynamicIcon } from "@/components/shared/dynamic-icon"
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
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useRequiredUser } from "@/hooks/use-current-user"
import { useAction } from "@/hooks/use-action"
import { useQuery } from "@/hooks/use-query"
import { CATEGORY_LABEL, LEVEL_LABEL, TOPIC_STATUS_LABEL } from "@/lib/labels"
import type { Topic, TopicStatus } from "@/lib/mock/types"
import { topicService } from "@/lib/services"
import { memberCount } from "@/lib/services/topics"
import { useDb } from "@/lib/store/db-store"
import { cn, formatNumber } from "@/lib/utils"
import { isPaid } from "@/lib/access"
import { AccessCodesDialog } from "./access-codes-dialog"
import { TopicFormDialog } from "./topic-form-dialog"

const STATUS_CLASS: Record<TopicStatus, string> = {
  open: "border-success/40 text-success",
  closed: "border-amber-500/40 text-amber-500",
  archived: "border-border text-muted-foreground",
}

export function TopicsAdminView() {
  const me = useRequiredUser()
  const { data, isLoading } = useQuery("admin:topics", topicService.listAllTopics)
  const { run } = useAction()
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState<TopicStatus | "all">("all")
  const [editing, setEditing] = useState<{ topic?: Topic } | null>(null)
  const [deleting, setDeleting] = useState<Topic | null>(null)
  const [codesFor, setCodesFor] = useState<Topic | null>(null)

  const topics = useMemo(
    () =>
      (data ?? [])
        .filter((t) => status === "all" || t.status === status)
        .filter((t) => t.name.toLowerCase().includes(query.trim().toLowerCase())),
    [data, status, query],
  )

  const setTopicStatus = (topic: Topic, next: TopicStatus, message: string) => run(() => topicService.setTopicStatus(topic.id, next), { success: message })

  return (
    <div className="space-y-4">
      <PageHeader
        title="Assuntos"
        description="Crie comunidades, defina moderadores, abra ou feche inscrições e arquive assuntos inativos."
        actions={
          <Button onClick={() => setEditing({})}>
            <Plus /> Novo assunto
          </Button>
        }
      />
      <div className="flex flex-col gap-2 sm:flex-row">
        <InputGroup className="sm:max-w-xs">
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
          <InputGroupInput placeholder="Buscar assunto..." value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Buscar assunto" />
        </InputGroup>
        <Select value={status} onValueChange={(v) => setStatus(v as TopicStatus | "all")}>
          <SelectTrigger className="w-full sm:w-52" aria-label="Filtrar por status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os status</SelectItem>
            {(Object.keys(TOPIC_STATUS_LABEL) as TopicStatus[]).map((s) => (
              <SelectItem key={s} value={s}>
                {TOPIC_STATUS_LABEL[s]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <Skeleton className="h-96 rounded-xl" />
      ) : topics.length === 0 ? (
        <EmptyState icon={MessagesSquare} title="Nenhum assunto encontrado" />
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Assunto</TableHead>
                <TableHead className="hidden md:table-cell">Categoria</TableHead>
                <TableHead>Membros</TableHead>
                <TableHead className="hidden lg:table-cell">Moderadores</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-12">
                  <span className="sr-only">Ações</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {topics.map((topic) => (
                <TableRow key={topic.id} className={cn(topic.status === "archived" && "opacity-60")}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
                        <DynamicIcon name={topic.icon} className="size-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 font-medium">
                          {topic.name} <AccessBadge item={topic} />
                        </p>
                        <p className="max-w-64 truncate text-xs text-muted-foreground">{topic.description}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    <div className="flex flex-col gap-1 text-xs">
                      <span>{CATEGORY_LABEL[topic.category]}</span>
                      <span className="text-muted-foreground">{LEVEL_LABEL[topic.level]}</span>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-sm">{formatNumber(memberCount(topic))}</TableCell>
                  <TableCell className="hidden lg:table-cell">
                    <Moderators ids={topic.moderatorIds} />
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={STATUS_CLASS[topic.status]}>
                      {TOPIC_STATUS_LABEL[topic.status]}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon-sm" aria-label={`Ações para ${topic.name}`}>
                          <EllipsisVertical />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-56">
                        <DropdownMenuItem asChild>
                          <Link href={`/assuntos/${topic.slug}`}>
                            <ExternalLink /> Ver como aluno
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => setEditing({ topic })}>
                          <Pencil /> Editar e moderadores
                        </DropdownMenuItem>
                        {isPaid(topic) && (
                          <DropdownMenuItem onSelect={() => setCodesFor(topic)}>
                            <KeyRound /> Códigos de acesso
                          </DropdownMenuItem>
                        )}
                        {topic.status === "open" && (
                          <DropdownMenuItem onSelect={() => setTopicStatus(topic, "closed", "Inscrições fechadas.")}>
                            <Lock /> Fechar inscrições
                          </DropdownMenuItem>
                        )}
                        {topic.status === "closed" && (
                          <DropdownMenuItem onSelect={() => setTopicStatus(topic, "open", "Inscrições abertas.")}>
                            <LockOpen /> Abrir inscrições
                          </DropdownMenuItem>
                        )}
                        {topic.status === "archived" ? (
                          <DropdownMenuItem onSelect={() => setTopicStatus(topic, "open", "Assunto restaurado.")}>
                            <ArchiveArrowUp /> Desarquivar
                          </DropdownMenuItem>
                        ) : (
                          <DropdownMenuItem onSelect={() => setTopicStatus(topic, "archived", "Assunto arquivado.")}>
                            <Archive /> Arquivar
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(topic)}>
                          <Trash /> Excluir
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <TopicFormDialog topic={editing?.topic} open={editing !== null} onOpenChange={(open) => !open && setEditing(null)} currentUserId={me.id} />
      <AccessCodesDialog topic={codesFor} onOpenChange={(open) => !open && setCodesFor(null)} />

      <AlertDialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir {deleting?.name}?</AlertDialogTitle>
            <AlertDialogDescription>O assunto e todas as discussões serão removidos. Prefira arquivar se quiser manter o histórico.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => deleting && run(() => topicService.deleteTopic(deleting.id), { success: "Assunto excluído." })}>
              Excluir definitivamente
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function Moderators({ ids }: { ids: string[] }) {
  const users = useDb(useShallow((s) => s.users.filter((u) => ids.includes(u.id))))
  return <AvatarStack users={users} max={3} />
}
