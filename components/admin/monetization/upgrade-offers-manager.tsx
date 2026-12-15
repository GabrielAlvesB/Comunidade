"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { addDays } from "date-fns"
import { EllipsisVertical, Megaphone, Pause, Pencil, Play, Plus, Save, Sparkles, Trash } from "lucide-react"
import { useEffect, useState } from "react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { z } from "zod"

import { PLAN_STYLE, PlanBadge } from "@/components/billing/plan-badge"
import { EmptyState } from "@/components/shared/empty-state"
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
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Field, FieldContent, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldTitle } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { useAction } from "@/hooks/use-action"
import { useQuery } from "@/hooks/use-query"
import { PAID_TIERS, PLAN_NAME, PLAN_RANK } from "@/lib/access"
import { formatDate } from "@/lib/dates"
import type { PaidTier, UpgradeOffer } from "@/lib/mock/types"
import { billingService } from "@/lib/services"
import { offerStatus, type OfferStatus } from "@/lib/services/billing"
import { useDb } from "@/lib/store/db-store"
import { cn, formatCurrency } from "@/lib/utils"
import { DatePicker } from "../date-picker"

const STATUS_STYLE: Record<OfferStatus, string> = {
  ativa: "border-success/40 text-success",
  pausada: "text-muted-foreground",
  encerrada: "text-muted-foreground",
  esgotada: "border-amber-500/40 text-amber-500",
}

/** ADM: upgrade promotions, the only way subscribers move to a higher plan (VIP area banners). */
export function UpgradeOffersManager() {
  const { data, isLoading } = useQuery("billing:offers-admin", billingService.listOffers)
  const { run } = useAction()
  const [editing, setEditing] = useState<{ offer?: UpgradeOffer } | null>(null)
  const [deleting, setDeleting] = useState<UpgradeOffer | null>(null)

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border bg-muted/30 p-4 sm:flex-row sm:items-center">
        <Megaphone className="size-5 shrink-0 text-primary" aria-hidden />
        <p className="flex-1 text-sm text-muted-foreground">
          Depois de assinar, ninguém faz upgrade direto. As promoções ativas aparecem como <span className="font-medium text-foreground">banner na Área VIP</span> para os
          planos escolhidos, e o aluno sobe de plano com um clique em “Aproveitar”.
        </p>
        <Button onClick={() => setEditing({})}>
          <Plus /> Nova promoção
        </Button>
      </div>

      {isLoading || !data ? (
        <Skeleton className="h-64 rounded-xl" />
      ) : data.length === 0 ? (
        <EmptyState icon={Megaphone} title="Nenhuma promoção" description="Crie a primeira promoção de upgrade." />
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Promoção</TableHead>
                <TableHead>Upgrade</TableHead>
                <TableHead className="hidden md:table-cell">Quem vê o banner</TableHead>
                <TableHead>Usos</TableHead>
                <TableHead className="hidden sm:table-cell">Termina</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-12">
                  <span className="sr-only">Ações</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((offer) => {
                const status = offerStatus(offer)
                return (
                  <TableRow key={offer.id}>
                    <TableCell className="max-w-72">
                      <p className="text-sm font-medium">{offer.title}</p>
                      <p className="line-clamp-1 text-xs text-muted-foreground">{offer.description}</p>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <PlanBadge tier={offer.targetTier} />
                        <span className="font-mono text-sm text-success">-{offer.percentOff}%</span>
                      </div>
                    </TableCell>
                    <TableCell className="hidden text-sm text-muted-foreground md:table-cell">{offer.eligibleTiers.map((t) => PLAN_NAME[t]).join(", ")}</TableCell>
                    <TableCell className="font-mono text-sm">
                      {offer.redeemedBy.length}
                      {offer.maxRedemptions != null && <span className="text-muted-foreground">/{offer.maxRedemptions}</span>}
                    </TableCell>
                    <TableCell className="hidden text-sm text-muted-foreground sm:table-cell">{offer.expiresAt ? formatDate(offer.expiresAt, "dd/MM/yyyy") : "Sem prazo"}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={cn("capitalize", STATUS_STYLE[status])}>
                        {status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button size="icon-sm" variant="ghost" aria-label={`Ações da promoção ${offer.title}`}>
                            <EllipsisVertical />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => setEditing({ offer })}>
                            <Pencil /> Editar
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onSelect={() =>
                              run(() => billingService.saveOffer({ ...offer, active: !offer.active }, offer.id), {
                                success: offer.active ? "Promoção pausada: o banner saiu da Área VIP." : "Promoção ativada: o banner já aparece na Área VIP.",
                              })
                            }
                          >
                            {offer.active ? <Pause /> : <Play />} {offer.active ? "Pausar" : "Ativar"}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(offer)}>
                            <Trash /> Excluir
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <OfferFormDialog offer={editing?.offer} open={editing !== null} onOpenChange={(open) => !open && setEditing(null)} />

      <AlertDialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir “{deleting?.title}”?</AlertDialogTitle>
            <AlertDialogDescription>O banner sai da Área VIP na hora. Quem já aproveitou mantém o plano.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => deleting && run(() => billingService.deleteOffer(deleting.id), { success: "Promoção excluída." })}>
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

const schema = z
  .object({
    title: z.string().trim().min(4, { error: "Dê um título ao banner (mínimo de 4 caracteres)." }).max(60, { error: "Máximo de 60 caracteres." }),
    description: z.string().trim().min(10, { error: "Descreva a promoção (mínimo de 10 caracteres)." }).max(200, { error: "Máximo de 200 caracteres." }),
    targetTier: z.enum(["pro", "vip", "elite"]),
    percentOff: z.number({ error: "Informe o desconto." }).min(0, { error: "Mínimo 0%." }).max(100, { error: "Máximo 100%." }),
    eligibleTiers: z.array(z.enum(["pro", "vip", "elite"])).min(1, { error: "Escolha pelo menos um plano." }),
    withExpiry: z.boolean(),
    expiresAt: z.string(),
    withLimit: z.boolean(),
    maxRedemptions: z.number(),
    active: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (v.eligibleTiers.some((t) => PLAN_RANK[t] >= PLAN_RANK[v.targetTier])) ctx.addIssue({ code: "custom", path: ["eligibleTiers"], message: "Só planos abaixo do plano da promoção." })
    if (v.withExpiry && !v.expiresAt) ctx.addIssue({ code: "custom", path: ["expiresAt"], message: "Escolha quando a promoção termina." })
    if (v.withLimit && (!Number.isInteger(v.maxRedemptions) || v.maxRedemptions < 1)) ctx.addIssue({ code: "custom", path: ["maxRedemptions"], message: "Informe um limite de pelo menos 1." })
  })

type FormValues = z.infer<typeof schema>

const toValues = (o?: UpgradeOffer): FormValues => ({
  title: o?.title ?? "",
  description: o?.description ?? "",
  targetTier: o?.targetTier ?? "elite",
  percentOff: o?.percentOff ?? 30,
  eligibleTiers: o?.eligibleTiers ?? ["pro"],
  withExpiry: o ? o.expiresAt !== null : true,
  expiresAt: o?.expiresAt ?? addDays(new Date(), 15).toISOString(),
  withLimit: o ? o.maxRedemptions !== null : false,
  maxRedemptions: o?.maxRedemptions ?? 100,
  active: o?.active ?? true,
})

function OfferFormDialog({ offer, open, onOpenChange }: { offer?: UpgradeOffer; open: boolean; onOpenChange: (open: boolean) => void }) {
  const { run, pending } = useAction()
  const plans = useDb((s) => s.plans)
  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: toValues(offer) })
  const [targetTier, withExpiry, withLimit, title, description, percentOff] = useWatch({
    control: form.control,
    name: ["targetTier", "withExpiry", "withLimit", "title", "description", "percentOff"],
  })

  useEffect(() => {
    if (open) form.reset(toValues(offer))
  }, [open, offer, form])

  async function onSubmit(v: FormValues) {
    const ok = await run(
      () =>
        billingService
          .saveOffer(
            {
              title: v.title,
              description: v.description,
              targetTier: v.targetTier,
              percentOff: v.percentOff,
              eligibleTiers: v.eligibleTiers,
              expiresAt: v.withExpiry ? v.expiresAt : null,
              maxRedemptions: v.withLimit ? v.maxRedemptions : null,
              active: v.active,
            },
            offer?.id,
          )
          .then(() => true),
      { success: offer ? "Promoção atualizada." : v.active ? "Promoção publicada! O banner já aparece na Área VIP. 📣" : "Promoção salva (pausada)." },
    )
    if (ok) onOpenChange(false)
  }

  const eligibleOptions = PAID_TIERS.filter((t) => PLAN_RANK[t] < PLAN_RANK[targetTier])
  const plan = plans.find((p) => p.id === targetTier)
  const style = PLAN_STYLE[targetTier]
  const safePercent = Number.isFinite(percentOff) ? Math.min(100, Math.max(0, percentOff)) : 0
  const promoPrice = plan ? Math.round(plan.monthlyPrice * (1 - safePercent / 100) * 100) / 100 : 0

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[94svh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{offer ? "Editar promoção" : "Nova promoção de upgrade"}</DialogTitle>
          <DialogDescription>Vira um banner na Área VIP para os assinantes escolhidos. O desconto vale na 1ª cobrança do novo plano.</DialogDescription>
        </DialogHeader>

        {/* live preview of the VIP area banner */}
        <div className="relative overflow-hidden rounded-xl border bg-card p-4" aria-label="Prévia do banner">
          <div className={cn("absolute inset-0 bg-linear-to-r opacity-15", style.gradient)} aria-hidden />
          <div className={cn("absolute inset-y-0 left-0 w-1 bg-linear-to-b", style.gradient)} aria-hidden />
          <div className="relative flex items-center gap-3">
            <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl bg-linear-to-br text-white", style.gradient)}>
              <style.icon className="size-4" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-medium tracking-wide text-muted-foreground uppercase">Prévia · banner na Área VIP</p>
              <p className="truncate text-sm font-semibold">{title || "Título da promoção"}</p>
              <p className="line-clamp-1 text-xs text-muted-foreground">{description || "Descrição curta da oferta."}</p>
            </div>
            <div className="shrink-0 text-right">
              <p className="font-mono text-xs text-success">-{safePercent}%</p>
              <p className="text-sm font-semibold tabular-nums">{promoPrice === 0 ? "Grátis" : formatCurrency(promoPrice)}</p>
              <span className="inline-flex items-center gap-1 rounded-md bg-primary px-2 py-0.5 text-[11px] text-primary-foreground">
                <Sparkles className="size-3" /> Aproveitar
              </span>
            </div>
          </div>
        </div>

        <form id="offer-form" onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            <Controller
              control={form.control}
              name="title"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="offer-title">Título do banner</FieldLabel>
                  <Input id="offer-title" placeholder="Ex.: Elite pela metade do preço" aria-invalid={fieldState.invalid} {...field} />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name="description"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="offer-description">Descrição</FieldLabel>
                  <Textarea id="offer-description" rows={2} placeholder="Ex.: Só até o Natal: quem é Pro sobe para o Elite com 50% off." aria-invalid={fieldState.invalid} {...field} />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <div className="grid gap-5 sm:grid-cols-2">
              <Controller
                control={form.control}
                name="targetTier"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="offer-target">Upgrade para</FieldLabel>
                    <Select
                      value={field.value}
                      onValueChange={(v) => {
                        const next = v as PaidTier
                        field.onChange(next)
                        const allowed = form.getValues("eligibleTiers").filter((t) => PLAN_RANK[t] < PLAN_RANK[next])
                        form.setValue("eligibleTiers", allowed.length ? allowed : PAID_TIERS.filter((t) => PLAN_RANK[t] < PLAN_RANK[next]).slice(0, 1))
                      }}
                    >
                      <SelectTrigger id="offer-target" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {PAID_TIERS.filter((t) => t !== "pro").map((t) => (
                          <SelectItem key={t} value={t}>
                            {PLAN_NAME[t]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="percentOff"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="offer-percent">Desconto</FieldLabel>
                    <InputGroup>
                      <InputGroupInput
                        id="offer-percent"
                        type="number"
                        min={0}
                        max={100}
                        inputMode="numeric"
                        aria-invalid={fieldState.invalid}
                        value={Number.isNaN(field.value) ? "" : field.value}
                        onChange={(e) => field.onChange(e.target.value === "" ? Number.NaN : Number(e.target.value))}
                      />
                      <InputGroupAddon align="inline-end">
                        <InputGroupText>%</InputGroupText>
                      </InputGroupAddon>
                    </InputGroup>
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
            </div>
            <Controller
              control={form.control}
              name="eligibleTiers"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel id="offer-eligible-label">Quem vê o banner</FieldLabel>
                  <div role="group" aria-labelledby="offer-eligible-label" className="flex flex-wrap gap-4">
                    {eligibleOptions.map((tier) => (
                      <label key={tier} className="flex items-center gap-2 text-sm">
                        <Checkbox
                          checked={field.value.includes(tier)}
                          onCheckedChange={(on) => field.onChange(on ? [...field.value, tier] : field.value.filter((t) => t !== tier))}
                        />
                        Assinantes {PLAN_NAME[tier]}
                      </label>
                    ))}
                  </div>
                  <FieldDescription className="text-xs">Quem é Pro e ainda não é VIP vê o banner na entrada da Área VIP; membros VIP veem acima do chat.</FieldDescription>
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <div className="grid gap-5 sm:grid-cols-2">
              <Field>
                <div className="flex items-center justify-between gap-2">
                  <FieldLabel htmlFor="offer-expiry">Termina em</FieldLabel>
                  <Controller
                    control={form.control}
                    name="withExpiry"
                    render={({ field }) => <Switch checked={field.value} onCheckedChange={field.onChange} aria-label="Definir data de término" />}
                  />
                </div>
                {withExpiry ? (
                  <Controller
                    control={form.control}
                    name="expiresAt"
                    render={({ field, fieldState }) => (
                      <>
                        <DatePicker id="offer-expiry" value={field.value} onChange={field.onChange} withTime={false} invalid={fieldState.invalid} />
                        <FieldError errors={[fieldState.error]} />
                      </>
                    )}
                  />
                ) : (
                  <FieldDescription className="text-xs">Sem prazo: fica no ar até você pausar.</FieldDescription>
                )}
              </Field>
              <Field>
                <div className="flex items-center justify-between gap-2">
                  <FieldLabel htmlFor="offer-limit">Vagas</FieldLabel>
                  <Controller
                    control={form.control}
                    name="withLimit"
                    render={({ field }) => <Switch checked={field.value} onCheckedChange={field.onChange} aria-label="Limitar vagas" />}
                  />
                </div>
                {withLimit ? (
                  <Controller
                    control={form.control}
                    name="maxRedemptions"
                    render={({ field, fieldState }) => (
                      <>
                        <Input
                          id="offer-limit"
                          type="number"
                          min={1}
                          aria-invalid={fieldState.invalid}
                          value={Number.isNaN(field.value) ? "" : field.value}
                          onChange={(e) => field.onChange(e.target.value === "" ? Number.NaN : Number(e.target.value))}
                        />
                        <FieldError errors={[fieldState.error]} />
                      </>
                    )}
                  />
                ) : (
                  <FieldDescription className="text-xs">Sem limite de vagas (1 por pessoa).</FieldDescription>
                )}
              </Field>
            </div>
            <Controller
              control={form.control}
              name="active"
              render={({ field }) => (
                <Field orientation="horizontal" className="rounded-xl border p-3">
                  <FieldContent>
                    <FieldTitle>
                      <label htmlFor="offer-active">Publicar agora</label>
                    </FieldTitle>
                    <FieldDescription className="text-xs">Desligado, a promoção fica salva mas o banner não aparece.</FieldDescription>
                  </FieldContent>
                  <Switch id="offer-active" checked={field.value} onCheckedChange={field.onChange} />
                </Field>
              )}
            />
          </FieldGroup>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button type="submit" form="offer-form" disabled={pending}>
            {pending ? <Spinner /> : <Save />} Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
