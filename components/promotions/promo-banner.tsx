"use client"

import { ArrowRight, Clock } from "lucide-react"
import { toast } from "sonner"

import { Countdown } from "@/components/shared/countdown"
import { CoverArt } from "@/components/shared/cover-art"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { Promotion } from "@/lib/mock/types"
import { cn, discountPercent, formatCurrency } from "@/lib/utils"

export const TAG_LABEL = { "mais-vendido": "🔥 Mais vendido", novo: "✨ Novo" } as const

export function claimPromotion(promotion: Pick<Promotion, "title">) {
  toast.success("Oferta reservada! 🎉", { description: `Você será redirecionado(a) ao checkout de “${promotion.title}” (demo).` })
}

export function PromoBanner({ promotion, className }: { promotion: Promotion; className?: string }) {
  const discount = discountPercent(promotion.originalPrice, promotion.promoPrice)

  return (
    <CoverArt value={promotion.image} alt={promotion.title} className={cn("rounded-2xl text-white", className)}>
      <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/35 to-transparent" />
      <div className="relative grid h-full gap-6 p-6 sm:p-8 md:grid-cols-[1fr_auto] md:p-10">
        <div className="flex max-w-xl flex-col justify-center gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="border-0 bg-lime font-mono text-lime-foreground">-{discount}% OFF</Badge>
            <Badge variant="outline" className="border-white/25 bg-white/10 text-white backdrop-blur">
              {promotion.category}
            </Badge>
            {promotion.tag && (
              <Badge variant="outline" className="border-white/25 bg-white/10 text-white backdrop-blur">
                {TAG_LABEL[promotion.tag]}
              </Badge>
            )}
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl leading-tight font-semibold tracking-tight text-balance sm:text-3xl lg:text-4xl">{promotion.title}</h2>
            <p className="line-clamp-2 max-w-lg text-sm text-white/80 sm:text-base">{promotion.subtitle}</p>
          </div>
          <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
            <div>
              <p className="text-sm text-white/60 line-through">
                <span className="sr-only">De </span>
                {formatCurrency(promotion.originalPrice)}
              </p>
              <p className="text-3xl font-bold tracking-tight">
                <span className="sr-only">Por </span>
                {formatCurrency(promotion.promoPrice)}
              </p>
            </div>
            <div className="space-y-1.5">
              <p className="flex items-center gap-1 text-xs text-white/70">
                <Clock className="size-3" aria-hidden /> Termina em
              </p>
              <Countdown to={promotion.endsAt} size="sm" />
            </div>
          </div>
          <div>
            <Button size="lg" className="h-11 bg-white px-5 text-black hover:bg-white/90" onClick={() => claimPromotion(promotion)}>
              Aproveitar <ArrowRight />
            </Button>
          </div>
        </div>
        <div aria-hidden className="hidden items-center justify-center md:flex">
          <div className="relative flex size-44 items-center justify-center rounded-full border border-white/15 bg-white/5 backdrop-blur-sm lg:size-52">
            <span className="font-mono text-5xl font-bold text-lime lg:text-6xl">-{discount}%</span>
            <span className="absolute -top-2 right-4 rounded-md bg-black/60 px-2 py-1 font-mono text-[11px] text-white/80">{"<promo />"}</span>
          </div>
        </div>
      </div>
    </CoverArt>
  )
}
