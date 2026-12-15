"use client"

import {
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type ColumnFiltersState,
  type RowSelectionState,
  type SortingState,
} from "@tanstack/react-table"
import { Award, Ban, Eye, EllipsisVertical, Gem, GraduationCap, Search, Shield, ShieldCheck, UserCheck, X, Zap } from "lucide-react"
import { useMemo, useState } from "react"

import { PlanBadge } from "@/components/billing/plan-badge"
import { PageHeader } from "@/components/shared/page-header"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { useRequiredUser } from "@/hooks/use-current-user"
import { useAction } from "@/hooks/use-action"
import { useQuery } from "@/hooks/use-query"
import { PLAN_NAME, PLAN_RANK, publicTier } from "@/lib/access"
import { formatDate, timeAgo } from "@/lib/dates"
import { getLevel } from "@/lib/gamification"
import { ROLE_LABEL, USER_STATUS_LABEL } from "@/lib/labels"
import type { PlanTier, Role, User } from "@/lib/mock/types"
import { billingService, userService } from "@/lib/services"
import { cn, formatNumber } from "@/lib/utils"
import { DataTable, DataTablePagination, SortableHeader } from "../data-table"
import { GrantBadgeDialog, GrantXpDialog } from "./user-action-dialogs"
import { UserDetailsSheet } from "./user-details-sheet"

type DialogState = { kind: "xp" | "badge"; userIds: string[] } | null

export function UsersView() {
  const me = useRequiredUser()
  const { data, isLoading } = useQuery("admin:users", userService.listUsers)
  const { run } = useAction()
  const [sorting, setSorting] = useState<SortingState>([{ id: "xp", desc: true }])
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})
  const [globalFilter, setGlobalFilter] = useState("")
  const [detailsId, setDetailsId] = useState<string | null>(null)
  const [dialog, setDialog] = useState<DialogState>(null)

  const columns = useMemo<ColumnDef<User>[]>(
    () => [
      {
        id: "select",
        size: 36,
        header: ({ table }) => (
          <Checkbox
            checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && "indeterminate")}
            onCheckedChange={(value) => table.toggleAllPageRowsSelected(Boolean(value))}
            aria-label="Selecionar todos da página"
          />
        ),
        cell: ({ row }) => (
          <Checkbox checked={row.getIsSelected()} onCheckedChange={(value) => row.toggleSelected(Boolean(value))} aria-label={`Selecionar ${row.original.name}`} />
        ),
        enableSorting: false,
      },
      {
        accessorKey: "name",
        header: ({ column }) => <SortableHeader column={column} title="Usuário" />,
        cell: ({ row }) => (
          <button type="button" onClick={() => setDetailsId(row.original.id)} className="flex items-center gap-3 rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <UserAvatar user={row.original} className="size-8" />
            <span className="min-w-0">
              <span className="block truncate font-medium hover:text-primary">{row.original.name}</span>
              <span className="block truncate font-mono text-xs text-muted-foreground">@{row.original.username}</span>
            </span>
          </button>
        ),
      },
      {
        accessorKey: "role",
        header: "Papel",
        filterFn: "equals",
        cell: ({ row }) => (
          <Badge variant={row.original.role === "admin" ? "default" : "secondary"}>
            {row.original.role === "admin" && <ShieldCheck />} {ROLE_LABEL[row.original.role]}
          </Badge>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        filterFn: "equals",
        cell: ({ row }) => (
          <span className={cn("flex items-center gap-1.5 text-sm", row.original.status === "suspended" ? "text-destructive" : "text-success")}>
            <span className={cn("size-2 rounded-full", row.original.status === "suspended" ? "bg-destructive" : "bg-success")} aria-hidden />
            {USER_STATUS_LABEL[row.original.status]}
          </span>
        ),
      },
      {
        id: "plan",
        accessorFn: (u) => PLAN_RANK[publicTier(u)],
        header: ({ column }) => <SortableHeader column={column} title="Plano" />,
        cell: ({ row }) =>
          row.original.role === "admin" ? (
            <span className="text-xs text-muted-foreground">Acesso total</span>
          ) : (
            <span className="flex items-center gap-1.5">
              <PlanBadge tier={publicTier(row.original)} showFree />
              {row.original.subscription?.status === "canceled" && <span className="text-[11px] text-amber-500">cancelado</span>}
            </span>
          ),
      },
      {
        accessorKey: "xp",
        header: ({ column }) => <SortableHeader column={column} title="XP / Nível" />,
        cell: ({ row }) => (
          <span className="font-mono text-sm">
            {formatNumber(row.original.xp)} <span className="text-muted-foreground">· Nv. {getLevel(row.original.xp)}</span>
          </span>
        ),
      },
      {
        accessorKey: "joinedAt",
        header: ({ column }) => <SortableHeader column={column} title="Entrou em" />,
        sortingFn: (a, b) => +new Date(a.original.joinedAt) - +new Date(b.original.joinedAt),
        cell: ({ row }) => <span className="text-sm whitespace-nowrap text-muted-foreground">{formatDate(row.original.joinedAt, "dd/MM/yyyy")}</span>,
      },
      {
        accessorKey: "lastActiveAt",
        header: ({ column }) => <SortableHeader column={column} title="Último acesso" />,
        sortingFn: (a, b) => +new Date(a.original.lastActiveAt) - +new Date(b.original.lastActiveAt),
        cell: ({ row }) => <span className="text-sm whitespace-nowrap text-muted-foreground">{timeAgo(row.original.lastActiveAt)}</span>,
      },
      {
        id: "actions",
        size: 48,
        enableSorting: false,
        cell: ({ row }) => {
          const user = row.original
          const isMe = user.id === me.id
          return (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label={`Ações para ${user.name}`}>
                  <EllipsisVertical />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuLabel className="truncate">@{user.username}</DropdownMenuLabel>
                <DropdownMenuItem onSelect={() => setDetailsId(user.id)}>
                  <Eye /> Ver detalhes
                </DropdownMenuItem>
                <DropdownMenuSub>
                  <DropdownMenuSubTrigger disabled={isMe}>
                    <Shield /> Editar papel
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent>
                    <DropdownMenuRadioGroup
                      value={user.role}
                      onValueChange={(role) =>
                        role !== user.role &&
                        run(() => userService.setUserRole([user.id], role as Role), { success: `@${user.username} agora é ${ROLE_LABEL[role as Role]}.` })
                      }
                    >
                      <DropdownMenuRadioItem value="student">
                        <GraduationCap /> Aluno
                      </DropdownMenuRadioItem>
                      <DropdownMenuRadioItem value="admin">
                        <Shield /> Admin
                      </DropdownMenuRadioItem>
                    </DropdownMenuRadioGroup>
                  </DropdownMenuSubContent>
                </DropdownMenuSub>
                {user.role === "student" && (
                  <DropdownMenuSub>
                    <DropdownMenuSubTrigger>
                      <Gem /> Plano (cortesia)
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent>
                      <DropdownMenuRadioGroup
                        value={publicTier(user)}
                        onValueChange={(tier) =>
                          run(() => billingService.setUserPlan([user.id], tier as PlanTier), {
                            success: tier === "free" ? `@${user.username} voltou ao plano Gratuito.` : `@${user.username} ganhou o plano ${PLAN_NAME[tier as PlanTier]} por 30 dias.`,
                          })
                        }
                      >
                        {(["free", "pro", "vip", "elite"] as const).map((tier) => (
                          <DropdownMenuRadioItem key={tier} value={tier}>
                            {PLAN_NAME[tier]}
                          </DropdownMenuRadioItem>
                        ))}
                      </DropdownMenuRadioGroup>
                    </DropdownMenuSubContent>
                  </DropdownMenuSub>
                )}
                <DropdownMenuItem onSelect={() => setDialog({ kind: "xp", userIds: [user.id] })}>
                  <Zap /> Conceder XP
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setDialog({ kind: "badge", userIds: [user.id] })}>
                  <Award /> Conceder conquista
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                {user.status === "active" ? (
                  <DropdownMenuItem
                    variant="destructive"
                    disabled={isMe}
                    onSelect={() => run(() => userService.setUserStatus([user.id], "suspended"), { success: `@${user.username} foi suspenso(a).` })}
                  >
                    <Ban /> Suspender
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem onSelect={() => run(() => userService.setUserStatus([user.id], "active"), { success: `@${user.username} foi reativado(a).` })}>
                    <UserCheck /> Reativar
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )
        },
      },
    ],
    [me.id, run],
  )

  const table = useReactTable({
    data: data ?? [],
    columns,
    getRowId: (row) => row.id,
    state: { sorting, columnFilters, rowSelection, globalFilter },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onRowSelectionChange: setRowSelection,
    onGlobalFilterChange: setGlobalFilter,
    globalFilterFn: (row, _columnId, value: string) => {
      const q = value.toLowerCase()
      return row.original.name.toLowerCase().includes(q) || row.original.username.toLowerCase().includes(q) || row.original.email.toLowerCase().includes(q)
    },
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    autoResetPageIndex: false,
    initialState: { pagination: { pageSize: 10 } },
  })

  const selectedIds = table.getSelectedRowModel().rows.map((row) => row.original.id)
  const roleFilter = (table.getColumn("role")?.getFilterValue() as string) ?? "all"
  const statusFilter = (table.getColumn("status")?.getFilterValue() as string) ?? "all"
  const clearSelection = () => setRowSelection({})

  return (
    <div className="space-y-4">
      <PageHeader title="Usuários" description="Gerencie alunos e admins: papéis, suspensões, XP e conquistas." />

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <InputGroup className="sm:max-w-xs">
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
          <InputGroupInput
            placeholder="Buscar nome, @username ou e-mail"
            value={globalFilter}
            onChange={(e) => {
              setGlobalFilter(e.target.value)
              table.setPageIndex(0)
            }}
            aria-label="Buscar usuários"
          />
        </InputGroup>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <Select
            value={roleFilter}
            onValueChange={(v) => {
              table.getColumn("role")?.setFilterValue(v === "all" ? undefined : v)
              table.setPageIndex(0)
            }}
          >
            <SelectTrigger className="w-full sm:w-36" aria-label="Filtrar por papel">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os papéis</SelectItem>
              <SelectItem value="student">Alunos</SelectItem>
              <SelectItem value="admin">Admins</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={statusFilter}
            onValueChange={(v) => {
              table.getColumn("status")?.setFilterValue(v === "all" ? undefined : v)
              table.setPageIndex(0)
            }}
          >
            <SelectTrigger className="w-full sm:w-36" aria-label="Filtrar por status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os status</SelectItem>
              <SelectItem value="active">Ativos</SelectItem>
              <SelectItem value="suspended">Suspensos</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {selectedIds.length > 0 && (
        <div role="toolbar" aria-label="Ações em massa" className="flex flex-wrap items-center gap-2 rounded-xl border border-primary/30 bg-primary/10 p-2 pl-4">
          <span className="text-sm font-medium">{selectedIds.length} selecionado(s)</span>
          <div className="ml-auto flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => setDialog({ kind: "xp", userIds: selectedIds })}>
              <Zap /> XP
            </Button>
            <Button size="sm" variant="outline" onClick={() => setDialog({ kind: "badge", userIds: selectedIds })}>
              <Award /> Conquista
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => run(() => userService.setUserStatus(selectedIds, "active").then(clearSelection), { success: "Usuários reativados." })}
            >
              <UserCheck /> Reativar
            </Button>
            <Button
              size="sm"
              variant="destructive"
              onClick={() => run(() => userService.setUserStatus(selectedIds, "suspended").then(clearSelection), { success: "Usuários suspensos." })}
            >
              <Ban /> Suspender
            </Button>
            <Button size="icon-sm" variant="ghost" onClick={clearSelection} aria-label="Limpar seleção">
              <X />
            </Button>
          </div>
        </div>
      )}

      {isLoading ? (
        <Skeleton className="h-[32rem] rounded-xl" />
      ) : (
        <>
          <DataTable table={table} emptyTitle="Nenhum usuário encontrado" />
          <DataTablePagination table={table} />
        </>
      )}

      <UserDetailsSheet userId={detailsId} onOpenChange={(open) => !open && setDetailsId(null)} />
      <GrantXpDialog userIds={dialog?.userIds ?? []} open={dialog?.kind === "xp"} onOpenChange={(open) => !open && setDialog(null)} onDone={clearSelection} />
      <GrantBadgeDialog userIds={dialog?.userIds ?? []} open={dialog?.kind === "badge"} onOpenChange={(open) => !open && setDialog(null)} onDone={clearSelection} />
    </div>
  )
}
