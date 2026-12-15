"use client"

import { Archive, ArrowLeft, Download, ExternalLink, FileText, Flame, FolderGit2, Link as LinkIcon, Lock, PlayCircle, ScrollText, SearchX, ShieldCheck, Users } from "lucide-react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { useEffect } from "react"
import { toast } from "sonner"

import { CoverArt } from "@/components/shared/cover-art"
import { DynamicIcon } from "@/components/shared/dynamic-icon"
import { EmptyState } from "@/components/shared/empty-state"
import { FadeIn } from "@/components/shared/motion"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useQuery } from "@/hooks/use-query"
import { getLevelInfo } from "@/lib/gamification"
import { CATEGORY_LABEL, LEVEL_LABEL, TOPIC_STATUS_LABEL } from "@/lib/labels"
import type { Material, Topic, User } from "@/lib/mock/types"
import { topicService } from "@/lib/services"
import { memberCount } from "@/lib/services/topics"
import { formatNumber } from "@/lib/utils"
import { Paywall } from "@/components/billing/paywall"
import { AccessBadge } from "@/components/billing/plan-badge"
import { useAccess } from "@/hooks/use-access"
import { JoinTopicButton } from "./join-topic-button"
import { PostList } from "./post-list"

const MATERIAL_ICON: Record<Material["kind"], typeof FileText> = {
  pdf: FileText,
  link: LinkIcon,
  video: PlayCircle,
  repo: FolderGit2,
}

export function TopicView() {
  const { slug } = useParams<{ slug: string }>()
  const { data, isLoading } = useQuery(`topic:${slug}`, () => topicService.getTopicBySlug(slug))
  const topicId = data?.topic.id

  useEffect(() => {
    if (topicId) topicService.trackTopicVisit(topicId)
  }, [topicId])

  if (isLoading) return <TopicSkeleton />
  if (!data) {
    return (
      <EmptyState
        icon={SearchX}
        title="Assunto não encontrado"
        description="Ele pode ter sido removido ou o link está incorreto."
        action={
          <Button asChild size="sm">
            <Link href="/assuntos">Voltar para assuntos</Link>
          </Button>
        }
      />
    )
  }

  const { topic, moderators, members } = data

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" asChild className="-ml-2 text-muted-foreground">
        <Link href="/assuntos">
          <ArrowLeft /> Assuntos
        </Link>
      </Button>

      <FadeIn>
        <Card className="gap-0 overflow-hidden py-0">
          <CoverArt value={topic.cover} className="h-32 sm:h-44" />
          <div className="flex flex-col gap-4 px-4 pb-5 sm:flex-row sm:items-end sm:justify-between sm:px-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-4">
              <span className="-mt-9 flex size-18 shrink-0 items-center justify-center rounded-2xl border-4 border-card bg-background text-primary shadow-md">
                <DynamicIcon name={topic.icon} className="size-8" />
              </span>
              <div className="space-y-2">
                <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{topic.name}</h1>
                <div className="flex flex-wrap items-center gap-1.5">
                  <AccessBadge item={topic} withPrice={false} />
                  <Badge variant="secondary">{CATEGORY_LABEL[topic.category]}</Badge>
                  <Badge variant="outline">{LEVEL_LABEL[topic.level]}</Badge>
                  {topic.trending && (
                    <Badge className="border-0 bg-orange-500/15 text-orange-500">
                      <Flame /> Em alta
                    </Badge>
                  )}
                  {topic.status !== "open" && (
                    <Badge variant="outline" className="text-muted-foreground">
                      {topic.status === "archived" ? <Archive /> : <Lock />} {TOPIC_STATUS_LABEL[topic.status]}
                    </Badge>
                  )}
                  <span className="flex items-center gap-1 text-sm text-muted-foreground">
                    <Users className="size-3.5" aria-hidden /> {formatNumber(memberCount(topic))} membros
                  </span>
                </div>
              </div>
            </div>
            <JoinTopicButton topic={topic} size="default" />
          </div>
        </Card>
      </FadeIn>

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <TopicMain topic={topic}>
        <Tabs defaultValue="forum" className="min-w-0">
          <TabsList variant="line" className="mb-2 w-full justify-start overflow-x-auto">
            <TabsTrigger value="forum">Discussões</TabsTrigger>
            <TabsTrigger value="materials">Materiais</TabsTrigger>
            <TabsTrigger value="members">Membros</TabsTrigger>
          </TabsList>
          <TabsContent value="forum">
            <PostList topic={topic} />
          </TabsContent>
          <TabsContent value="materials">
            {topic.materials.length === 0 ? (
              <EmptyState icon={FileText} title="Nenhum material ainda" description="Os moderadores ainda não publicaram materiais." />
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2">
                {topic.materials.map((material) => {
                  const Icon = MATERIAL_ICON[material.kind]
                  return (
                    <li key={material.id}>
                      <button
                        type="button"
                        onClick={() => toast.info(material.kind === "pdf" ? "Download iniciado (demo)" : "Abrindo material (demo)", { description: material.title })}
                        className="flex w-full items-center gap-3 rounded-xl border bg-card p-4 text-left transition-colors outline-none hover:border-primary/40 focus-visible:ring-3 focus-visible:ring-ring/50"
                      >
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
                          <Icon className="size-5" aria-hidden />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium">{material.title}</span>
                          <span className="font-mono text-xs text-muted-foreground uppercase">
                            {material.kind}
                            {material.size && ` · ${material.size}`}
                          </span>
                        </span>
                        {material.kind === "pdf" ? (
                          <Download className="size-4 text-muted-foreground" aria-hidden />
                        ) : (
                          <ExternalLink className="size-4 text-muted-foreground" aria-hidden />
                        )}
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </TabsContent>
          <TabsContent value="members">
            <MemberGrid members={members} moderatorIds={topic.moderatorIds} extra={topic.baseMembers} />
          </TabsContent>
        </Tabs>
        </TopicMain>

        <aside className="space-y-4">
          <Card className="gap-3">
            <CardHeader className="px-5">
              <CardTitle className="text-sm">Sobre</CardTitle>
            </CardHeader>
            <CardContent className="px-5 text-sm text-muted-foreground">{topic.longDescription}</CardContent>
          </Card>
          <Card className="gap-3">
            <CardHeader className="px-5">
              <CardTitle className="flex items-center gap-2 text-sm">
                <ShieldCheck className="size-4 text-primary" aria-hidden /> Moderadores
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 px-5">
              {moderators.map((moderator) => (
                <Link key={moderator.id} href={`/u/${moderator.username}`} className="flex items-center gap-3 rounded-lg outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring">
                  <UserAvatar user={moderator} className="size-8" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{moderator.name}</p>
                    <p className="truncate font-mono text-xs text-muted-foreground">@{moderator.username}</p>
                  </div>
                </Link>
              ))}
            </CardContent>
          </Card>
          <Card className="gap-3">
            <CardHeader className="px-5">
              <CardTitle className="flex items-center gap-2 text-sm">
                <ScrollText className="size-4 text-primary" aria-hidden /> Regras
              </CardTitle>
            </CardHeader>
            <CardContent className="px-5">
              <ol className="space-y-2.5 text-sm text-muted-foreground">
                {topic.rules.map((rule, index) => (
                  <li key={rule} className="flex gap-2.5">
                    <span className="font-mono text-xs leading-5 text-primary">{String(index + 1).padStart(2, "0")}</span>
                    {rule}
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  )
}

/** Paid topics: non-subscribers see a paywall and a blurred teaser of the discussions. */
function TopicMain({ topic, children }: { topic: Topic; children: React.ReactNode }) {
  const access = useAccess("topic", topic)
  if (access.allowed) return <>{children}</>
  return (
    <div className="min-w-0 space-y-4">
      <Paywall kind="topic" item={topic} title={`${topic.name} é exclusivo para assinantes`} />
      <div className="relative max-h-[28rem] overflow-hidden" aria-hidden>
        <div className="pointer-events-none blur-[3px] select-none" inert>
          <PostList topic={topic} />
        </div>
        <div className="absolute inset-x-0 bottom-0 h-40 bg-linear-to-t from-background to-transparent" />
      </div>
    </div>
  )
}

function MemberGrid({ members, moderatorIds, extra }: { members: User[]; moderatorIds: string[]; extra: number }) {
  if (!members.length) return <EmptyState icon={Users} title="Nenhum membro ainda" />
  return (
    <div className="space-y-3">
      <ul className="grid gap-3 sm:grid-cols-2">
        {members.map((member) => (
          <li key={member.id}>
            <Link
              href={`/u/${member.username}`}
              className="flex items-center gap-3 rounded-xl border bg-card p-3 transition-colors outline-none hover:border-primary/40 focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <UserAvatar user={member} className="size-10" />
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 truncate text-sm font-medium">
                  {member.name}
                  {moderatorIds.includes(member.id) && <ShieldCheck className="size-3.5 shrink-0 text-primary" aria-label="Moderador" />}
                </p>
                <p className="truncate text-xs text-muted-foreground">{member.goal || `@${member.username}`}</p>
              </div>
              <Badge variant="outline" className="font-mono">
                Nv. {getLevelInfo(member.xp).level}
              </Badge>
            </Link>
          </li>
        ))}
      </ul>
      {extra > 0 && <p className="text-center text-sm text-muted-foreground">e mais {formatNumber(extra)} alunos</p>}
    </div>
  )
}

function TopicSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-8 w-28" />
      <Skeleton className="h-64 rounded-xl" />
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-3">
          <Skeleton className="h-9 w-72" />
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
        <div className="space-y-4">
          <Skeleton className="h-32 rounded-xl" />
          <Skeleton className="h-40 rounded-xl" />
        </div>
      </div>
    </div>
  )
}
