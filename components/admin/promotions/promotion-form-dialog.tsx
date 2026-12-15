"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { addDays } from "date-fns"
import { Save } from "lucide-react"
import { useEffect } from "react"
import { Controller, useForm, useWatch, type Control } from "react-hook-form"
import { z } from "zod"

import { PromoBanner } from "@/components/promotions/promo-banner"
import { COVER_OPTIONS } from "@/components/shared/cover-art"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldContent, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldTitle } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { useAction } from "@/hooks/use-action"
import type { Promotion } from "@/lib/mock/types"
import { promotionService } from "@/lib/services"
import { DatePicker } from "../date-picker"

const schema = z
  .object({
    title: z.string().trim().min(5, { error: "Mínimo de 5 caracteres." }).max(80, { error: "Máximo de 80 caracteres." }),
    subtitle: z.string().trim().min(10, { error: "Mínimo de 10 caracteres." }).max(160, { error: "Máximo de 160 caracteres." }),
    category: z.string().trim().min(2, { error: "Informe a categoria." }),
    image: z.string().trim().min(1, { error: "Escolha um gradiente ou informe uma URL." }),
    originalPrice: z.number({ error: "Informe um valor." }).positive({ error: "O preço deve ser maior que zero." }),
    promoPrice: z.number({ error: "Informe um valor." }).positive({ error: "O preço deve ser maior que zero." }),
    startsAt: z.string().min(1, { error: "Informe a data de início." }),
    endsAt: z.string().min(1, { error: "Informe a data de fim." }),
    tag: z.enum(["none", "mais-vendido", "novo"]),
    active: z.boolean(),
    showInBanner: z.boolean(),
    featured: z.boolean(),
  })
  .refine((d) => d.promoPrice < d.originalPrice, { path: ["promoPrice"], error: "O preço promocional deve ser menor que o original." })
  .refine((d) => new Date(d.endsAt) > new Date(d.startsAt), { path: ["endsAt"], error: "O fim deve ser depois do início." })
  .refine((d) => /^https?:\/\//.test(d.image) || COVER_OPTIONS.some((c) => c.key === d.image), {
    path: ["image"],
    error: "Use uma URL começando com https:// ou um gradiente da lista.",
  })

type FormValues = z.infer<typeof schema>

function toFormValues(promotion?: Promotion): FormValues {
  const now = new Date()
  return promotion
    ? { ...promotion, tag: promotion.tag ?? "none" }
    : {
        title: "",
        subtitle: "",
        category: "Curso",
        image: "violet",
        originalPrice: 497,
        promoPrice: 247,
        startsAt: now.toISOString(),
        endsAt: addDays(now, 7).toISOString(),
        tag: "novo",
        active: true,
        showInBanner: true,
        featured: true,
      }
}

export function PromotionFormDialog({ promotion, open, onOpenChange }: { promotion?: Promotion; open: boolean; onOpenChange: (open: boolean) => void }) {
  const { run, pending } = useAction()
  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: toFormValues(promotion) })

  useEffect(() => {
    if (open) form.reset(toFormValues(promotion))
  }, [open, promotion, form])

  async function onSubmit(values: FormValues) {
    const input = { ...values, tag: values.tag === "none" ? null : values.tag }
    const ok = await run(
      () => (promotion ? promotionService.updatePromotion(promotion.id, input) : promotionService.createPromotion(input)).then(() => true),
      { success: promotion ? "Promoção atualizada." : "Promoção criada! Já aparece na Home se estiver ativa." },
    )
    if (ok) onOpenChange(false)
  }

  const isCover = (value: string) => COVER_OPTIONS.some((c) => c.key === value)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[94svh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>{promotion ? "Editar promoção" : "Nova promoção"}</DialogTitle>
          <DialogDescription>Banners ativos e dentro do período aparecem no carrossel da Home.</DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <p className="font-mono text-xs text-muted-foreground">{"// prévia na Home"}</p>
          <Preview control={form.control} />
        </div>

        <form id="promotion-form" onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            <div className="grid gap-5 sm:grid-cols-[1fr_12rem]">
              <Controller
                control={form.control}
                name="title"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="promo-title">Título</FieldLabel>
                    <Input id="promo-title" aria-invalid={fieldState.invalid} {...field} />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="category"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="promo-category">Categoria</FieldLabel>
                    <Input id="promo-category" list="promo-categories" aria-invalid={fieldState.invalid} {...field} />
                    <datalist id="promo-categories">
                      <option value="Curso" />
                      <option value="Formação" />
                      <option value="Mentoria" />
                      <option value="Bootcamp" />
                    </datalist>
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
            </div>
            <Controller
              control={form.control}
              name="subtitle"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="promo-subtitle">Descrição curta</FieldLabel>
                  <Textarea id="promo-subtitle" rows={2} aria-invalid={fieldState.invalid} {...field} />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name="image"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="promo-image">Imagem</FieldLabel>
                  <div className="grid gap-2 sm:grid-cols-[12rem_1fr]">
                    <Select value={isCover(field.value) ? field.value : "url"} onValueChange={(v) => field.onChange(v === "url" ? "https://placehold.co/1200x400/7c3aed/ffffff?text=Hora+de+Codar" : v)}>
                      <SelectTrigger aria-label="Tipo de imagem" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {COVER_OPTIONS.map((c) => (
                          <SelectItem key={c.key} value={c.key}>
                            Gradiente: {c.label}
                          </SelectItem>
                        ))}
                        <SelectItem value="url">URL de imagem</SelectItem>
                      </SelectContent>
                    </Select>
                    {!isCover(field.value) && <Input id="promo-image" placeholder="https://placehold.co/1200x400" aria-invalid={fieldState.invalid} {...field} />}
                  </div>
                  <FieldDescription>Use um gradiente da marca ou uma imagem de placeholder (ex.: placehold.co).</FieldDescription>
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <div className="grid gap-5 sm:grid-cols-3">
              {(["originalPrice", "promoPrice"] as const).map((name) => (
                <Controller
                  key={name}
                  control={form.control}
                  name={name}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor={`promo-${name}`}>{name === "originalPrice" ? "Preço original" : "Preço promocional"}</FieldLabel>
                      <InputGroup>
                        <InputGroupAddon>
                          <InputGroupText>R$</InputGroupText>
                        </InputGroupAddon>
                        <InputGroupInput
                          id={`promo-${name}`}
                          type="number"
                          min={0}
                          step="0.01"
                          inputMode="decimal"
                          aria-invalid={fieldState.invalid}
                          value={Number.isNaN(field.value) ? "" : field.value}
                          onChange={(e) => field.onChange(e.target.value === "" ? Number.NaN : Number(e.target.value))}
                          onBlur={field.onBlur}
                        />
                      </InputGroup>
                      <FieldError errors={[fieldState.error]} />
                    </Field>
                  )}
                />
              ))}
              <Controller
                control={form.control}
                name="tag"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="promo-tag">Selo</FieldLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="promo-tag" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Sem selo</SelectItem>
                        <SelectItem value="mais-vendido">🔥 Mais vendido</SelectItem>
                        <SelectItem value="novo">✨ Novo</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              />
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              {(["startsAt", "endsAt"] as const).map((name) => (
                <Controller
                  key={name}
                  control={form.control}
                  name={name}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor={`promo-${name}`}>{name === "startsAt" ? "Início" : "Fim (contador regressivo)"}</FieldLabel>
                      <DatePicker id={`promo-${name}`} value={field.value} onChange={field.onChange} invalid={fieldState.invalid} />
                      <FieldError errors={[fieldState.error]} />
                    </Field>
                  )}
                />
              ))}
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {(
                [
                  ["active", "Ativa", "Desativada não aparece em lugar nenhum."],
                  ["showInBanner", "Banner da Home", "Exibe no carrossel."],
                  ["featured", "Ofertas em destaque", "Exibe no grid de ofertas."],
                ] as const
              ).map(([name, title, description]) => (
                <Controller
                  key={name}
                  control={form.control}
                  name={name}
                  render={({ field }) => (
                    <Field orientation="horizontal" className="rounded-xl border p-3">
                      <FieldContent>
                        <FieldTitle>
                          <label htmlFor={`promo-${name}`}>{title}</label>
                        </FieldTitle>
                        <FieldDescription className="text-xs">{description}</FieldDescription>
                      </FieldContent>
                      <Switch id={`promo-${name}`} checked={field.value} onCheckedChange={field.onChange} />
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
          <Button type="submit" form="promotion-form" disabled={pending}>
            {pending ? <Spinner /> : <Save />} {promotion ? "Salvar alterações" : "Criar promoção"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function Preview({ control }: { control: Control<FormValues> }) {
  const v = useWatch({ control })
  const original = Number(v.originalPrice) || 0
  const promo = Number(v.promoPrice) || 0
  return (
    <div className="pointer-events-none select-none" inert>
      <PromoBanner
        className="min-h-72"
        promotion={{
          id: "preview",
          title: v.title || "Título da promoção",
          subtitle: v.subtitle || "Descrição curta da oferta aparece aqui.",
          image: v.image || "violet",
          originalPrice: original,
          promoPrice: promo,
          startsAt: v.startsAt ?? new Date().toISOString(),
          endsAt: v.endsAt ?? new Date().toISOString(),
          active: true,
          showInBanner: true,
          featured: true,
          tag: v.tag && v.tag !== "none" ? v.tag : null,
          order: 0,
          salesCount: 0,
          category: v.category || "Curso",
        }}
      />
    </div>
  )
}
