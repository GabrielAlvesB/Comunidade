"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Save } from "lucide-react"
import { Controller, useForm } from "react-hook-form"
import { z } from "zod"

import { PlanBadge } from "@/components/billing/plan-badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldContent, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldTitle } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { useAction } from "@/hooks/use-action"
import { useQuery } from "@/hooks/use-query"
import { yearlySavingPercent } from "@/lib/access"
import type { Plan } from "@/lib/mock/types"
import { billingService } from "@/lib/services"
import { formatCurrency } from "@/lib/utils"

const money = z.number({ error: "Informe um valor." }).min(1, { error: "Mínimo de R$ 1,00." })
const schema = z
  .object({
    tagline: z.string().trim().min(5, { error: "Mínimo de 5 caracteres." }).max(80, { error: "Máximo de 80 caracteres." }),
    monthlyPrice: money,
    yearlyPrice: money,
    purchaseDiscount: z.number({ error: "Informe o desconto." }).int({ error: "Use um número inteiro." }).min(0).max(90, { error: "Máximo de 90%." }),
    features: z.string().refine((v) => v.split("\n").filter((l) => l.trim()).length >= 2, { error: "Liste pelo menos 2 benefícios." }),
    highlighted: z.boolean(),
  })
  .refine((v) => v.yearlyPrice < v.monthlyPrice * 12, { path: ["yearlyPrice"], error: "O anual deve sair mais barato que 12 mensalidades." })

type FormValues = z.infer<typeof schema>

export function PlansEditor() {
  const { data: plans, isLoading } = useQuery("billing:plans", billingService.listPlans)
  if (isLoading || !plans) {
    return (
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-[34rem] rounded-xl" />
        <Skeleton className="h-[34rem] rounded-xl" />
      </div>
    )
  }
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Alterações valem na hora para novas assinaturas e para a página de planos. Quem já assina mantém o preço até a próxima renovação (em produção, isso seria uma nova versão
        do preço no provedor de pagamento).
      </p>
      <div className="grid gap-4 lg:grid-cols-2">
        {plans
          .filter((p) => p.id !== "free")
          .map((plan) => (
            <PlanForm key={plan.id} plan={plan} />
          ))}
      </div>
    </div>
  )
}

function numberInputProps(field: { value: number; onChange: (v: number) => void; onBlur: () => void }) {
  return {
    value: Number.isNaN(field.value) ? "" : field.value,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => field.onChange(e.target.value === "" ? Number.NaN : Number(e.target.value)),
    onBlur: field.onBlur,
  }
}

function PlanForm({ plan }: { plan: Plan }) {
  const { run, pending } = useAction()
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    values: { ...plan, features: plan.features.join("\n") },
  })
  const id = `plan-${plan.id}`

  async function onSubmit(values: FormValues) {
    await run(
      () =>
        billingService.updatePlan(plan.id, {
          ...values,
          features: values.features
            .split("\n")
            .map((f) => f.trim())
            .filter(Boolean),
        }),
      { success: `Plano ${plan.name} atualizado.` },
    )
  }

  return (
    <Card className="gap-4 px-5">
      <CardHeader className="px-0">
        <CardTitle className="flex items-center gap-2">
          Plano {plan.name} <PlanBadge tier={plan.id} />
        </CardTitle>
        <CardDescription>
          {formatCurrency(plan.monthlyPrice)}/mês · {formatCurrency(plan.yearlyPrice)}/ano ({yearlySavingPercent(plan)}% de economia)
        </CardDescription>
      </CardHeader>
      <CardContent className="px-0">
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            <Controller
              control={form.control}
              name="tagline"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={`${id}-tagline`}>Frase de apoio</FieldLabel>
                  <Input id={`${id}-tagline`} aria-invalid={fieldState.invalid} {...field} />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <div className="grid gap-4 sm:grid-cols-3">
              {(
                [
                  ["monthlyPrice", "Mensal"],
                  ["yearlyPrice", "Anual"],
                ] as const
              ).map(([name, label]) => (
                <Controller
                  key={name}
                  control={form.control}
                  name={name}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor={`${id}-${name}`}>{label}</FieldLabel>
                      <InputGroup>
                        <InputGroupAddon>
                          <InputGroupText>R$</InputGroupText>
                        </InputGroupAddon>
                        <InputGroupInput id={`${id}-${name}`} type="number" step="0.01" inputMode="decimal" aria-invalid={fieldState.invalid} {...numberInputProps(field)} />
                      </InputGroup>
                      <FieldError errors={[fieldState.error]} />
                    </Field>
                  )}
                />
              ))}
              <Controller
                control={form.control}
                name="purchaseDiscount"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={`${id}-discount`}>Desc. avulsos</FieldLabel>
                    <InputGroup>
                      <InputGroupInput id={`${id}-discount`} type="number" inputMode="numeric" aria-invalid={fieldState.invalid} {...numberInputProps(field)} />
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
              name="features"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={`${id}-features`}>Benefícios</FieldLabel>
                  <Textarea id={`${id}-features`} rows={6} aria-invalid={fieldState.invalid} {...field} />
                  <FieldDescription>Um por linha, na ordem em que aparecem na página de planos.</FieldDescription>
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name="highlighted"
              render={({ field }) => (
                <Field orientation="horizontal" className="rounded-xl border p-3">
                  <FieldContent>
                    <FieldTitle>
                      <label htmlFor={`${id}-highlighted`}>Destacar como “Mais escolhido”</label>
                    </FieldTitle>
                  </FieldContent>
                  <Switch id={`${id}-highlighted`} checked={field.value} onCheckedChange={field.onChange} />
                </Field>
              )}
            />
            <div className="flex justify-end">
              <Button type="submit" disabled={pending || !form.formState.isDirty}>
                {pending ? <Spinner /> : <Save />} Salvar plano
              </Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
