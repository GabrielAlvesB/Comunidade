"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { addDays } from "date-fns"
import { Bell, Crown, EllipsisVertical, ExternalLink, Eye, EyeOff, Gem, Pencil, Pin, PinOff, Plus, Save, Sparkles, Trash } from "lucide-react"
import Link from "next/link"
import { useEffect, useState } from "react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { z } from "zod"

import { CoverArt, COVER_OPTIONS } from "@/components/shared/cover-art"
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
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Field, FieldContent, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldTitle } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { AudienceBadge, KIND_META } from "@/components/vip/vip-shared"
import { useAction } from "@/hooks/use-action"
import { useQuery } from "@/hooks/use-query"
import { formatDate } from "@/lib/dates"
import type { CoverKey, VipAudience, VipHighlight, VipHighlightKind } from "@/lib/mock/types"
import { vipService } from "@/lib/services"
import type { HighlightView } from "@/lib/services/vip"
import { cn, formatNumber } from "@/lib/utils"
import { DatePicker } from "../date-picker"

type AudienceFilter = "all" | VipAudience

/** ADM: exclusive banners of the VIP area, each one aimed at VIP, Elite or both. */
export function VipHighlightsView() {
  const { data, isLoading } = useQuery("vip:highlights-admin", vipService.listAllHighlights)
  const { run } = useAction()
  const [filter, setFilter] = useState<AudienceFilter>("all")
  const [editing, setEditing] = useState<{ highlight?: VipHighlight } | null>(null)
  const [deleting, setDeleting] = useState<VipHighlight | null>(null)

  const rows = (data ?? []).filter((v) => filter === "all" || v.highlight.audience.includes(filter))
  const count = (aud: AudienceFilter) => (data ?? []).filter((v) => v.highlight.active && (aud === "all" || v.highlight.audience.includes(aud))).length

  return (
    <div className="space-y-6">
      <PageHeader
        title="Área VIP"
        description="Banners exclusivos para os membros: novidades, lançamentos, eventos e conteúdos. Escolha se cada um aparece para VIP, Elite ou os dois."
        actions={
          <div className="flex gap-2">
            <Button variant="outline" asChild>
              <Link href="/vip">
                <ExternalLink /> Ver como membro
              </Link>
            </Button>
            <Button onClick={() => setEditing({})}>
              <Plus /> Novo destaque
            </Button>
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        {(
          [
            ["all", "No ar para alguém", Sparkles, "text-primary"],
            ["vip", "Membros VIP veem", Gem, "text-sky-600 dark:text-sky-400"],
            ["elite", "Membros Elite veem", Crown, "text-amber-600 dark:text-amber-400"],
          ] as const
        ).map(([aud, label, Icon, color]) => (
          <button
            key={aud}
            type="button"
            onClick={() => setFilter(aud)}
            aria-pressed={filter === aud}
            className={cn(
              "flex items-center gap-3 rounded-2xl border bg-card p-4 text-left transition-colors outline-none hover:border-primary/40 focus-visible:ring-2 focus-visible:ring-ring",
              filter === aud && "border-primary ring-1 ring-primary",
            )}
          >
            <Icon className={cn("size-5", color)} aria-hidden />
            <span>
              <span className="block text-2xl font-semibold tabular-nums">{isLoading ? "–" : count(aud)}</span>
              <span className="text-xs text-muted-foreground">{label}</span>
            </span>
          </button>
        ))}
      </div>

      {isLoading || !data ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-72 rounded-2xl" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState icon={Sparkles} title="Nenhum destaque" description="Publique o primeiro banner exclusivo da Área VIP." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((view) => (
            <HighlightCard
              key={view.highlight.id}
              view={view}
              onEdit={() => setEditing({ highlight: view.highlight })}
              onDelete={() => setDeleting(view.highlight)}
              onToggle={(patch, message) => run(() => vipService.saveHighlight({ ...view.highlight, ...patch }, view.highlight.id), { success: message })}
            />
          ))}
        </div>
      )}

      <HighlightFormDialog highlight={editing?.highlight} open={editing !== null} onOpenChange={(open) => !open && setEditing(null)} />

      <AlertDialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir “{deleting?.title}”?</AlertDialogTitle>
            <AlertDialogDescription>O banner sai da Área VIP na hora, e a lista de pessoas que pediram aviso é apagada.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => deleting && run(() => vipService.deleteHighlight(deleting.id), { success: "Destaque excluído." })}>
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function HighlightCard({
  view,
  onEdit,
  onDelete,
  onToggle,
}: {
  view: HighlightView
  onEdit: () => void
  onDelete: () => void
  onToggle: (patch: Partial<VipHighlight>, message: string) => void
}) {
  const { highlight: h } = view
  const Meta = KIND_META[h.kind]
  return (
    <article className={cn("flex flex-col overflow-hidden rounded-2xl border bg-card", !h.active && "opacity-60")}>
      <CoverArt value={h.cover} className="h-28">
        <div className="absolute inset-0 bg-linear-to-t from-black/70 to-black/10" />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <AudienceBadge audience={h.audience} />
          {h.pinned && (
            <span className="inline-flex items-center gap-1 rounded-full bg-black/40 px-2 py-0.5 text-[11px] text-white">
              <Pin className="size-3" /> Fixado
            </span>
          )}
        </div>
        <div className="absolute top-2 right-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="icon-sm" variant="secondary" className="bg-black/40 text-white hover:bg-black/60" aria-label={`Ações de ${h.title}`}>
                <EllipsisVertical />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={onEdit}>
                <Pencil /> Editar
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => onToggle({ pinned: !h.pinned }, h.pinned ? "Destaque desafixado." : "Destaque fixado no topo.")}>
                {h.pinned ? <PinOff /> : <Pin />} {h.pinned ? "Desafixar" : "Fixar no topo"}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => onToggle({ active: !h.active }, h.active ? "Destaque ocultado." : "Destaque publicado na Área VIP.")}>
                {h.active ? <EyeOff /> : <Eye />} {h.active ? "Ocultar" : "Publicar"}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={onDelete}>
                <Trash /> Excluir
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <p className="absolute bottom-3 left-3 flex items-center gap-1 text-xs font-medium text-white">
          <Meta.icon className="size-3.5" aria-hidden /> {Meta.label}
        </p>
      </CoverArt>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="leading-snug font-semibold">{h.title}</h3>
        <p className="line-clamp-2 text-sm text-muted-foreground">{h.description}</p>
        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-2 text-xs text-muted-foreground">
          {!h.active && <Badge variant="outline">Oculto</Badge>}
          {h.date && <span>{formatDate(h.date, "dd/MM/yyyy")}</span>}
          {h.kind === "em-breve" && (
            <span className="inline-flex items-center gap-1">
              <Bell className="size-3.5" aria-hidden /> <span className="font-medium text-foreground tabular-nums">{formatNumber(view.interestCount)}</span> pediram aviso
            </span>
          )}
          {h.ctaLabel && <span>Botão: “{h.ctaLabel}”</span>}
        </div>
      </div>
    </article>
  )
}

const KINDS: VipHighlightKind[] = ["novidade", "conteudo", "evento", "em-breve"]

const schema = z
  .object({
    kind: z.enum(["novidade", "em-breve", "evento", "conteudo"]),
    title: z.string().trim().min(4, { error: "Mínimo de 4 caracteres." }).max(70, { error: "Máximo de 70 caracteres." }),
    description: z.string().trim().min(10, { error: "Mínimo de 10 caracteres." }).max(240, { error: "Máximo de 240 caracteres." }),
    audience: z.enum(["both", "vip", "elite"]),
    cover: z.enum(["violet", "lime", "ocean", "sunset", "pink", "terminal", "aurora", "midnight"]),
    withDate: z.boolean(),
    date: z.string(),
    ctaLabel: z.string().trim().max(28, { error: "Máximo de 28 caracteres." }),
    ctaHref: z.string().trim(),
    pinned: z.boolean(),
    active: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if ((v.kind === "em-breve" || v.withDate) && !v.date) ctx.addIssue({ code: "custom", path: ["date"], message: "Escolha a data." })
    if (Boolean(v.ctaLabel) !== Boolean(v.ctaHref)) ctx.addIssue({ code: "custom", path: [v.ctaLabel ? "ctaHref" : "ctaLabel"], message: "Preencha texto e link do botão, ou deixe os dois vazios." })
    if (v.ctaHref && !/^(\/|https?:\/\/)/.test(v.ctaHref)) ctx.addIssue({ code: "custom", path: ["ctaHref"], message: "Use um caminho interno (/eventos) ou uma URL https://." })
  })

type FormValues = z.infer<typeof schema>

const audienceToForm = (a?: VipAudience[]): FormValues["audience"] => (!a || a.length === 2 ? "both" : a[0])
const formToAudience = (a: FormValues["audience"]): VipAudience[] => (a === "both" ? ["vip", "elite"] : [a])

const toValues = (h?: VipHighlight): FormValues => ({
  kind: h?.kind ?? "novidade",
  title: h?.title ?? "",
  description: h?.description ?? "",
  audience: audienceToForm(h?.audience),
  cover: h?.cover ?? "aurora",
  withDate: Boolean(h?.date),
  date: h?.date ?? addDays(new Date(), 14).toISOString(),
  ctaLabel: h?.ctaLabel ?? "",
  ctaHref: h?.ctaHref ?? "",
  pinned: h?.pinned ?? false,
  active: h?.active ?? true,
})

function HighlightFormDialog({ highlight, open, onOpenChange }: { highlight?: VipHighlight; open: boolean; onOpenChange: (open: boolean) => void }) {
  const { run, pending } = useAction()
  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: toValues(highlight) })
  const [kind, title, description, audience, cover, withDate, ctaLabel] = useWatch({
    control: form.control,
    name: ["kind", "title", "description", "audience", "cover", "withDate", "ctaLabel"],
  })
  const needsDate = kind === "em-breve" || withDate

  useEffect(() => {
    if (open) form.reset(toValues(highlight))
  }, [open, highlight, form])

  async function onSubmit(v: FormValues) {
    const ok = await run(
      () =>
        vipService
          .saveHighlight(
            {
              kind: v.kind,
              title: v.title,
              description: v.description,
              audience: formToAudience(v.audience),
              cover: v.cover as CoverKey,
              date: v.kind === "em-breve" || v.withDate ? v.date : null,
              ctaLabel: v.ctaLabel || null,
              ctaHref: v.ctaHref || null,
              pinned: v.pinned,
              active: v.active,
            },
            highlight?.id,
          )
          .then(() => true),
      { success: highlight ? "Destaque atualizado." : v.active ? "Destaque publicado na Área VIP! ✨" : "Destaque salvo (oculto)." },
    )
    if (ok) onOpenChange(false)
  }

  const Meta = KIND_META[kind]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[94svh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{highlight ? "Editar destaque" : "Novo destaque da Área VIP"}</DialogTitle>
          <DialogDescription>Aparece no carrossel “Exclusivo para você” (ou em “Em breve”, para lançamentos) só para o plano escolhido.</DialogDescription>
        </DialogHeader>

        {/* live preview */}
        <p className="-mb-2 text-xs font-medium text-muted-foreground">Prévia do banner</p>
        <CoverArt value={cover} className="h-44 rounded-2xl">
          <div className="absolute inset-0 bg-linear-to-r from-black/85 via-black/50 to-black/10" />
          <div className="relative flex h-full max-w-md flex-col justify-center gap-2 p-5 text-white">
            <div className="flex flex-wrap gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-zinc-900 uppercase">
                <Meta.icon className="size-3" /> {Meta.label}
              </span>
              <AudienceBadge audience={formToAudience(audience)} />
            </div>
            <p className="text-lg leading-tight font-semibold">{title || "Título do destaque"}</p>
            <p className="line-clamp-2 text-xs text-white/80">{description || "Uma descrição curta e chamativa."}</p>
            {ctaLabel && <span className="w-fit rounded-md bg-white px-2.5 py-1 text-xs font-medium text-zinc-900">{ctaLabel} →</span>}
          </div>
        </CoverArt>

        <form id="vip-highlight-form" onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            <Controller
              control={form.control}
              name="audience"
              render={({ field }) => (
                <Field>
                  <FieldLabel id="vh-audience-label">Para quem</FieldLabel>
                  <ToggleGroup type="single" variant="outline" value={field.value} onValueChange={(v) => v && field.onChange(v)} aria-labelledby="vh-audience-label" className="w-full">
                    <ToggleGroupItem value="both" className="flex-1">
                      VIP e Elite
                    </ToggleGroupItem>
                    <ToggleGroupItem value="vip" className="flex-1">
                      <Gem /> Só VIP
                    </ToggleGroupItem>
                    <ToggleGroupItem value="elite" className="flex-1">
                      <Crown /> Só Elite
                    </ToggleGroupItem>
                  </ToggleGroup>
                  <FieldDescription className="text-xs">
                    Use “Só Elite” para conteúdos premium e “Só VIP” para algo pensado para quem está no VIP. Admins sempre veem tudo.
                  </FieldDescription>
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name="kind"
              render={({ field }) => (
                <Field>
                  <FieldLabel id="vh-kind-label">Tipo</FieldLabel>
                  <div role="radiogroup" aria-labelledby="vh-kind-label" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {KINDS.map((k) => {
                      const M = KIND_META[k]
                      return (
                        <button
                          key={k}
                          type="button"
                          role="radio"
                          aria-checked={field.value === k}
                          onClick={() => field.onChange(k)}
                          className={cn(
                            "flex flex-col items-center gap-1 rounded-xl border p-3 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                            field.value === k ? "border-primary bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted",
                          )}
                        >
                          <M.icon className="size-4" aria-hidden /> {M.label}
                        </button>
                      )
                    })}
                  </div>
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name="title"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="vh-title">Título</FieldLabel>
                  <Input id="vh-title" placeholder="Ex.: Masterclass fechada de React Server Components" aria-invalid={fieldState.invalid} {...field} />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name="description"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="vh-description">Descrição</FieldLabel>
                  <Textarea id="vh-description" rows={3} aria-invalid={fieldState.invalid} {...field} />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name="cover"
              render={({ field }) => (
                <Field>
                  <FieldLabel id="vh-cover-label">Capa</FieldLabel>
                  <div role="radiogroup" aria-labelledby="vh-cover-label" className="grid grid-cols-4 gap-2 sm:grid-cols-8">
                    {COVER_OPTIONS.map((c) => (
                      <button
                        key={c.key}
                        type="button"
                        role="radio"
                        aria-checked={field.value === c.key}
                        aria-label={c.label}
                        title={c.label}
                        onClick={() => field.onChange(c.key)}
                        className={cn("h-10 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring", `cover-${c.key}`, field.value === c.key && "ring-2 ring-primary ring-offset-2 ring-offset-background")}
                      />
                    ))}
                  </div>
                </Field>
              )}
            />
            <div className="grid gap-5 sm:grid-cols-2">
              <Field>
                <div className="flex items-center justify-between gap-2">
                  <FieldLabel htmlFor="vh-date">{kind === "em-breve" ? "Data de lançamento" : kind === "evento" ? "Data do evento" : "Data"}</FieldLabel>
                  {kind !== "em-breve" && (
                    <Controller
                      control={form.control}
                      name="withDate"
                      render={({ field }) => <Switch checked={field.value} onCheckedChange={field.onChange} aria-label="Mostrar data" />}
                    />
                  )}
                </div>
                {needsDate ? (
                  <Controller
                    control={form.control}
                    name="date"
                    render={({ field, fieldState }) => (
                      <>
                        <DatePicker id="vh-date" value={field.value} onChange={field.onChange} withTime invalid={fieldState.invalid} />
                        <FieldError errors={[fieldState.error]} />
                      </>
                    )}
                  />
                ) : (
                  <FieldDescription className="text-xs">Sem data.</FieldDescription>
                )}
                {kind === "em-breve" && <FieldDescription className="text-xs">Membros veem a contagem regressiva e podem pedir aviso.</FieldDescription>}
              </Field>
              <div className="grid gap-3">
                <Controller
                  control={form.control}
                  name="ctaLabel"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="vh-cta-label">Botão (opcional)</FieldLabel>
                      <Input id="vh-cta-label" placeholder="Ex.: Assistir agora" aria-invalid={fieldState.invalid} {...field} />
                      <FieldError errors={[fieldState.error]} />
                    </Field>
                  )}
                />
                <Controller
                  control={form.control}
                  name="ctaHref"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="vh-cta-href" className="sr-only">
                        Link do botão
                      </FieldLabel>
                      <Input id="vh-cta-href" placeholder="/eventos ou /vip?aba=chat&canal=vagas" aria-invalid={fieldState.invalid} {...field} />
                      <FieldError errors={[fieldState.error]} />
                    </Field>
                  )}
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {(["pinned", "active"] as const).map((name) => (
                <Controller
                  key={name}
                  control={form.control}
                  name={name}
                  render={({ field }) => (
                    <Field orientation="horizontal" className="rounded-xl border p-3">
                      <FieldContent>
                        <FieldTitle>
                          <label htmlFor={`vh-${name}`}>{name === "pinned" ? "Fixar no topo" : "Publicado"}</label>
                        </FieldTitle>
                        <FieldDescription className="text-xs">{name === "pinned" ? "Primeiro slide do carrossel." : "Desligado, fica salvo mas oculto."}</FieldDescription>
                      </FieldContent>
                      <Switch id={`vh-${name}`} checked={field.value} onCheckedChange={field.onChange} />
                    </Field>
                  )}
                />
              ))}
            </div>
          </FieldGroup>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button type="submit" form="vip-highlight-form" disabled={pending}>
            {pending ? <Spinner /> : <Save />} {highlight ? "Salvar" : "Publicar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

