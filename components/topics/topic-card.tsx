"use client"

import { Flame, Users } from "lucide-react"
import Link from "next/link"
import { useShallow } from "zustand/react/shallow"

import { AccessBadge } from "@/components/billing/plan-badge"
import { AvatarStack } from "@/components/shared/avatar-stack"
import { CoverArt } from "@/components/shared/cover-art"
import { DynamicIcon } from "@/components/shared/dynamic-icon"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { CATEGORY_LABEL, LEVEL_LABEL } from "@/lib/labels"
import type { Topic } from "@/lib/mock/types"
import { memberCount } from "@/lib/services/topics"
import { useDb } from "@/lib/store/db-store"
import { formatNumber } from "@/lib/utils"
import { JoinTopicButton } from "./join-topic-button"

export function TopicCard({ topic }: { topic: Topic }) {
  const members = useDb(useShallow((s) => s.users.filter((u) => topic.memberIds.includes(u.id)).slice(0, 4)))
  const total = memberCount(topic)

  return (
    <Card className="group relative h-full gap-0 py-0 transition-all hover:-translate-y-0.5 hover:ring-primary/40">
      <CoverArt value={topic.cover} className="h-20">
        {topic.trending && (
          <Badge className="absolute top-3 right-3 border-0 bg-black/55 text-white backdrop-blur">
            <Flame className="text-orange-400" /> Em alta
          </Badge>
        )}
      </CoverArt>
      <CardContent className="flex flex-1 flex-col gap-3 px-4 pt-0">
        <span className="-mt-6 flex size-12 items-center justify-center rounded-xl border-4 border-card bg-background text-primary shadow-sm">
          <DynamicIcon name={topic.icon} className="size-5" />
        </span>
        <div className="space-y-1">
          <h3 className="font-semibold">
            <Link
              href={`/assuntos/${topic.slug}`}
              className="rounded outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {topic.name}
            </Link>
          </h3>
          <p className="line-clamp-2 text-sm text-muted-foreground">{topic.description}</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <AccessBadge item={topic} withPrice={false} />
          <Badge variant="secondary">{CATEGORY_LABEL[topic.category]}</Badge>
          <Badge variant="outline">{LEVEL_LABEL[topic.level]}</Badge>
        </div>
      </CardContent>
      <CardFooter className="mt-auto flex items-center justify-between gap-2 border-t-0 bg-transparent px-4 pt-4 pb-4">
        <div className="flex min-w-0 flex-col gap-1">
          <AvatarStack users={members} total={total} max={3} />
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <Users className="size-3" aria-hidden /> {formatNumber(total)} membros
          </span>
        </div>
        {/* relative z-10 keeps the button clickable above the card link overlay */}
        <div className="relative z-10">
          <JoinTopicButton topic={topic} />
        </div>
      </CardFooter>
    </Card>
  )
}
