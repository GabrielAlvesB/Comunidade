"use client"

import { BadgePercent, BookLock, BriefcaseBusiness, CalendarHeart, Check, Crown, Gem, Headset, Lock, MessagesSquare, Mic, Rocket, Users, type LucideIcon } from "lucide-react"

import { UpgradeOfferBanners } from "@/components/billing/upgrade-offer-banners"
import type { VipAudience } from "@/lib/mock/types"
import type { VipViewer } from "@/lib/services/vip"
import { useDb } from "@/lib/store/db-store"
import { cn } from "@/lib/utils"

interface Perk {
  icon: LucideIcon
  title: string
  description: string
}

function perksFor(tier: VipAudience, discount: number): Perk[] {
  const shared: Perk[] = [
    { icon: MessagesSquare, title: "Chat com membros e equipe", description: "Canais #geral, #carreira e #vagas com a equipe respondendo." },
    { icon: Rocket, title: "Lançamentos antecipados", description: "Novas trilhas e cursos abrem para você antes de todo mundo." },
    { icon: CalendarHeart, title: "Eventos fechados", description: "Lives e encontros só para membros, sem gravação pública." },
    { icon: Users, title: "Mentorias em grupo", description: "Uma mentoria coletiva por mês para tirar dúvidas de carreira." },
    { icon: BadgePercent, title: `${discount}% off em avulsos`, description: "Desconto automático em workshops, assuntos e eventos pagos." },
  ]
  if (tier === "vip") return shared
  return [
    { icon: Crown, title: "Tudo do VIP", description: "Chat, lançamentos antecipados, eventos fechados e mentorias em grupo." },
    { icon: BookLock, title: "Conteúdos fechados Elite", description: "Masterclasses e materiais que nunca saem da Área VIP." },
    { icon: Headset, title: "Mentoria individual", description: "Encontros 1:1 com mentores da equipe (lançamento em breve)." },
    { icon: Mic, title: "Simulações de entrevista", description: "Treinos técnicos e comportamentais com feedback detalhado." },
    { icon: BriefcaseBusiness, title: "Área Elite (DevOps & Cloud)", description: "Assunto exclusivo com projetos de infraestrutura reais." },
    { icon: BadgePercent, title: `${discount}% off em avulsos`, description: "O maior desconto da plataforma em conteúdos pagos." },
  ]
}

/** Benefits of each plan, side by side, with the member's own plan highlighted. */
export function VipPerks({ viewer }: { viewer: VipViewer }) {
  const plans = useDb((s) => s.plans)
  const discount = (tier: VipAudience) => plans.find((p) => p.id === tier)?.purchaseDiscount ?? 0

  return (
    <div className="space-y-6">
      <div className="grid gap-4 lg:grid-cols-2">
        <PerkColumn tier="vip" perks={perksFor("vip", discount("vip"))} state={viewer === "elite" ? "included-below" : "included"} />
        <PerkColumn tier="elite" perks={perksFor("elite", discount("elite"))} state={viewer === "vip" ? "locked" : "included"} />
      </div>
      {viewer === "vip" && <UpgradeOfferBanners />}
    </div>
  )
}

function PerkColumn({ tier, perks, state }: { tier: VipAudience; perks: Perk[]; state: "included" | "included-below" | "locked" }) {
  const elite = tier === "elite"
  const Icon = elite ? Crown : Gem
  return (
    <section
      aria-label={`Benefícios ${elite ? "Elite" : "VIP"}`}
      className={cn(
        "relative overflow-hidden rounded-3xl border p-6",
        state === "included" && (elite ? "border-amber-500/40 bg-linear-to-br from-amber-500/10 to-transparent" : "border-sky-500/40 bg-linear-to-br from-sky-500/10 to-transparent"),
        state !== "included" && "bg-card",
      )}
    >
      <header className="mb-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className={cn("flex size-11 items-center justify-center rounded-2xl bg-linear-to-br text-white shadow-lg", elite ? "from-amber-400 to-orange-600" : "from-sky-400 to-blue-600")}>
            <Icon className="size-5" aria-hidden />
          </span>
          <div>
            <h3 className="text-lg font-semibold">{elite ? "Elite" : "VIP"}</h3>
            <p className="text-xs text-muted-foreground">{elite ? "A experiência completa" : "A porta de entrada da Área VIP"}</p>
          </div>
        </div>
        <span
          className={cn(
            "rounded-full px-2.5 py-1 text-xs font-medium",
            state === "locked" ? "bg-muted text-muted-foreground" : "bg-success/15 text-success",
          )}
        >
          {state === "locked" ? "Não incluso no seu plano" : state === "included-below" ? "Incluso no Elite" : "Seu plano"}
        </span>
      </header>
      <ul className="grid gap-3 sm:grid-cols-2">
        {perks.map((perk) => (
          <li key={perk.title} className={cn("flex gap-3 rounded-2xl border bg-background/60 p-3", state === "locked" && "opacity-70")}>
            <perk.icon className={cn("mt-0.5 size-5 shrink-0", elite ? "text-amber-600 dark:text-amber-400" : "text-sky-600 dark:text-sky-400")} aria-hidden />
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-sm font-medium">
                {perk.title}
                {state === "locked" ? <Lock className="size-3.5 text-muted-foreground" aria-label="bloqueado" /> : <Check className="size-3.5 text-success" aria-label="incluído" />}
              </p>
              <p className="text-xs text-muted-foreground">{perk.description}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
