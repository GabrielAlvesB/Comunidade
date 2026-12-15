"use client"

import { KeyRound } from "lucide-react"
import { z } from "zod"

import { Field, FieldContent, FieldDescription, FieldError, FieldLabel, FieldTitle } from "@/components/ui/field"
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import type { ContentAccess, PlanTier } from "@/lib/mock/types"

/** zod schema for the access block of admin forms. */
export const accessSchema = z
  .object({
    minPlan: z.enum(["free", "pro", "vip", "elite"]),
    price: z.number().nullable(),
    purchaseOnly: z.boolean().optional(),
  })
  .refine((a) => a.price == null || (Number.isFinite(a.price) && a.price >= 1), { path: ["price"], error: "Informe um preço de pelo menos R$ 1,00." })
  .refine((a) => !a.purchaseOnly || a.price != null, { path: ["price"], error: "Conteúdo pago precisa de um preço." })
  .refine((a) => a.price == null || a.minPlan !== "free" || a.purchaseOnly, { path: ["price"], error: "Conteúdo gratuito não pode ser vendido avulso." })

const PLAN_OPTIONS: Array<{ value: PlanTier; label: string }> = [
  { value: "pro", label: "Assinantes Pro, VIP e Elite" },
  { value: "vip", label: "Assinantes VIP e Elite" },
  { value: "elite", label: "Somente assinantes Elite" },
]

interface AccessFieldsProps {
  id: string
  value: ContentAccess
  onChange: (value: ContentAccess) => void
  error?: { price?: { message?: string } }
  /**
   * - topic: free or paid (paid = one-off price for early access + access codes, optionally also included in a plan)
   * - event: plan required + optional one-off price
   * - challenge: always for subscribers (Pro or higher), never sold separately
   */
  variant: "topic" | "event" | "challenge"
}

export function AccessFields({ id, value, onChange, error, variant }: AccessFieldsProps) {
  if (variant === "topic") return <TopicAccessFields id={id} value={value} onChange={onChange} error={error} />

  if (variant === "challenge") {
    return (
      <Field className="rounded-xl border p-4">
        <FieldLabel htmlFor={`${id}-plan`}>Quem pode participar</FieldLabel>
        <Select value={value.minPlan === "free" ? "pro" : value.minPlan} onValueChange={(v) => onChange({ minPlan: v as PlanTier, price: null })}>
          <SelectTrigger id={`${id}-plan`} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PLAN_OPTIONS.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FieldDescription className="text-xs">Desafios são benefício de assinatura: no mínimo Pro e sem venda avulsa.</FieldDescription>
      </Field>
    )
  }

  const selling = value.price != null
  return (
    <div className="space-y-4 rounded-xl border p-4">
      <Field>
        <FieldLabel htmlFor={`${id}-plan`}>Quem pode acessar</FieldLabel>
        <Select value={value.minPlan} onValueChange={(v) => onChange({ minPlan: v as PlanTier, price: v === "free" ? null : value.price })}>
          <SelectTrigger id={`${id}-plan`} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="free">Todos (gratuito)</SelectItem>
            {PLAN_OPTIONS.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      {value.minPlan !== "free" && (
        <>
          <Field orientation="horizontal">
            <FieldContent>
              <FieldTitle>
                <label htmlFor={`${id}-sell`}>Vender avulso</label>
              </FieldTitle>
              <FieldDescription className="text-xs">Quem não tem o plano pode comprar só o evento. Assinantes de planos menores ganham desconto.</FieldDescription>
            </FieldContent>
            <Switch id={`${id}-sell`} checked={selling} onCheckedChange={(on) => onChange({ ...value, price: on ? 39 : null })} />
          </Field>
          {selling && <PriceField id={id} value={value} onChange={onChange} error={error} label="Preço avulso" />}
        </>
      )}
    </div>
  )
}

/** Topics: "Gratuito" or "Pago". Paid topics are sold individually (ex.: early access to a course launch) and can also be unlocked by access codes. */
function TopicAccessFields({ id, value, onChange, error }: Omit<AccessFieldsProps, "variant">) {
  const mode = value.purchaseOnly ? "paid" : value.minPlan === "free" ? "free" : "plan"
  return (
    <div className="space-y-4 rounded-xl border p-4">
      <Field>
        <FieldLabel id={`${id}-mode-label`}>Tipo de assunto</FieldLabel>
        <ToggleGroup
          type="single"
          variant="outline"
          value={mode}
          aria-labelledby={`${id}-mode-label`}
          onValueChange={(v) => {
            if (v === "free") onChange({ minPlan: "free", price: null })
            if (v === "paid") onChange({ minPlan: "free", price: value.price ?? 19.9, purchaseOnly: true })
            if (v === "plan") onChange({ minPlan: "pro", price: null })
          }}
          className="w-full"
        >
          <ToggleGroupItem value="free" className="flex-1">
            Gratuito
          </ToggleGroupItem>
          <ToggleGroupItem value="paid" className="flex-1">
            Pago
          </ToggleGroupItem>
          <ToggleGroupItem value="plan" className="flex-1">
            Incluído em plano
          </ToggleGroupItem>
        </ToggleGroup>
        <FieldDescription className="text-xs">
          {mode === "free" && "Qualquer membro da comunidade pode entrar."}
          {mode === "paid" && "Ideal para lançamento de formação: o aluno paga um valor simbólico para ter acesso antecipado. Nenhum plano libera, só compra ou código."}
          {mode === "plan" && "Assinantes do plano escolhido entram direto. Você pode vender avulso para os demais."}
        </FieldDescription>
      </Field>

      {mode === "paid" && (
        <>
          <PriceField id={id} value={value} onChange={onChange} error={error} label="Valor do acesso antecipado" />
          <p className="flex items-start gap-2 rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
            <KeyRound className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            Depois de salvar, gere códigos de acesso em Ações › Códigos de acesso para liberar sem pagamento (turma beta, sorteios, parceiros).
          </p>
        </>
      )}

      {mode === "plan" && (
        <>
          <Field>
            <FieldLabel htmlFor={`${id}-plan`}>Plano mínimo</FieldLabel>
            <Select value={value.minPlan} onValueChange={(v) => onChange({ ...value, minPlan: v as PlanTier })}>
              <SelectTrigger id={`${id}-plan`} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PLAN_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field orientation="horizontal">
            <FieldContent>
              <FieldTitle>
                <label htmlFor={`${id}-sell`}>Vender avulso</label>
              </FieldTitle>
              <FieldDescription className="text-xs">Quem não tem o plano pode comprar só este assunto.</FieldDescription>
            </FieldContent>
            <Switch id={`${id}-sell`} checked={value.price != null} onCheckedChange={(on) => onChange({ ...value, price: on ? 97 : null })} />
          </Field>
          {value.price != null && <PriceField id={id} value={value} onChange={onChange} error={error} label="Preço avulso" />}
        </>
      )}
    </div>
  )
}

function PriceField({ id, value, onChange, error, label }: Omit<AccessFieldsProps, "variant"> & { label: string }) {
  return (
    <Field data-invalid={Boolean(error?.price)}>
      <FieldLabel htmlFor={`${id}-price`}>{label}</FieldLabel>
      <InputGroup className="max-w-48">
        <InputGroupAddon>
          <InputGroupText>R$</InputGroupText>
        </InputGroupAddon>
        <InputGroupInput
          id={`${id}-price`}
          type="number"
          min={1}
          step="0.01"
          inputMode="decimal"
          aria-invalid={Boolean(error?.price)}
          value={value.price == null || Number.isNaN(value.price) ? "" : value.price}
          onChange={(e) => onChange({ ...value, price: e.target.value === "" ? Number.NaN : Number(e.target.value) })}
        />
      </InputGroup>
      <FieldError errors={[error?.price]} />
    </Field>
  )
}
