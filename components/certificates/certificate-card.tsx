"use client"

import { Award, BadgeCheck, Copy } from "lucide-react"
import { toast } from "sonner"

import { LogoMark } from "@/components/brand/logo"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { formatDate } from "@/lib/dates"
import type { Certificate } from "@/lib/mock/types"
import { cn, hashToHue } from "@/lib/utils"

/** Compact certificate tile; opens the full certificate. */
export function CertificateCard({ certificate, ownerName, actions, className }: { certificate: Certificate; ownerName: string; actions?: React.ReactNode; className?: string }) {
  const hue = hashToHue(certificate.course)
  return (
    <div className={cn("group relative flex gap-3 rounded-xl border bg-card p-4 transition-colors hover:border-primary/40", className)}>
      <span
        className="flex size-11 shrink-0 items-center justify-center rounded-xl text-white shadow"
        style={{ background: `linear-gradient(135deg, oklch(0.62 0.17 ${hue}), oklch(0.45 0.15 ${(hue + 50) % 360}))` }}
      >
        <Award className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1 space-y-1">
        <p className="text-sm leading-snug font-semibold">{certificate.course}</p>
        <p className="text-xs text-muted-foreground">
          Hora de Codar · {certificate.workloadHours}h · {formatDate(certificate.issuedAt, "MMM 'de' yyyy")}
        </p>
        <div className="flex flex-wrap gap-1 pt-0.5">
          {certificate.skills.slice(0, 3).map((skill) => (
            <Badge key={skill} variant="secondary" className="font-mono text-[10px]">
              {skill}
            </Badge>
          ))}
        </div>
        <CertificatePreview
          certificate={certificate}
          ownerName={ownerName}
          trigger={
            <button type="button" className="text-xs font-medium text-primary underline-offset-4 after:absolute after:inset-0 hover:underline focus-visible:underline focus-visible:outline-none">
              Ver certificado
            </button>
          }
        />
      </div>
      {actions && <div className="relative z-10 shrink-0">{actions}</div>}
    </div>
  )
}

/** Full certificate (diploma style) with the validation code. */
export function CertificatePreview({ certificate, ownerName, trigger }: { certificate: Certificate; ownerName: string; trigger: React.ReactNode }) {
  async function copyCode() {
    try {
      await navigator.clipboard.writeText(certificate.code)
      toast.success("Código copiado!")
    } catch {
      toast.error("Não foi possível copiar.")
    }
  }

  return (
    <Dialog>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogTitle className="sr-only">Certificado: {certificate.course}</DialogTitle>
        <DialogDescription className="sr-only">Certificado emitido pela escola Hora de Codar para {ownerName}.</DialogDescription>
        <div className="relative overflow-hidden rounded-xl border-2 border-primary/30 bg-linear-to-br from-primary/10 via-card to-lime/10 p-6 text-center sm:p-10">
          <div className="absolute inset-3 rounded-lg border border-dashed border-primary/20" aria-hidden />
          <div className="relative space-y-4">
            <div className="flex items-center justify-center gap-2">
              <LogoMark />
              <span className="font-mono text-sm font-semibold">&lt;HoraDeCodar /&gt;</span>
            </div>
            <p className="font-mono text-xs tracking-[0.3em] text-muted-foreground uppercase">Certificado de conclusão</p>
            <p className="text-sm text-muted-foreground">Certificamos que</p>
            <p className="text-2xl font-semibold text-balance sm:text-3xl">{ownerName}</p>
            <p className="text-sm text-balance text-muted-foreground">
              concluiu o curso <span className="font-semibold text-foreground">{certificate.course}</span>, com carga horária de {certificate.workloadHours} horas, em{" "}
              {formatDate(certificate.issuedAt, "dd 'de' MMMM 'de' yyyy")}.
            </p>
            <div className="flex flex-wrap justify-center gap-1.5">
              {certificate.skills.map((skill) => (
                <Badge key={skill} variant="outline" className="font-mono text-[11px]">
                  {skill}
                </Badge>
              ))}
            </div>
            <div className="flex flex-col items-center gap-2 pt-2">
              <span className="inline-flex items-center gap-1.5 text-xs text-success">
                <BadgeCheck className="size-4" aria-hidden /> Emitido e verificado pela escola Hora de Codar
              </span>
              <Button size="sm" variant="outline" onClick={copyCode} className="font-mono text-xs">
                <Copy /> {certificate.code}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
