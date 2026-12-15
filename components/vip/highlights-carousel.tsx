"use client"

import { ArrowRight, CalendarDays, ChevronLeft, ChevronRight, Pause, Pin, Play } from "lucide-react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { useEffect, useState } from "react"

import { CoverArt } from "@/components/shared/cover-art"
import { Button } from "@/components/ui/button"
import { formatDate, timeUntil } from "@/lib/dates"
import type { VipHighlightKind } from "@/lib/mock/types"
import type { HighlightView } from "@/lib/services/vip"
import { cn } from "@/lib/utils"
import { AudienceBadge, KIND_META } from "./vip-shared"

const FILTERS: Array<{ value: "all" | Exclude<VipHighlightKind, "em-breve">; label: string }> = [
  { value: "all", label: "Tudo" },
  { value: "novidade", label: "Novidades" },
  { value: "conteudo", label: "Conteúdos" },
  { value: "evento", label: "Eventos" },
]

const AUTOPLAY_MS = 7000

/** Exclusive banners of the member's plan: featured slide + thumbnails. */
export function HighlightsCarousel({ items, onCta }: { items: HighlightView[]; onCta: (href: string) => void }) {
  const reduceMotion = useReducedMotion()
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["value"]>("all")
  const [index, setIndex] = useState(0)
  const [direction, setDirection] = useState(1)
  const [hovering, setHovering] = useState(false)
  const [paused, setPaused] = useState(false)

  const slides = items.filter((v) => v.highlight.kind !== "em-breve" && (filter === "all" || v.highlight.kind === filter))
  const current = slides[Math.min(index, slides.length - 1)]
  const autoplay = !paused && !hovering && !reduceMotion && slides.length > 1

  useEffect(() => {
    if (!autoplay) return
    const id = window.setInterval(() => {
      setDirection(1)
      setIndex((i) => (i + 1) % slides.length)
    }, AUTOPLAY_MS)
    return () => window.clearInterval(id)
  }, [autoplay, slides.length])

  function go(next: number) {
    if (!slides.length) return
    setDirection(next > index ? 1 : -1)
    setIndex((next + slides.length) % slides.length)
  }

  const counts = (kind: (typeof FILTERS)[number]["value"]) => items.filter((v) => v.highlight.kind !== "em-breve" && (kind === "all" || v.highlight.kind === kind)).length

  return (
    <section aria-labelledby="highlights-title" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="highlights-title" className="text-lg font-semibold">
            Exclusivo para você
          </h2>
          <p className="text-sm text-muted-foreground">Novidades, conteúdos e eventos liberados só para o seu plano.</p>
        </div>
        <div role="tablist" aria-label="Filtrar destaques" className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => {
            const count = counts(f.value)
            return (
              <button
                key={f.value}
                type="button"
                role="tab"
                aria-selected={filter === f.value}
                disabled={count === 0}
                onClick={() => {
                  setFilter(f.value)
                  setIndex(0)
                }}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40",
                  filter === f.value ? "border-foreground bg-foreground text-background" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {f.label} <span className="font-mono opacity-70">{count}</span>
              </button>
            )
          })}
        </div>
      </div>

      {!current ? (
        <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">Nada por aqui ainda. A equipe publica novidades exclusivas com frequência.</p>
      ) : (
        <div
          className="space-y-3"
          onPointerEnter={() => setHovering(true)}
          onPointerLeave={() => setHovering(false)}
          onFocusCapture={() => setHovering(true)}
          onBlurCapture={() => setHovering(false)}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") go(index + 1)
            if (e.key === "ArrowLeft") go(index - 1)
          }}
        >
          <div className="relative h-[23rem] overflow-hidden rounded-3xl border bg-zinc-950 shadow-xl sm:h-80" aria-roledescription="carrossel" aria-label="Destaques exclusivos">
            <AnimatePresence initial={false} custom={direction} mode="popLayout">
              <motion.div
                key={current.highlight.id}
                custom={direction}
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0, x: direction * 60 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: direction * -60 }}
                transition={{ duration: 0.35, ease: "easeOut" }}
                className="absolute inset-0"
                role="group"
                aria-roledescription="slide"
                aria-label={`${index + 1} de ${slides.length}: ${current.highlight.title}`}
              >
                <Slide view={current} onCta={onCta} />
              </motion.div>
            </AnimatePresence>

            {slides.length > 1 && (
              <div className="absolute right-4 bottom-4 z-10 flex items-center gap-1.5">
                <Button size="icon-sm" variant="secondary" className="bg-white/15 text-white backdrop-blur hover:bg-white/25" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Retomar troca automática" : "Pausar troca automática"}>
                  {paused ? <Play /> : <Pause />}
                </Button>
                <Button size="icon-sm" variant="secondary" className="bg-white/15 text-white backdrop-blur hover:bg-white/25" onClick={() => go(index - 1)} aria-label="Destaque anterior">
                  <ChevronLeft />
                </Button>
                <Button size="icon-sm" variant="secondary" className="bg-white/15 text-white backdrop-blur hover:bg-white/25" onClick={() => go(index + 1)} aria-label="Próximo destaque">
                  <ChevronRight />
                </Button>
              </div>
            )}
            {autoplay && (
              <motion.div
                key={`${current.highlight.id}-progress`}
                aria-hidden
                className="absolute bottom-0 left-0 z-10 h-0.5 bg-white/70"
                initial={{ width: "0%" }}
                animate={{ width: "100%" }}
                transition={{ duration: AUTOPLAY_MS / 1000, ease: "linear" }}
              />
            )}
          </div>

          {slides.length > 1 && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5" role="tablist" aria-label="Escolher destaque">
              {slides.map((view, i) => {
                const Meta = KIND_META[view.highlight.kind]
                const active = view.highlight.id === current.highlight.id
                return (
                  <button
                    key={view.highlight.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => go(i)}
                    className={cn(
                      "group relative overflow-hidden rounded-xl border text-left transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      active ? "border-primary ring-1 ring-primary" : "opacity-70 hover:opacity-100",
                    )}
                  >
                    <CoverArt value={view.highlight.cover} className="h-14" pattern={false}>
                      <div className="absolute inset-0 bg-black/35" />
                      <Meta.icon className="absolute top-2 left-2 size-4 text-white" aria-hidden />
                    </CoverArt>
                    <p className="truncate px-2 py-1.5 text-xs font-medium" title={view.highlight.title}>{view.highlight.title}</p>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      )}
    </section>
  )
}

function Slide({ view, onCta }: { view: HighlightView; onCta: (href: string) => void }) {
  const { highlight } = view
  const Meta = KIND_META[highlight.kind]
  return (
    <CoverArt value={highlight.cover} className="size-full">
      <div aria-hidden className="absolute inset-0 bg-linear-to-r from-black/85 via-black/55 to-black/10" />
      <div className="relative flex h-full max-w-2xl flex-col justify-end gap-3 p-6 pb-16 text-white sm:justify-center sm:p-10 sm:pb-10">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-zinc-900 uppercase">
            <Meta.icon className="size-3" aria-hidden /> {Meta.label}
          </span>
          <AudienceBadge audience={highlight.audience} />
          {highlight.pinned && (
            <span className="inline-flex items-center gap-1 text-[11px] text-white/70">
              <Pin className="size-3" aria-hidden /> Fixado pela equipe
            </span>
          )}
        </div>
        <h3 className="text-2xl leading-tight font-semibold text-balance drop-shadow sm:text-3xl">{highlight.title}</h3>
        <p className="line-clamp-2 text-sm text-white/80 sm:line-clamp-3 sm:text-base">{highlight.description}</p>
        <div className="flex flex-wrap items-center gap-3 pt-1">
          {highlight.ctaLabel && highlight.ctaHref && (
            <Button className="bg-white text-zinc-950 hover:bg-white/90" onClick={() => onCta(highlight.ctaHref!)}>
              {highlight.ctaLabel} <ArrowRight />
            </Button>
          )}
          {highlight.date && (
            <span className="inline-flex items-center gap-1.5 text-sm text-white/80">
              <CalendarDays className="size-4" aria-hidden />
              {formatDate(highlight.date, "dd 'de' MMMM, HH'h'")} · {timeUntil(highlight.date)}
            </span>
          )}
        </div>
      </div>
    </CoverArt>
  )
}
