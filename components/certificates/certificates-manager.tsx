"use client"

import { Award, CloudDownload, EyeOff, KeyRound, SearchCheck } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { EmptyState } from "@/components/shared/empty-state"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useRequiredUser } from "@/hooks/use-current-user"
import { useQuery } from "@/hooks/use-query"
import { fireConfetti } from "@/lib/celebrate"
import { formatDate } from "@/lib/dates"
import type { Certificate } from "@/lib/mock/types"
import { certificateService } from "@/lib/services"
import { CertificateCard } from "./certificate-card"

/** "Meu perfil": certificates shown publicly + import from the Hora de Codar school. */
export function CertificatesManager() {
  const user = useRequiredUser()
  const { data, isLoading } = useQuery(`certificates:${user.id}`, () => certificateService.listProfileCertificates(user.id))
  const [importOpen, setImportOpen] = useState(false)

  async function hide(certificate: Certificate) {
    try {
      await certificateService.removeFromProfile(certificate.id)
      toast.success("Certificado removido do perfil.", { description: "Você pode importá-lo de novo quando quiser." })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível remover.")
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Visíveis para qualquer pessoa que acessar seu perfil público.</p>
        <Button onClick={() => setImportOpen(true)}>
          <CloudDownload /> Importar do Hora de Codar
        </Button>
      </div>

      {isLoading || !data ? (
        <div className="grid gap-3 md:grid-cols-2">
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
        </div>
      ) : data.length === 0 ? (
        <EmptyState icon={Award} title="Nenhum certificado no perfil" description="Importe os certificados dos cursos que você concluiu no Hora de Codar." />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {data.map((certificate) => (
            <CertificateCard
              key={certificate.id}
              certificate={certificate}
              ownerName={user.name}
              actions={
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button size="icon-sm" variant="ghost" onClick={() => hide(certificate)} aria-label={`Remover ${certificate.course} do perfil`}>
                      <EyeOff />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Remover do perfil</TooltipContent>
                </Tooltip>
              }
            />
          ))}
        </div>
      )}

      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="max-h-[94svh] overflow-y-auto sm:max-w-lg">{importOpen && <ImportFlow onDone={() => setImportOpen(false)} />}</DialogContent>
      </Dialog>
    </div>
  )
}

function ImportFlow({ onDone }: { onDone: () => void }) {
  const [state, setState] = useState<{ status: "idle" | "loading" | "ready"; found: Certificate[] }>({ status: "idle", found: [] })
  const [selected, setSelected] = useState<string[]>([])
  const [importing, setImporting] = useState(false)
  const [code, setCode] = useState("")
  const [codeError, setCodeError] = useState<string | null>(null)
  const [checkingCode, setCheckingCode] = useState(false)

  async function search() {
    setState({ status: "loading", found: [] })
    try {
      const found = await certificateService.fetchFromSchool()
      setState({ status: "ready", found })
      setSelected(found.map((c) => c.id))
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível consultar a escola.")
      setState({ status: "idle", found: [] })
    }
  }

  async function importSelected() {
    setImporting(true)
    try {
      const count = await certificateService.importCertificates(selected)
      toast.success(`${count} certificado(s) adicionados ao seu perfil! 🎓`)
      void fireConfetti()
      onDone()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível importar.")
    } finally {
      setImporting(false)
    }
  }

  async function importCode(event: React.FormEvent) {
    event.preventDefault()
    setCheckingCode(true)
    setCodeError(null)
    try {
      const cert = await certificateService.importByCode(code)
      toast.success("Certificado adicionado ao perfil! 🎓", { description: cert.course })
      void fireConfetti()
      onDone()
    } catch (error) {
      setCodeError(error instanceof Error ? error.message : "Código inválido.")
    } finally {
      setCheckingCode(false)
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <CloudDownload className="size-4 text-primary" /> Importar certificados
        </DialogTitle>
        <DialogDescription>Buscamos na escola Hora de Codar os certificados emitidos para a sua conta. Você escolhe quais aparecem no perfil.</DialogDescription>
      </DialogHeader>

      {state.status === "idle" && (
        <Button onClick={search} className="w-full">
          <SearchCheck /> Buscar meus certificados
        </Button>
      )}
      {state.status === "loading" && (
        <div className="flex flex-col items-center gap-2 py-6 text-sm text-muted-foreground" role="status">
          <Spinner className="size-6" /> Consultando a escola Hora de Codar…
        </div>
      )}
      {state.status === "ready" &&
        (state.found.length === 0 ? (
          <p className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">Todos os seus certificados já estão no perfil. 🎉</p>
        ) : (
          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-medium">{state.found.length} certificado(s) encontrados</legend>
            {state.found.map((cert) => (
              <label key={cert.id} className="flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors has-data-[state=checked]:border-primary has-data-[state=checked]:bg-primary/5">
                <Checkbox
                  className="mt-0.5"
                  checked={selected.includes(cert.id)}
                  onCheckedChange={(on) => setSelected((current) => (on ? [...current, cert.id] : current.filter((id) => id !== cert.id)))}
                />
                <span className="min-w-0">
                  <span className="block text-sm font-medium">{cert.course}</span>
                  <span className="block text-xs text-muted-foreground">
                    {cert.workloadHours}h · emitido em {formatDate(cert.issuedAt, "dd/MM/yyyy")} · <span className="font-mono">{cert.code}</span>
                  </span>
                </span>
              </label>
            ))}
          </fieldset>
        ))}

      <Separator />

      <form onSubmit={importCode} className="space-y-1.5">
        <label htmlFor="certificate-code" className="flex items-center gap-1.5 text-sm font-medium">
          <KeyRound className="size-4 text-muted-foreground" aria-hidden /> Tem o código de validação?
        </label>
        <div className="flex gap-2">
          <Input
            id="certificate-code"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="HDC-2026-XXXX-XXXX"
            className="font-mono uppercase"
            autoComplete="off"
            aria-invalid={Boolean(codeError)}
            aria-describedby={codeError ? "certificate-code-error" : undefined}
          />
          <Button type="submit" variant="outline" disabled={checkingCode || !code.trim()}>
            {checkingCode ? <Spinner /> : "Validar"}
          </Button>
        </div>
        {codeError && (
          <p id="certificate-code-error" role="alert" className="text-sm text-destructive">
            {codeError}
          </p>
        )}
        <p className="text-xs text-muted-foreground">O código fica no rodapé do certificado em PDF.</p>
      </form>

      {state.status === "ready" && state.found.length > 0 && (
        <DialogFooter>
          <Button variant="outline" onClick={onDone}>
            Cancelar
          </Button>
          <Button onClick={importSelected} disabled={importing || selected.length === 0}>
            {importing ? <Spinner /> : <CloudDownload />} Importar {selected.length || ""}
          </Button>
        </DialogFooter>
      )}
    </>
  )
}

/** Public profile section (read-only). */
export function PublicCertificates({ userId, ownerName }: { userId: string; ownerName: string }) {
  const { data, isLoading } = useQuery(`certificates:${userId}`, () => certificateService.listProfileCertificates(userId))
  if (isLoading) return <Skeleton className="h-28 rounded-xl" />
  if (!data?.length) return null
  return (
    <section aria-labelledby="certificates-title" className="space-y-3">
      <h2 id="certificates-title" className="flex items-center gap-2 text-sm font-semibold">
        <Award className="size-4 text-primary" aria-hidden /> Certificados Hora de Codar
        <span className="font-mono text-xs text-muted-foreground">{data.length}</span>
      </h2>
      <div className="grid gap-3 md:grid-cols-2">
        {data.map((certificate) => (
          <CertificateCard key={certificate.id} certificate={certificate} ownerName={ownerName} />
        ))}
      </div>
    </section>
  )
}
