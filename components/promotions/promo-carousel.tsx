"use client"

import Autoplay from "embla-carousel-autoplay"
import { Megaphone } from "lucide-react"
import { useEffect, useState } from "react"

import { EmptyState } from "@/components/shared/empty-state"
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious, type CarouselApi } from "@/components/ui/carousel"
import { Skeleton } from "@/components/ui/skeleton"
import { useQuery } from "@/hooks/use-query"
import { promotionService } from "@/lib/services"
import { cn } from "@/lib/utils"
import { PromoBanner } from "./promo-banner"

export function PromoCarousel() {
  const { data: promotions, isLoading } = useQuery("promotions:banner", promotionService.getBannerPromotions)
  const [api, setApi] = useState<CarouselApi>()
  const [selected, setSelected] = useState(0)
  const [autoplay] = useState(() => Autoplay({ delay: 6000, stopOnMouseEnter: true, stopOnInteraction: false, stopOnFocusIn: true }))

  useEffect(() => {
    if (!api) return
    const onSelect = () => setSelected(api.selectedScrollSnap())
    onSelect()
    api.on("select", onSelect)
    api.on("reInit", onSelect)
    return () => {
      api.off("select", onSelect)
      api.off("reInit", onSelect)
    }
  }, [api])

  if (isLoading) return <Skeleton className="h-[26rem] w-full rounded-2xl sm:h-80 md:h-[22rem]" />
  if (!promotions?.length) {
    return <EmptyState icon={Megaphone} title="Nenhuma promoção ativa" description="Fique de olho: novas ofertas aparecem aqui." />
  }

  return (
    <section aria-roledescription="carrossel" aria-label="Promoções em destaque" className="relative">
      <Carousel setApi={setApi} opts={{ loop: true }} plugins={[autoplay]} className="group/carousel">
        <CarouselContent>
          {promotions.map((promotion, index) => (
            <CarouselItem key={promotion.id} aria-roledescription="slide" aria-label={`${index + 1} de ${promotions.length}`}>
              <PromoBanner promotion={promotion} className="min-h-[26rem] sm:min-h-80 md:min-h-[22rem]" />
            </CarouselItem>
          ))}
        </CarouselContent>
        {promotions.length > 1 && (
          <>
            <CarouselPrevious className="left-3 hidden border-white/20 bg-black/40 text-white opacity-0 backdrop-blur transition-opacity group-hover/carousel:opacity-100 hover:bg-black/60 hover:text-white focus-visible:opacity-100 md:inline-flex" />
            <CarouselNext className="right-3 hidden border-white/20 bg-black/40 text-white opacity-0 backdrop-blur transition-opacity group-hover/carousel:opacity-100 hover:bg-black/60 hover:text-white focus-visible:opacity-100 md:inline-flex" />
          </>
        )}
      </Carousel>
      {promotions.length > 1 && (
        <div className="mt-3 flex justify-center gap-1.5" role="tablist" aria-label="Escolher slide">
          {promotions.map((promotion, index) => (
            <button
              key={promotion.id}
              type="button"
              role="tab"
              aria-selected={selected === index}
              aria-label={`Ir para o slide ${index + 1}: ${promotion.title}`}
              onClick={() => api?.scrollTo(index)}
              className={cn(
                "h-1.5 rounded-full transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                selected === index ? "w-6 bg-primary" : "w-1.5 bg-muted-foreground/35 hover:bg-muted-foreground/60",
              )}
            />
          ))}
        </div>
      )}
    </section>
  )
}
