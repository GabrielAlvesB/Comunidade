"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { addDays } from "date-fns"
import { Save } from "lucide-react"
import { useEffect } from "react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { z } from "zod"

import { BadgeMedal } from "@/components/shared/badge-medal"
import { BADGE_ICON_OPTIONS, DynamicIcon } from "@/components/shared/dynamic-icon"
import { parseTags } from "@/components/topics/code-fields"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldContent, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet, FieldTitle } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { useAction } from "@/hooks/use-action"
import { CHALLENGE_MIN_PLAN } from "@/lib/access"
import { DIFFICULTY_LABEL } from "@/lib/labels"
import type { Badge, BadgeTone, Challenge } from "@/lib/mock/types"
import { challengeService } from "@/lib/services"
import { MAX_EXAMPLE_IMAGES } from "@/lib/services/challenges"
import { useDb } from "@/lib/store/db-store"
import { cn } from "@/lib/utils"
import { AccessFields, accessSchema } from "../access-fields"
import { DatePicker } from "../date-picker"
import { ExampleImagesField } from "./example-images-field"

const TONES: Array<{ value: BadgeTone; label: string; swatch: string }> = [
  { value: "violet", label: "Violeta", swatch: "bg-violet-500" },
  { value: "pink", label: "Rosa", swatch: "bg-pink-500" },
  { value: "amber", label: "Âmbar", swatch: "bg-amber-500" },
  { value: "sky", label: "Azul", swatch: "bg-sky-500" },
  { value: "lime", label: "Verde", swatch: "bg-lime-500" },
]

const schema = z
  .object({
    title: z.string().trim().min(5, { error: "Mínimo de 5 caracteres." }).max(80, { error: "Máximo de 80 caracteres." }),
    description: z.string().trim().min(20, { error: "Descreva o que deve ser feito (mínimo de 20 caracteres)." }),
    deliverable: z.string().trim().min(10, { error: "Explique como o participante envia o resultado." }),
    rules: z.string().trim().min(10, { error: "Descreva regras, prazos e critérios de avaliação." }),
    restrictions: z.string().trim(),
    exampleImages: z.array(z.string()).max(MAX_EXAMPLE_IMAGES, { error: `Máximo de ${MAX_EXAMPLE_IMAGES} imagens.` }),
    season: z.string().trim().max(40, { error: "Máximo de 40 caracteres." }),
    difficulty: z.enum(["facil", "medio", "dificil"]),
    xp: z.number({ error: "Informe o XP." }).int({ error: "Use um número inteiro." }).min(10, { error: "Mínimo de 10 XP." }).max(2000, { error: "Máximo de 2000 XP." }),
    tags: z.string(),
    deadline: z.string().refine((v) => new Date(v).getTime() > Date.now(), { error: "O prazo deve ser no futuro." }),
    weekly: z.boolean(),
    access: accessSchema,
    badgeEnabled: z.boolean(),
    badge: z.object({
      name: z.string().trim(),
      description: z.string().trim(),
      icon: z.string(),
      tone: z.enum(["violet", "lime", "amber", "sky", "pink"]),
    }),
  })
  .superRefine((values, ctx) => {
    if (!values.badgeEnabled) return
    if (values.badge.name.length < 3) ctx.addIssue({ code: "custom", path: ["badge", "name"], message: "Dê um nome à conquista (mínimo de 3 caracteres)." })
    if (values.badge.description.length < 10) ctx.addIssue({ code: "custom", path: ["badge", "description"], message: "Descreva a conquista (mínimo de 10 caracteres)." })
  })

type FormValues = z.infer<typeof schema>

const EMPTY_BADGE: FormValues["badge"] = { name: "", description: "", icon: "Trophy", tone: "violet" }

function toFormValues(c: Challenge | undefined, badge: Badge | undefined): FormValues {
  if (!c) {
    return {
      title: "",
      description: "",
      deliverable: "Envie o link do repositório público no GitHub (com README explicando como rodar).",
      rules: "",
      restrictions: "",
      exampleImages: [],
      season: "",
      difficulty: "medio",
      xp: 200,
      tags: "",
      deadline: addDays(new Date(), 7).toISOString(),
      weekly: false,
      access: { minPlan: CHALLENGE_MIN_PLAN, price: null },
      badgeEnabled: false,
      badge: EMPTY_BADGE,
    }
  }
  return {
    title: c.title,
    description: c.description,
    deliverable: c.deliverable,
    rules: c.rules,
    restrictions: c.restrictions,
    exampleImages: c.exampleImages,
    season: c.season ?? "",
    difficulty: c.difficulty,
    xp: c.xp,
    tags: c.tags.join(", "),
    deadline: c.deadline,
    weekly: c.weekly,
    access: { minPlan: !c.access || c.access.minPlan === "free" ? CHALLENGE_MIN_PLAN : c.access.minPlan, price: null },
    badgeEnabled: Boolean(badge),
    badge: badge ? { name: badge.name, description: badge.description, icon: badge.icon, tone: badge.tone } : EMPTY_BADGE,
  }
}

export function ChallengeFormDialog({ challenge, open, onOpenChange }: { challenge?: Challenge; open: boolean; onOpenChange: (open: boolean) => void }) {
  const { run, pending } = useAction()
  const linkedBadge = useDb((s) => (challenge?.badgeId ? s.badges.find((b) => b.id === challenge.badgeId) : undefined))
  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: toFormValues(challenge, linkedBadge) })
  const badgeEnabled = useWatch({ control: form.control, name: "badgeEnabled" })
  const badgePreview = useWatch({ control: form.control, name: "badge" })
  const title = useWatch({ control: form.control, name: "title" })

  useEffect(() => {
    if (open) form.reset(toFormValues(challenge, linkedBadge))
    // linkedBadge is read only when the dialog opens
  }, [open, challenge, form]) // eslint-disable-line react-hooks/exhaustive-deps

  async function onSubmit(values: FormValues) {
    const { badgeEnabled: withBadge, badge, ...rest } = values
    const input = { ...rest, season: rest.season || null, tags: parseTags(rest.tags).map((t) => t.replace(/-/g, " ")) }
    const badgeInput = withBadge ? badge : null
    const ok = await run(
      () => (challenge ? challengeService.updateChallenge(challenge.id, input, badgeInput) : challengeService.createChallenge(input, badgeInput)).then(() => true),
      { success: challenge ? "Desafio atualizado." : withBadge ? "Desafio e conquista publicados! 🏅" : "Desafio publicado!" },
    )
    if (ok) onOpenChange(false)
  }

  const textField = (name: "description" | "deliverable" | "rules" | "restrictions", label: string, description: string, rows = 3, placeholder?: string) => (
    <Controller
      control={form.control}
      name={name}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={`ch-${name}`}>{label}</FieldLabel>
          <Textarea id={`ch-${name}`} rows={rows} placeholder={placeholder} aria-invalid={fieldState.invalid} {...field} />
          <FieldDescription className="text-xs">{description}</FieldDescription>
          <FieldError errors={[fieldState.error]} />
        </Field>
      )}
    />
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[94svh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{challenge ? "Editar desafio" : "Novo desafio"}</DialogTitle>
          <DialogDescription>Briefing completo, exemplos de entrega e, se quiser, uma conquista exclusiva para quem concluir.</DialogDescription>
        </DialogHeader>
        <form id="challenge-form" onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            <Controller
              control={form.control}
              name="title"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="ch-title">Título</FieldLabel>
                  <Input id="ch-title" aria-invalid={fieldState.invalid} {...field} />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />

            <FieldSet>
              <FieldLegend>Briefing</FieldLegend>
              {textField("description", "Descrição", "O que deve ser feito.", 4)}
              {textField("deliverable", "Forma de entrega", "Como o participante envia o resultado (link, arquivo, deploy...).", 2)}
              {textField("rules", "Funcionamento", "Regras, prazos e critérios de avaliação.", 3, "Ex.: individual, até 24/12, critérios: funcionamento (40%), código (30%)...")}
              {textField("restrictions", "Restrições (opcional)", "Limitações sobre como o desafio deve ser feito.", 2, "Ex.: sem bibliotecas de UI prontas, precisa funcionar no celular...")}
            </FieldSet>

            <Controller
              control={form.control}
              name="exampleImages"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel>Imagens de exemplo (opcional)</FieldLabel>
                  <FieldDescription className="text-xs">Mostre como a entrega deve ficar. Até {MAX_EXAMPLE_IMAGES} imagens de até 5 MB (reduzidas automaticamente).</FieldDescription>
                  <ExampleImagesField value={field.value} onChange={field.onChange} max={MAX_EXAMPLE_IMAGES} />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />

            <FieldSet>
              <FieldLegend>Configuração</FieldLegend>
              <div className="grid gap-5 sm:grid-cols-2">
                <Controller
                  control={form.control}
                  name="difficulty"
                  render={({ field }) => (
                    <Field>
                      <FieldLabel htmlFor="ch-difficulty">Dificuldade</FieldLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger id="ch-difficulty" className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.entries(DIFFICULTY_LABEL).map(([value, label]) => (
                            <SelectItem key={value} value={value}>
                              {label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>
                  )}
                />
                <Controller
                  control={form.control}
                  name="xp"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="ch-xp">Recompensa (XP)</FieldLabel>
                      <Input
                        id="ch-xp"
                        type="number"
                        inputMode="numeric"
                        aria-invalid={fieldState.invalid}
                        value={Number.isNaN(field.value) ? "" : field.value}
                        onChange={(e) => field.onChange(e.target.value === "" ? Number.NaN : Number(e.target.value))}
                        onBlur={field.onBlur}
                      />
                      <FieldError errors={[fieldState.error]} />
                    </Field>
                  )}
                />
                <Controller
                  control={form.control}
                  name="deadline"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="ch-deadline">Prazo</FieldLabel>
                      <DatePicker id="ch-deadline" value={field.value} onChange={field.onChange} invalid={fieldState.invalid} />
                      <FieldError errors={[fieldState.error]} />
                    </Field>
                  )}
                />
                <Controller
                  control={form.control}
                  name="season"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="ch-season">Temporada (opcional)</FieldLabel>
                      <Input id="ch-season" placeholder="Ex.: Natal 2026, Férias de julho" aria-invalid={fieldState.invalid} {...field} />
                      <FieldError errors={[fieldState.error]} />
                    </Field>
                  )}
                />
              </div>
              <Controller
                control={form.control}
                name="tags"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="ch-tags">Tecnologias</FieldLabel>
                    <Input id="ch-tags" placeholder="React, TypeScript, API" {...field} />
                    <FieldDescription>Separe por vírgulas.</FieldDescription>
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="access"
                render={({ field, fieldState }) => (
                  <AccessFields id="ch-access" variant="challenge" value={field.value} onChange={field.onChange} error={fieldState.error as { price?: { message?: string } } | undefined} />
                )}
              />
              <Controller
                control={form.control}
                name="weekly"
                render={({ field }) => (
                  <Field orientation="horizontal" className="rounded-xl border p-3">
                    <FieldContent>
                      <FieldTitle>
                        <label htmlFor="ch-weekly">Desafio da semana</label>
                      </FieldTitle>
                      <FieldDescription className="text-xs">Destaque na Home (substitui o atual).</FieldDescription>
                    </FieldContent>
                    <Switch id="ch-weekly" checked={field.value} onCheckedChange={field.onChange} />
                  </Field>
                )}
              />
            </FieldSet>

            <div className={cn("space-y-4 rounded-xl border p-4", badgeEnabled && "border-pink-500/40 bg-pink-500/5")}>
              <Controller
                control={form.control}
                name="badgeEnabled"
                render={({ field }) => (
                  <Field orientation="horizontal">
                    <FieldContent>
                      <FieldTitle>
                        <label htmlFor="ch-badge">Criar conquista para este desafio</label>
                      </FieldTitle>
                      <FieldDescription className="text-xs">Quem concluir desbloqueia a conquista. Ótimo para desafios sazonais (edição limitada).</FieldDescription>
                    </FieldContent>
                    <Switch id="ch-badge" checked={field.value} onCheckedChange={field.onChange} />
                  </Field>
                )}
              />
              {badgeEnabled && (
                <div className="grid gap-5 sm:grid-cols-[1fr_9rem]">
                  <div className="space-y-4">
                    <Controller
                      control={form.control}
                      name="badge.name"
                      render={({ field, fieldState }) => (
                        <Field data-invalid={fieldState.invalid}>
                          <FieldLabel htmlFor="ch-badge-name">Nome da conquista</FieldLabel>
                          <Input id="ch-badge-name" placeholder="Ex.: Elfo do Código" aria-invalid={fieldState.invalid} {...field} />
                          <FieldError errors={[fieldState.error]} />
                        </Field>
                      )}
                    />
                    <Controller
                      control={form.control}
                      name="badge.description"
                      render={({ field, fieldState }) => (
                        <Field data-invalid={fieldState.invalid}>
                          <FieldLabel htmlFor="ch-badge-description">Descrição</FieldLabel>
                          <Input id="ch-badge-description" placeholder="Ex.: Concluiu o desafio de Natal 2026." aria-invalid={fieldState.invalid} {...field} />
                          <FieldError errors={[fieldState.error]} />
                        </Field>
                      )}
                    />
                    <Controller
                      control={form.control}
                      name="badge.icon"
                      render={({ field }) => (
                        <Field>
                          <FieldLabel id="ch-badge-icon-label">Ícone</FieldLabel>
                          <div role="radiogroup" aria-labelledby="ch-badge-icon-label" className="flex flex-wrap gap-1.5">
                            {BADGE_ICON_OPTIONS.map((icon) => (
                              <button
                                key={icon}
                                type="button"
                                role="radio"
                                aria-checked={field.value === icon}
                                aria-label={icon}
                                onClick={() => field.onChange(icon)}
                                className={cn(
                                  "flex size-9 items-center justify-center rounded-lg border outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring",
                                  field.value === icon && "border-primary bg-primary/10 text-primary",
                                )}
                              >
                                <DynamicIcon name={icon} className="size-4" />
                              </button>
                            ))}
                          </div>
                        </Field>
                      )}
                    />
                    <Controller
                      control={form.control}
                      name="badge.tone"
                      render={({ field }) => (
                        <Field>
                          <FieldLabel id="ch-badge-tone-label">Cor</FieldLabel>
                          <div role="radiogroup" aria-labelledby="ch-badge-tone-label" className="flex gap-2">
                            {TONES.map((tone) => (
                              <button
                                key={tone.value}
                                type="button"
                                role="radio"
                                aria-checked={field.value === tone.value}
                                aria-label={tone.label}
                                onClick={() => field.onChange(tone.value)}
                                className={cn(
                                  "size-7 rounded-full ring-offset-2 ring-offset-background outline-none focus-visible:ring-2 focus-visible:ring-ring",
                                  tone.swatch,
                                  field.value === tone.value && "ring-2 ring-foreground",
                                )}
                              />
                            ))}
                          </div>
                        </Field>
                      )}
                    />
                  </div>
                  <div className="flex flex-col items-center gap-2 rounded-xl border bg-card p-4 text-center" aria-label="Prévia da conquista">
                    <BadgeMedal badge={{ id: "preview", hint: "", ...badgePreview, name: badgePreview.name || "Conquista" }} size="lg" />
                    <p className="text-sm font-semibold">{badgePreview.name || "Nome da conquista"}</p>
                    <p className="line-clamp-3 text-xs text-muted-foreground">{badgePreview.description || `Concluiu “${title || "o desafio"}”.`}</p>
                  </div>
                </div>
              )}
            </div>
          </FieldGroup>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button type="submit" form="challenge-form" disabled={pending}>
            {pending ? <Spinner /> : <Save />} Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
