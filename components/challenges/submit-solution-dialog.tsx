"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { FolderGit2, Send } from "lucide-react"
import { useState } from "react"
import { Controller, useForm } from "react-hook-form"
import { z } from "zod"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Spinner } from "@/components/ui/spinner"
import { useAction } from "@/hooks/use-action"
import { celebrate } from "@/lib/celebrate"
import type { Challenge } from "@/lib/mock/types"
import { challengeService } from "@/lib/services"

const schema = z.object({
  url: z
    .string()
    .trim()
    .min(1, { error: "Informe o link do repositório." })
    .regex(/^https:\/\/(www\.)?github\.com\/[\w.-]+\/[\w.-]+\/?$/i, {
      error: "Use um link de repositório do GitHub, ex.: https://github.com/usuario/projeto",
    }),
})

type FormValues = z.infer<typeof schema>

export function SubmitSolutionDialog({ challenge, trigger }: { challenge: Challenge; trigger: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const { run, pending } = useAction()
  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { url: "" } })

  async function onSubmit(values: FormValues) {
    const reward = await run(() => challengeService.submitChallenge(challenge.id, values.url))
    if (reward) {
      setOpen(false)
      form.reset()
      celebrate(reward, { confetti: true })
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Enviar solução</DialogTitle>
          <DialogDescription>
            {challenge.title} · vale <strong className="text-lime">{challenge.xp} XP</strong>
          </DialogDescription>
        </DialogHeader>
        <form id="submit-solution" onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <Controller
            control={form.control}
            name="url"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="solution-url">Link do repositório no GitHub</FieldLabel>
                <InputGroup>
                  <InputGroupAddon>
                    <FolderGit2 />
                  </InputGroupAddon>
                  <InputGroupInput
                    id="solution-url"
                    placeholder="https://github.com/usuario/projeto"
                    autoComplete="url"
                    aria-invalid={fieldState.invalid}
                    {...field}
                  />
                </InputGroup>
                <FieldDescription>Inclua um README explicando como rodar o projeto.</FieldDescription>
                <FieldError errors={[fieldState.error]} />
              </Field>
            )}
          />
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          <Button type="submit" form="submit-solution" disabled={pending}>
            {pending ? <Spinner /> : <Send />} Enviar solução
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
