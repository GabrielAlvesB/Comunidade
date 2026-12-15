"use client"

import {
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table"
import { Search } from "lucide-react"
import { useMemo, useState } from "react"

import { PageHeader } from "@/components/shared/page-header"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Badge } from "@/components/ui/badge"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { useQuery } from "@/hooks/use-query"
import { formatDateTime, timeAgo } from "@/lib/dates"
import type { AuditLog, User } from "@/lib/mock/types"
import { activityService } from "@/lib/services"
import { DataTable, DataTablePagination, SortableHeader } from "./data-table"

type Row = { log: AuditLog; actor: User | undefined }

const ENTITY_LABEL: Record<AuditLog["entity"], string> = {
  usuario: "Usuário",
  promocao: "Promoção",
  assunto: "Assunto",
  post: "Post",
  desafio: "Desafio",
  evento: "Evento",
  comunicado: "Comunicado",
  vip: "Área VIP",
  financeiro:"Financeiro",
  sistema: "Sistema",
}

export function AuditLogView() {
  const { data, isLoading } = useQuery("admin:audit", activityService.listAuditLogs)
  const [sorting, setSorting] = useState<SortingState>([{ id: "createdAt", desc: true }])
  const [globalFilter, setGlobalFilter] = useState("")
  const [entity, setEntity] = useState<AuditLog["entity"] | "all">("all")

  const rows = useMemo(() => (data ?? []).filter((r) => entity === "all" || r.log.entity === entity), [data, entity])

  const columns = useMemo<ColumnDef<Row>[]>(
    () => [
      {
        id: "createdAt",
        accessorFn: (r) => r.log.createdAt,
        header: ({ column }) => <SortableHeader column={column} title="Quando" />,
        sortingFn: (a, b) => +new Date(a.original.log.createdAt) - +new Date(b.original.log.createdAt),
        cell: ({ row }) => (
          <span className="text-sm whitespace-nowrap" title={formatDateTime(row.original.log.createdAt)}>
            {timeAgo(row.original.log.createdAt)}
            <span className="block font-mono text-[11px] text-muted-foreground">{formatDateTime(row.original.log.createdAt)}</span>
          </span>
        ),
      },
      {
        id: "actor",
        accessorFn: (r) => r.actor?.name ?? "",
        header: ({ column }) => <SortableHeader column={column} title="Quem" />,
        cell: ({ row }) => (
          <span className="flex items-center gap-2">
            <UserAvatar user={row.original.actor} className="size-7" fallbackClassName="text-[10px]" />
            <span className="text-sm whitespace-nowrap">{row.original.actor?.name ?? "Sistema"}</span>
          </span>
        ),
      },
      {
        id: "action",
        accessorFn: (r) => r.log.action,
        header: "Ação",
        cell: ({ row }) => <span className="text-sm font-medium">{row.original.log.action}</span>,
      },
      {
        id: "entity",
        accessorFn: (r) => r.log.entity,
        header: "Entidade",
        cell: ({ row }) => <Badge variant="secondary">{ENTITY_LABEL[row.original.log.entity]}</Badge>,
      },
      {
        id: "details",
        accessorFn: (r) => r.log.details,
        header: "Detalhes",
        cell: ({ row }) => <span className="line-clamp-2 max-w-80 text-sm text-muted-foreground">{row.original.log.details}</span>,
      },
    ],
    [],
  )

  const table = useReactTable({
    data: rows,
    columns,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    globalFilterFn: (row, _id, value: string) => {
      const q = value.toLowerCase()
      const { log, actor } = row.original
      return [log.action, log.details, actor?.name ?? ""].some((v) => v.toLowerCase().includes(q))
    },
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    autoResetPageIndex: false,
    initialState: { pagination: { pageSize: 10 } },
  })

  return (
    <div className="space-y-4">
      <PageHeader title="Log de auditoria" description="Tudo o que a equipe administrativa fez, e quando." />
      <div className="flex flex-col gap-2 sm:flex-row">
        <InputGroup className="sm:max-w-xs">
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
          <InputGroupInput
            placeholder="Buscar ação, detalhe ou pessoa"
            value={globalFilter}
            onChange={(e) => {
              setGlobalFilter(e.target.value)
              table.setPageIndex(0)
            }}
            aria-label="Buscar no log"
          />
        </InputGroup>
        <Select
          value={entity}
          onValueChange={(v) => {
            setEntity(v as AuditLog["entity"] | "all")
            table.setPageIndex(0)
          }}
        >
          <SelectTrigger className="w-full sm:w-44" aria-label="Filtrar por entidade">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas as entidades</SelectItem>
            {Object.entries(ENTITY_LABEL).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {isLoading ? (
        <Skeleton className="h-96 rounded-xl" />
      ) : (
        <>
          <DataTable table={table} emptyTitle="Nenhum registro encontrado" />
          <DataTablePagination table={table} />
        </>
      )}
    </div>
  )
}
