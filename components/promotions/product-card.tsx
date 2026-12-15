"use client"

import { ShoppingCart } from "lucide-react"

import { CoverArt } from "@/components/shared/cover-art"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import type { Promotion } from "@/lib/mock/types"
import { discountPercent, formatCurrency } from "@/lib/utils"
import { claimPromotion, TAG_LABEL } from "./promo-banner"

export function ProductCard({ promotion }: { promotion: Promotion }) {
  const discount = discountPercent(promotion.originalPrice, promotion.promoPrice)
  return (
    <Card className="group h-full gap-0 py-0 transition-all hover:-translate-y-0.5 hover:ring-primary/40">
      <CoverArt value={promotion.image} alt={promotion.title} className="h-32">
        <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          {promotion.tag ? (
            <Badge className={promotion.tag === "novo" ? "bg-lime text-lime-foreground" : "bg-black/60 text-white backdrop-blur"}>
              {TAG_LABEL[promotion.tag]}
            </Badge>
          ) : (
            <span />
          )}
          <Badge variant="outline" className="border-white/30 bg-black/40 font-mono text-white backdrop-blur">
            -{discount}%
          </Badge>
        </div>
        <span aria-hidden className="absolute bottom-3 left-3 font-mono text-xs text-white/80">
          {`<${promotion.category} />`}
        </span>
      </CoverArt>
      <CardContent className="flex flex-1 flex-col gap-2 px-4 pt-4">
        <h3 className="line-clamp-2 leading-snug font-semibold">{promotion.title}</h3>
        <p className="line-clamp-2 text-xs text-muted-foreground">{promotion.subtitle}</p>
      </CardContent>
      <CardFooter className="mt-auto flex items-end justify-between gap-2 border-t-0 bg-transparent px-4 pt-3 pb-4">
        <div>
          <p className="text-xs text-muted-foreground line-through">{formatCurrency(promotion.originalPrice)}</p>
          <p className="text-lg font-bold text-foreground">{formatCurrency(promotion.promoPrice)}</p>
        </div>
        <Button size="sm" onClick={() => claimPromotion(promotion)} aria-label={`Aproveitar ${promotion.title}`}>
          <ShoppingCart /> Aproveitar
        </Button>
      </CardFooter>
    </Card>
  )
}
