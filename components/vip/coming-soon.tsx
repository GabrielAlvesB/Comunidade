"use client"

import { Bell, BellRing, Rocket } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { CoverArt } from "@/components/shared/cover-art"
import { Button } from "@/components/ui/button"
import { useNow } from "@/hooks/use-now"
import { formatDate } from "@/lib/dates"
import { vipService } from "@/lib/services"
import type { HighlightView } from "@/lib/services/vip"
import { cn, formatNumber } from "@/lib/utils"
import { AudienceTag } from "./vip-shared"

const DAY = 86_400_000

/** "Em breve": upcoming launches with countdown and a "notify me" toggle. */
export function ComingSoon({ items }: { items: HighlightView[] }) {
  const now = useNow()
  const upcoming = items
    .filter((v) => v.highlight.kind === "em-breve" && v.highlight.date)
    .sort((a, b) => +new Date(a.highlight.date!) - +new Date(b.highlight.date!))
  if (upcoming.length === 0) return null

  return (
    <section aria-labelledby="soon-title" className="space-y-4">
      <div>
        <h2 id="soon-title" className="flex items-center gap-2 text-lg font-semibold">
          <Rocket className="size-5 text-primary" aria-hidden /> Em breve na Área VIP
        </h2>
        <p className="text-sm text-muted-foreground">O que a equipe está preparando. Ative o aviso e seja o primeiro a saber quando abrir.</p>
      </div>
      <ol className="relative space-y-3 before:absolute before:top-4 before:bottom-4 before:left-[1.4rem] before:w-px before:bg-border sm:before:left-[1.9rem]">
        {upcoming.map((view) => (
          <SoonItem key={view.highlight.id} view={view} now={now} />
        ))}
      </ol>
    </section>
  )
}

function SoonItem({ view, now }: { view: HighlightView; now: number }) {
  const { highlight } = view
  const [busy, setBusy] = useState(false)
  const date = new Date(highlight.date!)
  const days = Math.max(0, Math.ceil((date.getTime() - now) / DAY))
  // Progress since it was announced, so the bar fills as the launch approaches.
  const total = Math.max(DAY, date.getTime() - new Date(highlight.createdAt).getTime())
  const progress = Math.min(100, Math.max(4, ((now - new Date(highlight.createdAt).getTime()) / total) * 100))

  async function toggle() {
    setBusy(true)
    try {
      const on = await vipService.toggleInterest(highlight.id)
      toast.success(on ? "Combinado! Você será avisado no lançamento. 🔔" : "Aviso desativado.")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível atualizar.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <li className="relative flex gap-3 sm:gap-4">
      <div className="relative z-10 flex h-fit w-11 shrink-0 flex-col items-center self-start rounded-xl border bg-card py-1.5 text-center shadow-sm sm:w-15">
        <span className="text-[10px] font-medium text-muted-foreground uppercase">{formatDate(date, "MMM")}</span>
        <span className="text-lg leading-none font-semibold tabular-nums sm:text-xl">{formatDate(date, "dd")}</span>
      </div>
      <article className="group flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border bg-card transition-colors hover:border-primary/40 sm:flex-row">
        <CoverArt value={highlight.cover} className="h-20 shrink-0 sm:h-auto sm:w-36">
          <div className="absolute inset-0 grid place-items-center bg-black/30">
            <span className="text-center text-white">
              <span className="block text-2xl font-semibold tabular-nums">{days}</span>
              <span className="text-[11px] text-white/80">{days === 1 ? "dia" : "dias"}</span>
            </span>
          </div>
        </CoverArt>
        <div className="flex min-w-0 flex-1 flex-col gap-2 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold">{highlight.title}</h3>
            <AudienceTag audience={highlight.audience} />
          </div>
          <p className="text-sm text-muted-foreground">{highlight.description}</p>
          <div className="h-1 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label={`Preparação de ${highlight.title}`} aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full rounded-full bg-linear-to-r from-primary to-fuchsia-500" style={{ width: `${progress}%` }} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="text-xs text-muted-foreground">
              <span className="font-medium text-foreground tabular-nums">{formatNumber(view.interestCount)}</span> {view.interestCount === 1 ? "pessoa quer" : "pessoas querem"} ser avisadas
            </span>
            <Button
              size="sm"
              variant={view.interested ? "secondary" : "default"}
              disabled={busy}
              onClick={toggle}
              aria-pressed={view.interested}
              className={cn(view.interested && "text-primary")}
            >
              {view.interested ? <BellRing /> : <Bell />} {view.interested ? "Você será avisado" : "Me avise"}
            </Button>
          </div>
        </div>
      </article>
    </li>
  )
}
