"use client"

import { Sparkles } from "lucide-react"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import { useTier } from "@/hooks/use-access"

/** "Seja Pro" call-to-action in the header, only for free users. */
export function UpgradeButton() {
  const tier = useTier()
  if (tier !== "free") return null
  return (
    <Button asChild size="sm" className="bg-linear-to-r from-violet-600 to-fuchsia-500 text-white shadow-md shadow-primary/20 hover:opacity-90">
      <Link href="/planos" aria-label="Conhecer os planos pagos">
        <Sparkles /> <span className="hidden sm:inline">Seja Pro</span>
      </Link>
    </Button>
  )
}
