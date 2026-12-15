"use client"

import { Activity as ActivityIcon, CalendarDays, CalendarX, Compass, Gift, History, MessageCircle, Sparkles, Swords, Users } from "lucide-react"
import Link from "next/link"

import { ChallengeActions } from "@/components/challenges/challenge-actions"
import { DifficultyBadge } from "@/components/challenges/challenge-meta"
import { deadlineLabel } from "@/components/challenges/challenge-card"
import { EventCard } from "@/components/events/event-card"
import { ProductCard } from "@/components/promotions/product-card"
import { CoverArt } from "@/components/shared/cover-art"
import { DynamicIcon } from "@/components/shared/dynamic-icon"
import { EmptyState } from "@/components/shared/empty-state"
import { Stagger, StaggerItem } from "@/components/shared/motion"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useRequiredUser } from "@/hooks/use-current-user"
import { useQuery } from "@/hooks/use-query"
import { timeAgo } from "@/lib/dates"
import { activityService, challengeService, eventService, promotionService, topicService } from "@/lib/services"
import { getChallengeStatus, participantCount } from "@/lib/services/challenges"
import { memberCount } from "@/lib/services/topics"
import { formatNumber } from "@/lib/utils"
import { SectionTitle } from "./section-title"

export function RecentTopics() {
  const user = useRequiredUser()
  const { data, isLoading } = useQuery(`topics:recent:${user.id}`, () => topicService.getRecentTopics(4))

  return (
    <section>
      <SectionTitle title="Continue de onde parou" href="/assuntos" icon={<History className="size-4 text-primary" />} />
      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </div>
      ) : !data?.length ? (
        <EmptyState
          icon={Compass}
          title="Você ainda não participa de nenhum assunto"
          description="Explore as comunidades e entre nas que combinam com seus estudos."
          action={
            <Button asChild size="sm">
              <Link href="/assuntos">Explorar assuntos</Link>
            </Button>
          }
        />
      ) : (
        <Stagger className="grid gap-3 sm:grid-cols-2">
          {data.map((topic) => (
            <StaggerItem key={topic.id}>
              <Link
                href={`/assuntos/${topic.slug}`}
                className="group flex items-center gap-3 rounded-xl border bg-card p-3 transition-colors outline-none hover:border-primary/40 focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <CoverArt value={topic.cover} pattern={false} className="flex size-12 shrink-0 items-center justify-center rounded-lg text-white">
                  <DynamicIcon name={topic.icon} className="relative size-5" />
                </CoverArt>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium group-hover:text-primary">{topic.name}</p>
                  <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Users className="size-3" aria-hidden /> {formatNumber(memberCount(topic))} membros
                  </p>
                </div>
                <span className="font-mono text-xs text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden>
                  →
                </span>
              </Link>
            </StaggerItem>
          ))}
        </Stagger>
      )}
    </section>
  )
}

export function FeaturedOffers() {
  const { data, isLoading } = useQuery("promotions:featured", promotionService.getFeaturedPromotions)
  return (
    <section>
      <SectionTitle title="Ofertas em destaque" icon={<Gift className="size-4 text-primary" />} />
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-72 rounded-xl" />
          ))}
        </div>
      ) : !data?.length ? (
        <EmptyState icon={Gift} title="Sem ofertas no momento" description="Volte em breve para conferir novidades." />
      ) : (
        <Stagger className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.slice(0, 6).map((promotion) => (
            <StaggerItem key={promotion.id}>
              <ProductCard promotion={promotion} />
            </StaggerItem>
          ))}
        </Stagger>
      )}
    </section>
  )
}

export function WeeklyChallenge() {
  const user = useRequiredUser()
  const { data: challenge, isLoading } = useQuery("challenges:weekly", challengeService.getWeeklyChallenge)

  return (
    <section>
      <SectionTitle title="Desafio da semana" href="/desafios" icon={<Swords className="size-4 text-primary" />} />
      {isLoading ? (
        <Skeleton className="h-60 rounded-xl" />
      ) : !challenge ? (
        <EmptyState icon={Swords} title="Nenhum desafio ativo" description="Um novo desafio chega toda segunda-feira." />
      ) : (
        <Card className="relative gap-4 overflow-hidden border-0 px-5 ring-primary/30">
          <div aria-hidden className="absolute inset-0 bg-gradient-to-br from-primary/25 via-primary/5 to-lime/10" />
          <div aria-hidden className="bg-grid absolute inset-0 opacity-30 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
          <div className="relative space-y-3">
            <div className="flex items-center justify-between gap-2">
              <DifficultyBadge difficulty={challenge.difficulty} />
              <span className="rounded-md bg-lime px-2 py-0.5 font-mono text-sm font-bold text-lime-foreground">+{challenge.xp} XP</span>
            </div>
            <div className="space-y-1">
              <h3 className="text-lg leading-snug font-semibold">{challenge.title}</h3>
              <p className="line-clamp-3 text-sm text-muted-foreground">{challenge.description}</p>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span>{deadlineLabel(challenge.deadline)}</span>
              <span>{formatNumber(participantCount(challenge))} participantes</span>
            </div>
            <ChallengeActions challenge={challenge} status={getChallengeStatus(challenge, user.id)} userId={user.id} size="default" />
          </div>
        </Card>
      )}
    </section>
  )
}

export function UpcomingEvents() {
  const { data, isLoading } = useQuery("events:upcoming", () => eventService.listUpcomingEvents(3))
  return (
    <section>
      <SectionTitle title="Próximos eventos ao vivo" href="/eventos" icon={<CalendarDays className="size-4 text-primary" />} />
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
      ) : !data?.length ? (
        <EmptyState icon={CalendarX} title="Nenhum evento agendado" description="Novas lives e mentorias aparecem aqui." />
      ) : (
        <Stagger className="space-y-3">
          {data.map((event) => (
            <StaggerItem key={event.id}>
              <EventCard event={event} compact />
            </StaggerItem>
          ))}
        </Stagger>
      )}
    </section>
  )
}

export function ActivityFeed() {
  const { data, isLoading } = useQuery("activities", () => activityService.listActivities(7))
  return (
    <section>
      <SectionTitle title="Atividade da comunidade" icon={<ActivityIcon className="size-4 text-primary" />} />
      <Card className="py-2">
        <CardContent className="px-2">
          {isLoading ? (
            <div className="space-y-4 p-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex gap-3">
                  <Skeleton className="size-8 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-3 w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : !data?.length ? (
            <EmptyState icon={MessageCircle} title="Tudo quieto por aqui" className="border-0" />
          ) : (
            <ol className="relative">
              {data.map(({ activity, actor }) => {
                const content = (
                  <>
                    <UserAvatar user={actor} className="size-8" fallbackClassName="text-[11px]" />
                    <div className="min-w-0 flex-1 text-sm">
                      <p className="leading-snug">
                        <span className="font-medium">{actor?.name ?? "Alguém"}</span> <span className="text-muted-foreground">{activity.message}</span>
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">{timeAgo(activity.createdAt)}</p>
                    </div>
                    {activity.type === "badge" && <Sparkles className="size-4 shrink-0 text-amber-400" aria-hidden />}
                  </>
                )
                return (
                  <li key={activity.id}>
                    {activity.href ? (
                      <Link href={activity.href} className="flex gap-3 rounded-lg p-2 outline-none hover:bg-muted/60 focus-visible:bg-muted">
                        {content}
                      </Link>
                    ) : (
                      <div className="flex gap-3 p-2">{content}</div>
                    )}
                  </li>
                )
              })}
            </ol>
          )}
        </CardContent>
      </Card>
    </section>
  )
}
