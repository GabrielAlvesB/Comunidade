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
import { EllipsisVertical, RotateCcw, Search } from "lucide-react"
import { useMemo, useState } from "react"

import { UserAvatar } from "@/components/shared/user-avatar"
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
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { useAction } from "@/hooks/use-action"
import { useQuery } from "@/hooks/use-query"
import { formatDate } from "@/lib/dates"
import type { Order } from "@/lib/mock/types"
import { billingService } from "@/lib/services"
import { KIND_LABEL, METHOD_LABEL, type OrderRow } from "@/lib/services/billing"
import { cn, formatCurrency } from "@/lib/utils"
import { DataTable, DataTablePagination, SortableHeader } from "../data-table"

export function OrdersTable() {
  const { data, isLoading } = useQuery("admin:orders", billingService.listOrders)
  const { run } = useAction()
  const [sorting, setSorting] = useState<SortingState>([{ id: "createdAt", desc: true }])
  const [globalFilter, setGlobalFilter] = useState("")
  const [kind, setKind] = useState<Order["kind"] | "all">("all")
  const [refunding, setRefunding] = useState<OrderRow | null>(null)

  const rows = useMemo(() => (data ?? []).filter((r) => kind === "all" || r.order.kind === kind), [data, kind])
  const total = rows.filter((r) => r.order.status === "paid").reduce((s, r) => s + r.order.amount, 0)

  const columns = useMemo<ColumnDef<OrderRow>[]>(
    () => [
      {
        id: "createdAt",
        accessorFn: (r) => r.order.createdAt,
        header: ({ column }) => <SortableHeader column={column} title="Data" />,
        sortingFn: (a, b) => +new Date(a.original.order.createdAt) - +new Date(b.original.order.createdAt),
        cell: ({ row }) => <span className="text-sm whitespace-nowrap text-muted-foreground">{formatDate(row.original.order.createdAt, "dd/MM/yyyy")}</span>,
      },
      {
        id: "user",
        accessorFn: (r) => r.user?.name ?? "",
        header: ({ column }) => <SortableHeader column={column} title="Cliente" />,
        cell: ({ row }) => (
          <span className="flex items-center gap-2">
            <UserAvatar user={row.original.user} className="size-7" fallbackClassName="text-[10px]" />
            <span className="text-sm whitespace-nowrap">{row.original.user?.name ?? "Usuário removido"}</span>
          </span>
        ),
      },
      {
        id: "description",
        accessorFn: (r) => r.order.description,
        header: "Item",
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="line-clamp-1 max-w-64 text-sm font-medium">{row.original.order.description}</p>
            <p className="text-xs text-muted-foreground">{KIND_LABEL[row.original.order.kind]}</p>
          </div>
        ),
      },
      {
        id: "method",
        accessorFn: (r) => r.order.method,
        header: "Forma",
        cell: ({ row }) => <span className="text-sm text-muted-foreground">{METHOD_LABEL[row.original.order.method]}</span>,
      },
      {
        id: "amount",
        accessorFn: (r) => r.order.amount,
        header: ({ column }) => <SortableHeader column={column} title="Valor" />,
        cell: ({ row }) => (
          <span className={cn("font-mono text-sm", row.original.order.status === "refunded" && "text-muted-foreground line-through")}>{formatCurrency(row.original.order.amount)}</span>
        ),
      },
      {
        id: "status",
        accessorFn: (r) => r.order.status,
        header: "Status",
        cell: ({ row }) =>
          row.original.order.status === "paid" ? (
            <Badge variant="outline" className="border-success/40 text-success">
              Pago
            </Badge>
          ) : (
            <Badge variant="outline" className="border-amber-500/40 text-amber-500">
              Estornado
            </Badge>
          ),
      },
      {
        id: "actions",
        size: 48,
        enableSorting: false,
        cell: ({ row }) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label={`Ações do pedido ${row.original.order.id}`}>
                <EllipsisVertical />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem variant="destructive" disabled={row.original.order.status === "refunded"} onSelect={() => setRefunding(row.original)}>
                <RotateCcw /> Estornar
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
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
      return [row.original.order.description, row.original.user?.name ?? "", row.original.order.id].some((v) => v.toLowerCase().includes(q))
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
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <InputGroup className="sm:max-w-xs">
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
          <InputGroupInput
            placeholder="Buscar cliente ou item"
            value={globalFilter}
            onChange={(e) => {
              setGlobalFilter(e.target.value)
              table.setPageIndex(0)
            }}
            aria-label="Buscar pedidos"
          />
        </InputGroup>
        <Select
          value={kind}
          onValueChange={(v) => {
            setKind(v as Order["kind"] | "all")
            table.setPageIndex(0)
          }}
        >
          <SelectTrigger className="w-full sm:w-44" aria-label="Filtrar por tipo">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os tipos</SelectItem>
            {Object.entries(KIND_LABEL).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-sm text-muted-foreground sm:ml-auto">
          Total pago no filtro: <span className="font-mono font-medium text-foreground">{formatCurrency(total)}</span>
        </p>
      </div>
      {isLoading ? (
        <Skeleton className="h-96 rounded-xl" />
      ) : (
        <>
          <DataTable table={table} emptyTitle="Nenhum pedido encontrado" />
          <DataTablePagination table={table} />
        </>
      )}

      <AlertDialog open={refunding !== null} onOpenChange={(open) => !open && setRefunding(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Estornar {refunding ? formatCurrency(refunding.order.amount) : ""}?</AlertDialogTitle>
            <AlertDialogDescription>
              “{refunding?.order.description}” de {refunding?.user?.name ?? "cliente"}. O acesso pago correspondente será removido e o aluno será notificado.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => refunding && run(() => billingService.refundOrder(refunding.order.id), { success: "Pedido estornado." })}>
              Estornar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
