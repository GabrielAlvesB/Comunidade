"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Megaphone, Send, Users } from "lucide-react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { z } from "zod"

import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { useAction } from "@/hooks/use-action"
import { useQuery } from "@/hooks/use-query"
import { timeAgo } from "@/lib/dates"
import { notificationService } from "@/lib/services"
import { memberCount } from "@/lib/services/topics"
import { useDb } from "@/lib/store/db-store"
import { formatNumber } from "@/lib/utils"

const schema = z.object({
  target: z.string(),
  title: z.string().trim().min(5, { error: "Mínimo de 5 caracteres." }).max(80, { error: "Máximo de 80 caracteres." }),
  body: z.string().trim().min(10, { error: "Mínimo de 10 caracteres." }).max(400, { error: "Máximo de 400 caracteres." }),
  href: z
    .string()
    .trim()
    .refine((v) => !v || v.startsWith("/"), { error: "Use um caminho interno, ex.: /eventos" }),
})

type FormValues = z.infer<typeof schema>

export function AnnouncementsView() {
  const topics = useDb((s) => s.topics)
  const { data: history, isLoading } = useQuery("admin:announcements", notificationService.listAnnouncements)
  const { run, pending } = useAction()
  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { target: "all", title: "", body: "", href: "" } })
  const target = useWatch({ control: form.control, name: "target" })
  const targetTopic = topics.find((t) => t.id === target)
  const bodyLength = useWatch({ control: form.control, name: "body" }).length

  async function onSubmit(values: FormValues) {
    const ok = await run(
      () =>
        notificationService
          .sendAnnouncement({
            title: values.title,
            body: values.body,
            href: values.href || undefined,
            target: values.target === "all" ? { kind: "all" } : { kind: "topic", topicId: values.target },
          })
          .then(() => true),
      { success: "Comunicado enviado! Os alunos já veem no sino de notificações. 📣" },
    )
    if (ok) form.reset({ target: values.target, title: "", body: "", href: "" })
  }

  const topicName = (id: string) => topics.find((t) => t.id === id)?.name ?? "Assunto removido"

  return (
    <div className="space-y-6">
      <PageHeader title="Comunicados" description="Envie avisos para todos os alunos ou para os membros de um assunto. Eles aparecem nas notificações." />
      <div className="grid gap-6 lg:grid-cols-[1fr_24rem]">
        <Card className="gap-5 px-5 sm:px-6">
          <CardHeader className="px-0">
            <CardTitle>Novo comunicado</CardTitle>
            <CardDescription>
              Alcance estimado:{" "}
              <span className="font-medium text-foreground">
                {target === "all" ? "todos os alunos" : targetTopic ? `${formatNumber(memberCount(targetTopic))} membros de ${targetTopic.name}` : "—"}
              </span>
            </CardDescription>
          </CardHeader>
          <CardContent className="px-0">
            <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
              <FieldGroup>
                <Controller
                  control={form.control}
                  name="target"
                  render={({ field }) => (
                    <Field>
                      <FieldLabel htmlFor="ann-target">Destinatários</FieldLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger id="ann-target" className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">📣 Todos os alunos</SelectItem>
                          {topics
                            .filter((t) => t.status !== "archived")
                            .map((t) => (
                              <SelectItem key={t.id} value={t.id}>
                                Membros de {t.name}
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                    </Field>
                  )}
                />
                <Controller
                  control={form.control}
                  name="title"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="ann-title">Título</FieldLabel>
                      <Input id="ann-title" placeholder="Ex.: Live extra nesta sexta!" aria-invalid={fieldState.invalid} {...field} />
                      <FieldError errors={[fieldState.error]} />
                    </Field>
                  )}
                />
                <Controller
                  control={form.control}
                  name="body"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <div className="flex items-center justify-between">
                        <FieldLabel htmlFor="ann-body">Mensagem</FieldLabel>
                        <span className="font-mono text-xs text-muted-foreground">{bodyLength}/400</span>
                      </div>
                      <Textarea id="ann-body" rows={4} aria-invalid={fieldState.invalid} {...field} />
                      <FieldError errors={[fieldState.error]} />
                    </Field>
                  )}
                />
                <Controller
                  control={form.control}
                  name="href"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="ann-href">Link ao clicar (opcional)</FieldLabel>
                      <Input id="ann-href" placeholder="/eventos" aria-invalid={fieldState.invalid} {...field} />
                      <FieldDescription>Caminho interno da plataforma.</FieldDescription>
                      <FieldError errors={[fieldState.error]} />
                    </Field>
                  )}
                />
                <div className="flex justify-end">
                  <Button type="submit" disabled={pending}>
                    {pending ? <Spinner /> : <Send />} Enviar comunicado
                  </Button>
                </div>
              </FieldGroup>
            </form>
          </CardContent>
        </Card>

        <section className="space-y-3">
          <h2 className="text-sm font-semibold">Enviados recentemente</h2>
          {isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-20 rounded-xl" />
              <Skeleton className="h-20 rounded-xl" />
            </div>
          ) : !history?.length ? (
            <EmptyState icon={Megaphone} title="Nenhum comunicado enviado" />
          ) : (
            <ul className="space-y-2">
              {history.slice(0, 8).map((n) => (
                <li key={n.id} className="rounded-xl border bg-card p-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium">{n.title}</p>
                    <span className="shrink-0 font-mono text-[11px] text-muted-foreground">{timeAgo(n.createdAt)}</span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{n.body}</p>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <Badge variant="secondary" className="gap-1">
                      <Users /> {n.target.kind === "all" ? "Todos" : n.target.kind === "topic" ? topicName(n.target.topicId) : "Usuário"}
                    </Badge>
                    <span className="text-[11px] text-muted-foreground">{n.readBy.length} leitura(s)</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
