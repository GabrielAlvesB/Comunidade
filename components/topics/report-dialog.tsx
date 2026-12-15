"use client"

import { Flag } from "lucide-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { useAction } from "@/hooks/use-action"
import { postService } from "@/lib/services"

const REASONS = ["Spam ou autopromoção", "Linguagem ofensiva", "Conteúdo fora do tema", "Informação incorreta", "Outro motivo"]

export function ReportDialog({
  postId,
  replyId = null,
  open,
  onOpenChange,
}: {
  postId: string
  replyId?: string | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [reason, setReason] = useState(REASONS[0])
  const [details, setDetails] = useState("")
  const { run, pending } = useAction()

  async function submit() {
    const ok = await run(() => postService.reportContent(postId, replyId, reason, details.trim()).then(() => true), {
      success: "Denúncia enviada. Obrigado por ajudar a manter a comunidade saudável 💜",
    })
    if (ok) {
      onOpenChange(false)
      setDetails("")
      setReason(REASONS[0])
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Flag className="size-4 text-destructive" aria-hidden /> Denunciar {replyId ? "resposta" : "post"}
          </DialogTitle>
          <DialogDescription>A equipe de moderação vai analisar. Sua identidade não será revelada ao autor.</DialogDescription>
        </DialogHeader>
        <FieldSet>
          <FieldLegend variant="label">Motivo</FieldLegend>
          <RadioGroup value={reason} onValueChange={setReason}>
            {REASONS.map((item) => (
              <Field key={item} orientation="horizontal">
                <RadioGroupItem value={item} id={`reason-${item}`} />
                <FieldLabel htmlFor={`reason-${item}`} className="font-normal">
                  {item}
                </FieldLabel>
              </Field>
            ))}
          </RadioGroup>
        </FieldSet>
        <Field>
          <FieldLabel htmlFor="report-details">Detalhes (opcional)</FieldLabel>
          <Textarea id="report-details" rows={3} value={details} onChange={(e) => setDetails(e.target.value)} maxLength={500} />
        </Field>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button variant="destructive" onClick={submit} disabled={pending}>
            {pending ? <Spinner /> : <Flag />} Enviar denúncia
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
