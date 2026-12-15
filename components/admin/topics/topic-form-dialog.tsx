"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Save } from "lucide-react"
import { useEffect } from "react"
import { Controller, useForm } from "react-hook-form"
import { z } from "zod"

import { COVER_OPTIONS, CoverArt } from "@/components/shared/cover-art"
import { DynamicIcon, TOPIC_ICON_OPTIONS } from "@/components/shared/dynamic-icon"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldContent, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldTitle } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { useAction } from "@/hooks/use-action"
import { CATEGORY_LABEL, LEVEL_LABEL } from "@/lib/labels"
import type { Topic } from "@/lib/mock/types"
import { topicService } from "@/lib/services"
import { FREE_ACCESS } from "@/lib/access"
import { AccessFields, accessSchema } from "../access-fields"
import { UserMultiSelect } from "../user-multi-select"

const schema = z.object({
  name: z.string().trim().min(2, { error: "Mínimo de 2 caracteres." }).max(40, { error: "Máximo de 40 caracteres." }),
  description: z.string().trim().min(10, { error: "Mínimo de 10 caracteres." }).max(120, { error: "Máximo de 120 caracteres." }),
  longDescription: z.string().trim().max(600, { error: "Máximo de 600 caracteres." }),
  icon: z.string(),
  cover: z.enum(["violet", "lime", "ocean", "sunset", "pink", "terminal", "aurora", "midnight"]),
  category: z.enum(["front-end", "back-end", "mobile", "dados", "carreira"]),
  level: z.enum(["iniciante", "intermediario", "avancado"]),
  rules: z.string(),
  moderatorIds: z.array(z.string()).min(1, { error: "Defina pelo menos um moderador." }),
  trending: z.boolean(),
  access: accessSchema,
})

type FormValues = z.infer<typeof schema>

function toFormValues(topic?: Topic, fallbackModerator?: string): FormValues {
  return topic
    ? { ...topic, rules: topic.rules.join("\n"), access: topic.access ?? FREE_ACCESS }
    : {
        name: "",
        description: "",
        longDescription: "",
        icon: "Code",
        cover: "violet",
        category: "front-end",
        level: "iniciante",
        rules: "Seja respeitoso(a).\nCompartilhe código com blocos formatados.",
        moderatorIds: fallbackModerator ? [fallbackModerator] : [],
        trending: false,
        access: FREE_ACCESS,
      }
}

export function TopicFormDialog({ topic, open, onOpenChange, currentUserId }: { topic?: Topic; open: boolean; onOpenChange: (open: boolean) => void; currentUserId: string }) {
  const { run, pending } = useAction()
  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: toFormValues(topic, currentUserId) })

  useEffect(() => {
    if (open) form.reset(toFormValues(topic, currentUserId))
  }, [open, topic, currentUserId, form])

  async function onSubmit(values: FormValues) {
    const input = {
      ...values,
      longDescription: values.longDescription || values.description,
      rules: values.rules
        .split("\n")
        .map((r) => r.trim())
        .filter(Boolean),
    }
    const ok = await run(() => (topic ? topicService.updateTopic(topic.id, input) : topicService.createTopic(input)).then(() => true), {
      success: topic ? "Assunto atualizado." : "Assunto criado! Já está visível para os alunos.",
    })
    if (ok) onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[94svh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{topic ? `Editar ${topic.name}` : "Novo assunto"}</DialogTitle>
          <DialogDescription>Comunidades onde os alunos discutem um tema.</DialogDescription>
        </DialogHeader>
        <form id="topic-form" onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            <Controller
              control={form.control}
              name="name"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="topic-name">Nome</FieldLabel>
                  <Input id="topic-name" aria-invalid={fieldState.invalid} {...field} />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name="description"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="topic-description">Descrição curta</FieldLabel>
                  <Input id="topic-description" aria-invalid={fieldState.invalid} {...field} />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name="longDescription"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="topic-long">Sobre (opcional)</FieldLabel>
                  <Textarea id="topic-long" rows={3} aria-invalid={fieldState.invalid} {...field} />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <div className="grid gap-5 sm:grid-cols-2">
              <Controller
                control={form.control}
                name="category"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="topic-category">Categoria</FieldLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="topic-category" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(CATEGORY_LABEL).map(([value, label]) => (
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
                name="level"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="topic-level">Nível</FieldLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="topic-level" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(LEVEL_LABEL).map(([value, label]) => (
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
                name="icon"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="topic-icon">Ícone</FieldLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="topic-icon" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {TOPIC_ICON_OPTIONS.map((icon) => (
                          <SelectItem key={icon} value={icon}>
                            <DynamicIcon name={icon} /> {icon}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="cover"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="topic-cover">Capa</FieldLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="topic-cover" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {COVER_OPTIONS.map((cover) => (
                          <SelectItem key={cover.key} value={cover.key}>
                            <CoverArt value={cover.key} pattern={false} className="size-4 rounded" /> {cover.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              />
            </div>
            <Controller
              control={form.control}
              name="moderatorIds"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="topic-moderators">Moderadores</FieldLabel>
                  <UserMultiSelect id="topic-moderators" value={field.value} onChange={field.onChange} placeholder="Selecionar moderadores..." />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name="rules"
              render={({ field }) => (
                <Field>
                  <FieldLabel htmlFor="topic-rules">Regras</FieldLabel>
                  <Textarea id="topic-rules" rows={4} {...field} />
                  <FieldDescription>Uma regra por linha.</FieldDescription>
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name="access"
              render={({ field, fieldState }) => (
                <AccessFields id="topic-access" variant="topic" value={field.value} onChange={field.onChange} error={fieldState.error as { price?: { message?: string } } | undefined} />
              )}
            />
            <Controller
              control={form.control}
              name="trending"
              render={({ field }) => (
                <Field orientation="horizontal" className="rounded-xl border p-3">
                  <FieldContent>
                    <FieldTitle>
                      <label htmlFor="topic-trending">Marcar como “🔥 Em alta”</label>
                    </FieldTitle>
                  </FieldContent>
                  <Switch id="topic-trending" checked={field.value} onCheckedChange={field.onChange} />
                </Field>
              )}
            />
          </FieldGroup>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button type="submit" form="topic-form" disabled={pending}>
            {pending ? <Spinner /> : <Save />} {topic ? "Salvar" : "Criar assunto"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
