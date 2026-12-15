"use client"

import { Award, Zap } from "lucide-react"
import { useState } from "react"

import { BadgeMedal } from "@/components/shared/badge-medal"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { useAction } from "@/hooks/use-action"
import { userService } from "@/lib/services"
import { useDb } from "@/lib/store/db-store"

interface DialogProps {
  userIds: string[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onDone?: () => void
}

const targetLabel = (count: number) => (count === 1 ? "1 usuário" : `${count} usuários`)

export function GrantXpDialog({ userIds, open, onOpenChange, onDone }: DialogProps) {
  const [amount, setAmount] = useState("100")
  const [reason, setReason] = useState("")
  const [error, setError] = useState<string | null>(null)
  const { run, pending } = useAction()

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    const value = Number(amount)
    if (!Number.isInteger(value) || value === 0 || Math.abs(value) > 10_000) {
      setError("Informe um número inteiro entre -10.000 e 10.000 (diferente de zero).")
      return
    }
    setError(null)
    const ok = await run(() => userService.grantXp(userIds, value, reason.trim()).then(() => true), {
      success: `${value > 0 ? "+" : ""}${value} XP para ${targetLabel(userIds.length)}`,
    })
    if (ok) {
      onOpenChange(false)
      setReason("")
      onDone?.()
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Zap className="size-4 text-lime" aria-hidden /> Conceder XP
          </DialogTitle>
          <DialogDescription>Para {targetLabel(userIds.length)}. Use valores negativos para remover XP.</DialogDescription>
        </DialogHeader>
        <form id="grant-xp" onSubmit={submit} noValidate>
          <FieldGroup>
            <Field data-invalid={Boolean(error)}>
              <FieldLabel htmlFor="xp-amount">Quantidade de XP</FieldLabel>
              <Input id="xp-amount" type="number" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} aria-invalid={Boolean(error)} />
              {error && <FieldError>{error}</FieldError>}
            </Field>
            <Field>
              <FieldLabel htmlFor="xp-reason">Motivo</FieldLabel>
              <Input id="xp-reason" placeholder="Ex.: Melhor projeto do mês" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={120} />
              <FieldDescription>O aluno recebe uma notificação com o motivo.</FieldDescription>
            </Field>
          </FieldGroup>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button type="submit" form="grant-xp" disabled={pending}>
            {pending ? <Spinner /> : <Zap />} Conceder
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function GrantBadgeDialog({ userIds, open, onOpenChange, onDone }: DialogProps) {
  const badges = useDb((s) => s.badges)
  const [badgeId, setBadgeId] = useState<string>("")
  const { run, pending } = useAction()
  const selected = badges.find((b) => b.id === badgeId)

  async function submit() {
    if (!badgeId) return
    const ok = await run(() => userService.grantBadge(userIds, badgeId).then(() => true), {
      success: `Conquista concedida a ${targetLabel(userIds.length)} 🏅`,
    })
    if (ok) {
      onOpenChange(false)
      setBadgeId("")
      onDone?.()
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Award className="size-4 text-amber-500" aria-hidden /> Conceder conquista
          </DialogTitle>
          <DialogDescription>Para {targetLabel(userIds.length)}. Quem já tem a conquista não é afetado.</DialogDescription>
        </DialogHeader>
        <Field>
          <FieldLabel htmlFor="badge-select">Conquista</FieldLabel>
          <Select value={badgeId} onValueChange={setBadgeId}>
            <SelectTrigger id="badge-select" className="w-full">
              <SelectValue placeholder="Selecione uma conquista" />
            </SelectTrigger>
            <SelectContent>
              {badges.map((badge) => (
                <SelectItem key={badge.id} value={badge.id}>
                  {badge.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        {selected && (
          <div className="flex items-center gap-3 rounded-xl border bg-muted/30 p-3">
            <BadgeMedal badge={selected} />
            <p className="text-sm text-muted-foreground">{selected.description}</p>
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={submit} disabled={!badgeId || pending}>
            {pending ? <Spinner /> : <Award />} Conceder
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
