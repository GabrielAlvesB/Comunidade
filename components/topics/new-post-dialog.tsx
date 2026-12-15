"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Code, Send } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { useAction } from "@/hooks/use-action"
import { celebrate } from "@/lib/celebrate"
import type { Topic } from "@/lib/mock/types"
import { postService } from "@/lib/services"
import { CODE_LANGUAGES, parseTags } from "./code-fields"

const schema = z
  .object({
    title: z
      .string()
      .trim()
      .min(8, { error: "O título precisa ter pelo menos 8 caracteres." })
      .max(120, { error: "O título pode ter no máximo 120 caracteres." }),
    content: z
      .string()
      .trim()
      .min(20, { error: "Descreva melhor sua dúvida (mínimo de 20 caracteres)." })
      .max(4000, { error: "O conteúdo pode ter no máximo 4000 caracteres." }),
    tags: z.string().refine((value) => parseTags(value).length <= 5, { error: "Use no máximo 5 tags." }),
    includeCode: z.boolean(),
    language: z.string(),
    code: z.string(),
  })
  .refine((data) => !data.includeCode || data.code.trim().length > 0, { path: ["code"], error: "Cole o código ou desative o bloco de código." })

type FormValues = z.infer<typeof schema>

export function NewPostDialog({ topic, open, onOpenChange }: { topic: Topic; open: boolean; onOpenChange: (open: boolean) => void }) {
  const router = useRouter()
  const { run, pending } = useAction()
  const [submitted, setSubmitted] = useState(false)
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { title: "", content: "", tags: "", includeCode: false, language: "tsx", code: "" },
  })
  const includeCode = useWatch({ control: form.control, name: "includeCode" })
  const tagsPreview = parseTags(useWatch({ control: form.control, name: "tags" }))

  async function onSubmit(values: FormValues) {
    setSubmitted(true)
    const result = await run(() =>
      postService.createPost({
        topicId: topic.id,
        title: values.title,
        content: values.content,
        tags: parseTags(values.tags),
        code: values.includeCode ? { language: values.language, code: values.code } : undefined,
      }),
    )
    setSubmitted(false)
    if (!result) return
    toast.success("Post publicado! 🎉")
    celebrate(result.reward)
    form.reset()
    onOpenChange(false)
    router.push(`/assuntos/${topic.slug}/posts/${result.post.id}`)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Nova discussão em {topic.name}</DialogTitle>
          <DialogDescription>Seja claro(a) no título e mostre o que já tentou. Publicar vale +{postService.XP_PER_POST} XP.</DialogDescription>
        </DialogHeader>
        <form id="new-post" onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            <Controller
              control={form.control}
              name="title"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="post-title">Título</FieldLabel>
                  <Input id="post-title" placeholder="Ex.: useEffect rodando duas vezes no modo dev" aria-invalid={fieldState.invalid} {...field} />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name="content"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="post-content">Conteúdo</FieldLabel>
                  <Textarea
                    id="post-content"
                    rows={5}
                    placeholder="Explique o contexto, o que você esperava e o que aconteceu..."
                    aria-invalid={fieldState.invalid}
                    {...field}
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name="tags"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="post-tags">Tags</FieldLabel>
                  <Input id="post-tags" placeholder="hooks, useEffect, performance" aria-invalid={fieldState.invalid} {...field} />
                  <FieldDescription>Separe por vírgulas (até 5).</FieldDescription>
                  {tagsPreview.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {tagsPreview.map((tag) => (
                        <Badge key={tag} variant="secondary" className="font-mono">
                          #{tag}
                        </Badge>
                      ))}
                    </div>
                  )}
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name="includeCode"
              render={({ field }) => (
                <Field orientation="horizontal" className="rounded-lg border p-3">
                  <Code className="size-4 text-primary" aria-hidden />
                  <FieldLabel htmlFor="post-include-code" className="flex-1">
                    Incluir bloco de código
                  </FieldLabel>
                  <Switch id="post-include-code" checked={field.value} onCheckedChange={field.onChange} />
                </Field>
              )}
            />
            {includeCode && (
              <div className="grid gap-3 rounded-lg border bg-muted/30 p-3">
                <Controller
                  control={form.control}
                  name="language"
                  render={({ field }) => (
                    <Field>
                      <FieldLabel htmlFor="post-language">Linguagem</FieldLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger id="post-language" className="w-full sm:w-56">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {CODE_LANGUAGES.map((language) => (
                            <SelectItem key={language.value} value={language.value}>
                              {language.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>
                  )}
                />
                <Controller
                  control={form.control}
                  name="code"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="post-code">Código</FieldLabel>
                      <Textarea
                        id="post-code"
                        rows={7}
                        spellCheck={false}
                        className="bg-background font-mono text-[13px]"
                        placeholder={"function exemplo() {\n  // cole seu código aqui\n}"}
                        aria-invalid={fieldState.invalid}
                        {...field}
                      />
                      <FieldError errors={[fieldState.error]} />
                    </Field>
                  )}
                />
              </div>
            )}
          </FieldGroup>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button type="submit" form="new-post" disabled={pending || submitted}>
            {pending ? <Spinner /> : <Send />} Publicar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
