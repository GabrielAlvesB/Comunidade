"use client"

import { MessagesSquare, Rocket, Users } from "lucide-react"
import { useState } from "react"

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useNow } from "@/hooks/use-now"
import { formatDate } from "@/lib/dates"
import type { VipHome, VipPreview } from "@/lib/services/vip"
import { cn, formatNumber } from "@/lib/utils"
import { VIEWER_THEME } from "./vip-shared"

function greeting(hour: number) {
  if (hour < 12) return "Bom dia"
  if (hour < 18) return "Boa tarde"
  return "Boa noite"
}

const SUBTITLE: Record<VipHome["viewer"], string> = {
  elite: "Você está no topo: conteúdos fechados, lançamentos antes de todo mundo e mentorias com a equipe.",
  vip: "Seu espaço exclusivo: chat com a equipe, lançamentos antecipados e eventos fechados para membros.",
  admin: "Você está vendo a Área VIP como equipe. Use “Ver como” para conferir exatamente o que cada plano recebe.",
}

/** Premium header of the VIP area: greeting, live numbers and the member card. */
export function VipHero({
  home,
  name,
  preview,
  onPreviewChange,
}: {
  home: VipHome
  name: string
  preview: VipPreview
  onPreviewChange: (preview: VipPreview) => void
}) {
  const now = useNow()
  const theme = VIEWER_THEME[home.viewer]
  const firstName = name.split(" ")[0]

  return (
    <section className="relative isolate overflow-hidden rounded-3xl border border-white/10 bg-zinc-950 text-white shadow-2xl">
      {/* ambient light */}
      <div aria-hidden className={cn("absolute -top-24 -left-16 size-72 rounded-full blur-3xl", theme.glow)} />
      <div aria-hidden className="absolute -right-10 -bottom-32 size-80 rounded-full bg-fuchsia-600/20 blur-3xl" />
      <div aria-hidden className="bg-grid absolute inset-0 opacity-[0.07]" />

      <div className="relative grid gap-8 p-6 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-center">
        <div className="space-y-5">
          <p className={cn("flex items-center gap-2 font-mono text-xs tracking-[0.2em] uppercase", theme.accent)}>
            <theme.icon className="size-3.5" aria-hidden /> Área VIP · {theme.label}
          </p>
          <div className="space-y-2">
            <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
              {greeting(new Date(now).getHours())}, {firstName}.
            </h1>
            <p className="max-w-xl text-sm text-balance text-white/70 sm:text-base">{SUBTITLE[home.viewer]}</p>
          </div>

          <dl className="grid max-w-xl grid-cols-3 gap-3">
            <Stat icon={Users} label="membros" value={formatNumber(home.stats.members)} />
            <Stat icon={MessagesSquare} label="mensagens hoje" value={formatNumber(home.stats.messagesToday)} />
            <Stat icon={Rocket} label="lançamentos a caminho" value={String(home.stats.upcoming)} />
          </dl>

          <p className="flex items-center gap-2 text-xs text-white/60">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75 motion-reduce:animate-none" />
              <span className="relative inline-flex size-2 rounded-full bg-emerald-400" />
            </span>
            {home.stats.online} membros online agora
          </p>

          {home.viewer === "admin" && (
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs text-white/60">Ver como</span>
              <ToggleGroup
                type="single"
                value={preview}
                onValueChange={(v) => v && onPreviewChange(v as VipPreview)}
                className="rounded-lg bg-white/10 p-0.5"
                aria-label="Pré-visualizar a Área VIP como"
              >
                {(
                  [
                    ["all", "Tudo"],
                    ["vip", "Membro VIP"],
                    ["elite", "Membro Elite"],
                  ] as const
                ).map(([value, label]) => (
                  <ToggleGroupItem key={value} value={value} className="h-7 px-3 text-xs text-white/70 data-[state=on]:bg-white data-[state=on]:text-zinc-950">
                    {label}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>
          )}
        </div>

        <MemberCard home={home} name={name} />
      </div>
    </section>
  )
}

function Stat({ icon: Icon, label, value }: { icon: typeof Users; label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-3 backdrop-blur">
      <dt className="flex items-center gap-1.5 text-[11px] text-white/60">
        <Icon className="size-3.5" aria-hidden /> {label}
      </dt>
      <dd className="mt-1 text-xl font-semibold tabular-nums">{value}</dd>
    </div>
  )
}

/** Membership card that tilts toward the pointer (static with reduced motion). */
function MemberCard({ home, name }: { home: VipHome; name: string }) {
  const theme = VIEWER_THEME[home.viewer]
  const [tilt, setTilt] = useState({ x: 0, y: 0, shine: 50 })

  function onMove(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const rect = event.currentTarget.getBoundingClientRect()
    const px = (event.clientX - rect.left) / rect.width
    const py = (event.clientY - rect.top) / rect.height
    setTilt({ x: (0.5 - py) * 14, y: (px - 0.5) * 18, shine: px * 100 })
  }

  return (
    <div className="mx-auto w-full max-w-sm [perspective:900px] lg:w-[22rem]" onPointerMove={onMove} onPointerLeave={() => setTilt({ x: 0, y: 0, shine: 50 })}>
      <div
        className={cn("relative aspect-[1.586] overflow-hidden rounded-2xl bg-linear-to-br p-5 shadow-2xl ring-1 transition-transform duration-200 ease-out", theme.card, theme.ring)}
        style={{ transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)` }}
        role="img"
        aria-label={`Cartão de membro: ${name}, ${theme.label}, número ${home.memberNumber}`}
      >
        <div aria-hidden className="absolute inset-0 opacity-60 mix-blend-overlay" style={{ background: `linear-gradient(115deg, transparent ${tilt.shine - 30}%, rgba(255,255,255,0.55) ${tilt.shine}%, transparent ${tilt.shine + 30}%)` }} />
        <div aria-hidden className="absolute -right-8 -bottom-10 size-44 rounded-full border-[18px] border-white/10" />
        <div className="relative flex h-full flex-col justify-between text-white">
          <div className="flex items-start justify-between">
            <span className="font-mono text-xs font-semibold tracking-wider">&lt;HoraDeCodar /&gt;</span>
            <theme.icon className="size-6 drop-shadow" aria-hidden />
          </div>
          <div aria-hidden className="h-7 w-10 rounded-md bg-linear-to-br from-yellow-100/90 to-yellow-500/80 shadow-inner" />
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] tracking-[0.2em] text-white/75 uppercase">{theme.label}</p>
              <p className="truncate text-lg font-semibold drop-shadow-sm">{name}</p>
            </div>
            <div className="shrink-0 text-right">
              <p className="font-mono text-sm font-semibold">{home.memberNumber}</p>
              <p className="text-[10px] text-white/75">{home.memberSince ? `desde ${formatDate(home.memberSince, "MM/yy")}` : "equipe"}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
