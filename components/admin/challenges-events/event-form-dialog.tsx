"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { addDays } from "date-fns"
import { Save } from "lucide-react"
import { useEffect } from "react"
import { Controller, useForm } from "react-hook-form"
import { z } from "zod"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { useAction } from "@/hooks/use-action"
import { EVENT_TYPE_LABEL } from "@/lib/labels"
import type { CommunityEvent } from "@/lib/mock/types"
import { eventService } from "@/lib/services"
import { useDb } from "@/lib/store/db-store"
import { FREE_ACCESS } from "@/lib/access"
import { AccessFields, accessSchema } from "../access-fields"
import { DatePicker } from "../date-picker"

const schema = z.object({
  title: z.string().trim().min(5, { error: "Mínimo de 5 caracteres." }).max(90, { error: "Máximo de 90 caracteres." }),
  description: z.string().trim().min(15, { error: "Mínimo de 15 caracteres." }),
  type: z.enum(["live", "workshop", "mentoria"]),
  startsAt: z.string().min(1, { error: "Informe a data." }),
  durationMin: z.number({ error: "Informe a duração." }).int().min(15, { error: "Mínimo de 15 minutos." }).max(600, { error: "Máximo de 10 horas." }),
  host: z.string().trim().min(3, { error: "Informe quem vai apresentar." }),
  hostRole: z.string().trim().min(2, { error: "Informe o cargo." }),
  topicId: z.string(),
  access: accessSchema,
})

type FormValues = z.infer<typeof schema>

const toFormValues = (e?: CommunityEvent): FormValues =>
  e
    ? { ...e, topicId: e.topicId ?? "none", access: e.access ?? FREE_ACCESS }
    : {
        title: "",
        description: "",
        type: "live",
        startsAt: (() => {
          const d = addDays(new Date(), 3)
          d.setHours(19, 0, 0, 0)
          return d.toISOString()
        })(),
        durationMin: 60,
        host: "",
        hostRole: "",
        topicId: "none",
        access: FREE_ACCESS,
      }

export function EventFormDialog({ event, open, onOpenChange }: { event?: CommunityEvent; open: boolean; onOpenChange: (open: boolean) => void }) {
  const topics = useDb((s) => s.topics)
  const { run, pending } = useAction()
  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: toFormValues(event) })

  useEffect(() => {
    if (open) form.reset(toFormValues(event))
  }, [open, event, form])

  async function onSubmit(values: FormValues) {
    const input = { ...values, topicId: values.topicId === "none" ? null : values.topicId }
    const ok = await run(() => (event ? eventService.updateEvent(event.id, input) : eventService.createEvent(input)).then(() => true), {
      success: event ? "Evento atualizado." : "Evento criado! Já aparece na agenda dos alunos.",
    })
    if (ok) onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[94svh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{event ? "Editar evento" : "Novo evento"}</DialogTitle>
          <DialogDescription>Lives, workshops e mentorias da comunidade.</DialogDescription>
        </DialogHeader>
        <form id="event-form" onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            <Controller
              control={form.control}
              name="title"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="ev-title">Título</FieldLabel>
                  <Input id="ev-title" aria-invalid={fieldState.invalid} {...field} />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name="description"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="ev-description">Descrição</FieldLabel>
                  <Textarea id="ev-description" rows={3} aria-invalid={fieldState.invalid} {...field} />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <div className="grid gap-5 sm:grid-cols-2">
              <Controller
                control={form.control}
                name="type"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="ev-type">Tipo</FieldLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="ev-type" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(EVENT_TYPE_LABEL).map(([value, label]) => (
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
                name="topicId"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="ev-topic">Assunto relacionado</FieldLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="ev-topic" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Nenhum</SelectItem>
                        {topics.map((t) => (
                          <SelectItem key={t.id} value={t.id}>
                            {t.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              />
            </div>
            <div className="grid gap-5 sm:grid-cols-[1fr_8rem]">
              <Controller
                control={form.control}
                name="startsAt"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="ev-starts">Data e horário</FieldLabel>
                    <DatePicker id="ev-starts" value={field.value} onChange={field.onChange} invalid={fieldState.invalid} />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="durationMin"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="ev-duration">Duração (min)</FieldLabel>
                    <Input
                      id="ev-duration"
                      type="number"
                      aria-invalid={fieldState.invalid}
                      value={Number.isNaN(field.value) ? "" : field.value}
                      onChange={(e) => field.onChange(e.target.value === "" ? Number.NaN : Number(e.target.value))}
                      onBlur={field.onBlur}
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <Controller
                control={form.control}
                name="host"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="ev-host">Apresentador(a)</FieldLabel>
                    <Input id="ev-host" aria-invalid={fieldState.invalid} {...field} />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="hostRole"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="ev-host-role">Cargo</FieldLabel>
                    <Input id="ev-host-role" placeholder="Ex.: Tech Lead" aria-invalid={fieldState.invalid} {...field} />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
            </div>
            <Controller
              control={form.control}
              name="access"
              render={({ field, fieldState }) => (
                <AccessFields id="ev-access" variant="event" value={field.value} onChange={field.onChange} error={fieldState.error as { price?: { message?: string } } | undefined} />
              )}
            />
          </FieldGroup>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button type="submit" form="event-form" disabled={pending}>
            {pending ? <Spinner /> : <Save />} Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
