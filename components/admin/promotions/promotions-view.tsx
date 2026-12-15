"use client"

import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core"
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { GripVertical, Image as ImageIcon, Pencil, Plus, Trash } from "lucide-react"
import { useState } from "react"

import { CoverArt } from "@/components/shared/cover-art"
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
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { useAction } from "@/hooks/use-action"
import { useQuery } from "@/hooks/use-query"
import { formatDate } from "@/lib/dates"
import type { Promotion } from "@/lib/mock/types"
import { promotionService } from "@/lib/services"
import { cn, discountPercent, formatCurrency } from "@/lib/utils"
import { PromotionFormDialog } from "./promotion-form-dialog"

function promotionState(p: Promotion) {
  const now = Date.now()
  if (!p.active) return { label: "Desativada", className: "text-muted-foreground border-border" }
  if (new Date(p.endsAt).getTime() < now) return { label: "Encerrada", className: "text-muted-foreground border-border" }
  if (new Date(p.startsAt).getTime() > now) return { label: "Agendada", className: "text-sky-500 border-sky-500/40" }
  return { label: "No ar", className: "text-success border-success/40" }
}

export function PromotionsView() {
  const { data, isLoading } = useQuery("admin:promotions", promotionService.listPromotions)
  const [items, setItems] = useState<Promotion[]>([])
  const [editing, setEditing] = useState<{ promotion?: Promotion } | null>(null)
  const [deleting, setDeleting] = useState<Promotion | null>(null)
  const { run } = useAction()

  // Local copy so drag & drop feels instant; resynced (during render) whenever the store changes.
  const [syncedData, setSyncedData] = useState<Promotion[] | undefined>(undefined)
  if (data !== syncedData) {
    setSyncedData(data)
    setItems(data ?? [])
  }

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return
    const oldIndex = items.findIndex((p) => p.id === active.id)
    const newIndex = items.findIndex((p) => p.id === over.id)
    const next = arrayMove(items, oldIndex, newIndex)
    setItems(next)
    void run(() => promotionService.reorderPromotions(next.map((p) => p.id)), { success: "Ordem dos banners atualizada." })
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Banners e promoções"
        description="Arraste para reordenar: a ordem vale para o carrossel e para as ofertas da Home."
        actions={
          <Button onClick={() => setEditing({})}>
            <Plus /> Nova promoção
          </Button>
        }
      />

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={ImageIcon}
          title="Nenhuma promoção cadastrada"
          description="Crie a primeira promoção para exibir no carrossel da Home."
          action={
            <Button size="sm" onClick={() => setEditing({})}>
              <Plus /> Nova promoção
            </Button>
          }
        />
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={items.map((p) => p.id)} strategy={verticalListSortingStrategy}>
            <ul className="space-y-2" aria-label="Promoções (arraste para reordenar)">
              {items.map((promotion, index) => (
                <SortablePromotion
                  key={promotion.id}
                  promotion={promotion}
                  position={index + 1}
                  onEdit={() => setEditing({ promotion })}
                  onDelete={() => setDeleting(promotion)}
                  onToggle={(active) => run(() => promotionService.updatePromotion(promotion.id, { active }), { success: active ? "Promoção ativada." : "Promoção desativada." })}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      )}

      <PromotionFormDialog promotion={editing?.promotion} open={editing !== null} onOpenChange={(open) => !open && setEditing(null)} />

      <AlertDialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir promoção?</AlertDialogTitle>
            <AlertDialogDescription>“{deleting?.title}” será removida da Home imediatamente. Essa ação não pode ser desfeita.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => deleting && run(() => promotionService.deletePromotion(deleting.id), { success: "Promoção excluída." })}
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function SortablePromotion({
  promotion,
  position,
  onEdit,
  onDelete,
  onToggle,
}: {
  promotion: Promotion
  position: number
  onEdit: () => void
  onDelete: () => void
  onToggle: (active: boolean) => void
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: promotion.id })
  const state = promotionState(promotion)

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "flex items-center gap-3 rounded-xl border bg-card p-2 pr-3 transition-shadow sm:gap-4",
        isDragging && "relative z-10 shadow-2xl ring-2 ring-primary",
        !promotion.active && "opacity-70",
      )}
    >
      <button
        ref={setActivatorNodeRef}
        type="button"
        className="flex h-16 w-7 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
        aria-label={`Reordenar ${promotion.title}. Posição ${position}. Use espaço e as setas para mover.`}
        {...attributes}
        {...listeners}
      >
        <GripVertical className="size-4" />
      </button>
      <CoverArt value={promotion.image} alt="" pattern={false} className="hidden h-16 w-28 shrink-0 rounded-lg sm:block">
        <span className="absolute bottom-1 left-1 rounded bg-black/60 px-1.5 font-mono text-[10px] text-lime">-{discountPercent(promotion.originalPrice, promotion.promoPrice)}%</span>
      </CoverArt>
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-xs text-muted-foreground">#{position}</span>
          <p className="truncate font-medium">{promotion.title}</p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          <Badge variant="outline" className={state.className}>
            {state.label}
          </Badge>
          {promotion.showInBanner && <Badge variant="secondary">Banner</Badge>}
          {promotion.featured && <Badge variant="secondary">Destaque</Badge>}
          <span>
            <span className="line-through">{formatCurrency(promotion.originalPrice)}</span> → <span className="font-medium text-foreground">{formatCurrency(promotion.promoPrice)}</span>
          </span>
          <span className="hidden md:inline">
            · {formatDate(promotion.startsAt, "dd/MM")} a {formatDate(promotion.endsAt, "dd/MM/yyyy")}
          </span>
        </div>
      </div>
      <Switch checked={promotion.active} onCheckedChange={onToggle} aria-label={promotion.active ? `Desativar ${promotion.title}` : `Ativar ${promotion.title}`} />
      <div className="flex">
        <Button variant="ghost" size="icon-sm" onClick={onEdit} aria-label={`Editar ${promotion.title}`}>
          <Pencil />
        </Button>
        <Button variant="ghost" size="icon-sm" className="text-destructive hover:text-destructive" onClick={onDelete} aria-label={`Excluir ${promotion.title}`}>
          <Trash />
        </Button>
      </div>
    </li>
  )
}
