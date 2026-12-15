"use client"

import { Flame } from "lucide-react"

import { PromoCarousel } from "@/components/promotions/promo-carousel"
import { FadeIn } from "@/components/shared/motion"
import { useRequiredUser } from "@/hooks/use-current-user"
import { greeting } from "@/lib/dates"
import { ActivityFeed, FeaturedOffers, RecentTopics, UpcomingEvents, WeeklyChallenge } from "./home-sections"
import { SummaryCards } from "./summary-cards"

export function HomeView() {
  const user = useRequiredUser()
  const firstName = user.name.split(" ")[0]

  return (
    <div className="space-y-8">
      <FadeIn>
        <PromoCarousel />
      </FadeIn>

      <FadeIn delay={0.05} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-mono text-xs text-primary">{"// dashboard"}</p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {greeting()}, {firstName} <span aria-hidden>👋</span>
          </h1>
          <p className="text-sm text-muted-foreground">Bora codar? Veja o que está rolando na comunidade hoje.</p>
        </div>
        <div className="flex w-fit items-center gap-3 rounded-2xl border bg-card px-4 py-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-orange-500/15">
            <Flame className="size-5 text-orange-400" aria-hidden />
          </span>
          <div>
            <p className="text-lg leading-tight font-semibold tabular-nums">
              {user.streak} {user.streak === 1 ? "dia" : "dias"}
            </p>
            <p className="text-xs text-muted-foreground">de streak estudando 🔥</p>
          </div>
        </div>
      </FadeIn>

      <SummaryCards />

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-8 lg:col-span-2">
          <RecentTopics />
          <FeaturedOffers />
        </div>
        <div className="space-y-8">
          <WeeklyChallenge />
          <UpcomingEvents />
          <ActivityFeed />
        </div>
      </div>
    </div>
  )
}
