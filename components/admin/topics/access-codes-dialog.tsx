"use client"

import { Ban, Copy, KeyRound, Sparkles, X } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { EmptyState } from "@/components/shared/empty-state"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useAction } from "@/hooks/use-action"
import { useQuery } from "@/hooks/use-query"
import { formatDate } from "@/lib/dates"
import type { Topic } from "@/lib/mock/types"
import { topicService } from "@/lib/services"
import type { AccessCodeRow } from "@/lib/services/topics"
import { cn } from "@/lib/utils"
import { DatePicker } from "../date-picker"

const STATUS_STYLE: Record<AccessCodeRow["status"], string> = {
  ativo: "border-success/40 text-success",
  esgotado: "border-amber-500/40 text-amber-500",
  expirado: "text-muted-foreground",
  revogado: "border-destructive/40 text-destructive",
}

async function copy(text: string, label = "Copiado!") {
  try {
    await navigator.clipboard.writeText(text)
    toast.success(label)
  } catch {
    toast.error("Não foi possível copiar. Selecione e copie manualmente.")
  }
}

/** ADM: generate, list and revoke access codes of a paid topic. */
export function AccessCodesDialog({ topic, onOpenChange }: { topic: Topic | null; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={topic !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[94svh] overflow-y-auto sm:max-w-3xl">{topic && <AccessCodesManager key={topic.id} topic={topic} />}</DialogContent>
    </Dialog>
  )
}

function AccessCodesManager({ topic }: { topic: Topic }) {
  const { data, isLoading } = useQuery(`access-codes:${topic.id}`, () => topicService.listAccessCodes(topic.id))
  const { run, pending } = useAction()
  const [quantity, setQuantity] = useState(1)
  const [maxUses, setMaxUses] = useState(1)
  const [withExpiry, setWithExpiry] = useState(false)
  const [expiresAt, setExpiresAt] = useState("")
  const [customCode, setCustomCode] = useState("")
  const [note, setNote] = useState("")
  const [generated, setGenerated] = useState<string[]>([])

  async function generate(event: React.FormEvent) {
    event.preventDefault()
    const codes = await run(
      () =>
        topicService.generateAccessCodes(topic.id, {
          quantity,
          maxUses,
          expiresAt: withExpiry && expiresAt ? expiresAt : null,
          note,
          customCode: quantity === 1 && customCode.trim() ? customCode : undefined,
        }),
      { success: (c) => `${c.length} código(s) gerado(s).` },
    )
    if (codes) {
      setGenerated(codes)
      setCustomCode("")
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <KeyRound className="size-4 text-primary" /> Códigos de acesso
        </DialogTitle>
        <DialogDescription>
          Libere <span className="font-medium text-foreground">{topic.name}</span> sem pagamento: turma beta, sorteios, parceiros. O aluno digita o código no paywall do assunto.
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={generate} className="space-y-4 rounded-xl border p-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field>
            <FieldLabel htmlFor="codes-quantity">Quantidade</FieldLabel>
            <Input id="codes-quantity" type="number" min={1} max={100} value={quantity} onChange={(e) => setQuantity(Math.max(1, Math.min(100, Number(e.target.value) || 1)))} />
          </Field>
          <Field>
            <FieldLabel htmlFor="codes-uses">Usos por código</FieldLabel>
            <Input id="codes-uses" type="number" min={1} max={10000} value={maxUses} onChange={(e) => setMaxUses(Math.max(1, Number(e.target.value) || 1))} />
          </Field>
          <Field>
            <FieldLabel htmlFor="codes-custom">Código personalizado</FieldLabel>
            <Input
              id="codes-custom"
              value={customCode}
              onChange={(e) => setCustomCode(e.target.value.toUpperCase())}
              placeholder={quantity === 1 ? "Ex.: LANCAMENTO2027" : "Só com quantidade 1"}
              disabled={quantity !== 1}
              className="font-mono uppercase"
            />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="codes-note">Observação</FieldLabel>
            <Input id="codes-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ex.: Sorteio da live de sexta" maxLength={60} />
          </Field>
          <Field>
            <div className="flex items-center justify-between gap-2">
              <FieldLabel htmlFor="codes-expiry">Validade</FieldLabel>
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                <Switch checked={withExpiry} onCheckedChange={setWithExpiry} aria-label="Definir validade" /> Expira
              </label>
            </div>
            {withExpiry ? <DatePicker id="codes-expiry" value={expiresAt} onChange={setExpiresAt} withTime={false} /> : <FieldDescription>Sem data de expiração.</FieldDescription>}
          </Field>
        </div>
        <div className="flex justify-end">
          <Button type="submit" disabled={pending || (withExpiry && !expiresAt)}>
            {pending ? <Spinner /> : <Sparkles />} Gerar {quantity > 1 ? `${quantity} códigos` : "código"}
          </Button>
        </div>
      </form>

      {generated.length > 0 && (
        <div className="space-y-2 rounded-xl border border-success/40 bg-success/5 p-4" role="status">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium">Novos códigos</p>
            <div className="flex gap-1">
              <Button size="sm" variant="outline" onClick={() => copy(generated.join("\n"), "Códigos copiados!")}>
                <Copy /> Copiar {generated.length > 1 ? "todos" : ""}
              </Button>
              <Button size="icon-sm" variant="ghost" onClick={() => setGenerated([])} aria-label="Fechar lista de novos códigos">
                <X />
              </Button>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {generated.map((code) => (
              <code key={code} className="rounded bg-background px-2 py-1 font-mono text-sm">
                {code}
              </code>
            ))}
          </div>
        </div>
      )}

      {isLoading || !data ? (
        <Skeleton className="h-40 rounded-xl" />
      ) : data.length === 0 ? (
        <EmptyState icon={KeyRound} title="Nenhum código ainda" description="Gere o primeiro código acima." className="p-6" />
      ) : (
        <div className="overflow-x-auto rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Código</TableHead>
                <TableHead>Usos</TableHead>
                <TableHead className="hidden sm:table-cell">Validade</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-20 text-right">
                  <span className="sr-only">Ações</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map(({ code, uses, status }) => (
                <TableRow key={code.id}>
                  <TableCell>
                    <code className="font-mono text-sm">{code.code}</code>
                    {code.note && <p className="text-xs text-muted-foreground">{code.note}</p>}
                  </TableCell>
                  <TableCell className="font-mono text-sm">
                    {uses}/{code.maxUses}
                  </TableCell>
                  <TableCell className="hidden text-sm text-muted-foreground sm:table-cell">{code.expiresAt ? formatDate(code.expiresAt, "dd/MM/yyyy") : "Sem validade"}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={cn("capitalize", STATUS_STYLE[status])}>
                      {status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button size="icon-sm" variant="ghost" onClick={() => copy(code.code)} aria-label={`Copiar ${code.code}`}>
                      <Copy />
                    </Button>
                    {status !== "revogado" && (
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        className="text-destructive hover:text-destructive"
                        onClick={() => run(() => topicService.revokeAccessCode(code.id), { success: "Código revogado." })}
                        aria-label={`Revogar ${code.code}`}
                      >
                        <Ban />
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  )
}
