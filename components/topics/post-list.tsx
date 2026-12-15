"use client"

import { CircleCheck, Heart, Lock, MessageCircle, MessagesSquare, Plus, Search, SearchX } from "lucide-react"
import Link from "next/link"
import { useMemo, useState } from "react"
import { toast } from "sonner"

import { EmptyState } from "@/components/shared/empty-state"
import { Stagger, StaggerItem } from "@/components/shared/motion"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Skeleton } from "@/components/ui/skeleton"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useRequiredUser } from "@/hooks/use-current-user"
import { useNow } from "@/hooks/use-now"
import { useQuery } from "@/hooks/use-query"
import { timeAgo } from "@/lib/dates"
import { isPostClosed } from "@/lib/inactivity"
import type { Topic } from "@/lib/mock/types"
import { postService } from "@/lib/services"
import { likeCount } from "@/lib/services/posts"
import { cn } from "@/lib/utils"
import { NewPostDialog } from "./new-post-dialog"

type Filter = "all" | "solved" | "unanswered"

export function PostList({ topic }: { topic: Topic }) {
  const user = useRequiredUser()
  const now = useNow()
  const { data, isLoading } = useQuery(`posts:${topic.id}`, () => postService.listPostsByTopic(topic.id))
  const [filter, setFilter] = useState<Filter>("all")
  const [query, setQuery] = useState("")
  const [dialogOpen, setDialogOpen] = useState(false)

  const canPost = topic.status !== "archived" && (topic.memberIds.includes(user.id) || user.role === "admin")

  const posts = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    return (data ?? [])
      .filter(({ post }) => (filter === "solved" ? post.solved : filter === "unanswered" ? post.replies.length === 0 : true))
      .filter(({ post }) => !normalized || post.title.toLowerCase().includes(normalized) || post.tags.some((t) => t.includes(normalized)))
  }, [data, filter, query])

  function openNewPost() {
    if (user.status === "suspended") return toast.error("Sua conta está suspensa.")
    if (!canPost) {
      return toast.info(topic.status === "archived" ? "Este assunto está arquivado (somente leitura)." : "Entre no assunto para publicar.", {
        description: topic.status === "archived" ? undefined : "Use o botão Entrar no topo da página.",
      })
    }
    setDialogOpen(true)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
          <InputGroup className="sm:max-w-xs">
            <InputGroupAddon>
              <Search />
            </InputGroupAddon>
            <InputGroupInput placeholder="Buscar discussões..." value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Buscar discussões" />
          </InputGroup>
          <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            value={filter}
            onValueChange={(value) => value && setFilter(value as Filter)}
            aria-label="Filtrar discussões"
          >
            <ToggleGroupItem value="all">Todos</ToggleGroupItem>
            <ToggleGroupItem value="solved">Resolvidos</ToggleGroupItem>
            <ToggleGroupItem value="unanswered">Sem resposta</ToggleGroupItem>
          </ToggleGroup>
        </div>
        <Button onClick={openNewPost}>
          <Plus /> Novo post
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
      ) : posts.length === 0 ? (
        data?.length ? (
          <EmptyState icon={SearchX} title="Nenhuma discussão encontrada" description="Tente outro termo ou filtro." />
        ) : (
          <EmptyState
            icon={MessagesSquare}
            title="Nenhuma discussão ainda"
            description="Que tal abrir a primeira conversa deste assunto?"
            action={
              <Button size="sm" onClick={openNewPost}>
                <Plus /> Criar primeiro post
              </Button>
            }
          />
        )
      ) : (
        <Stagger className="space-y-3" key={filter}>
          {posts.map(({ post, author }) => (
            <StaggerItem key={post.id}>
              <article className="group relative flex gap-3 rounded-xl border bg-card p-4 transition-colors hover:border-primary/40 sm:gap-4">
                <UserAvatar user={author} className="size-9 shrink-0" />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">{author?.name ?? "Usuário removido"}</span>
                    <span aria-hidden>·</span>
                    <time dateTime={post.createdAt}>{timeAgo(post.createdAt)}</time>
                    {post.solved && (
                      <Badge className="border-0 bg-success/15 text-success">
                        <CircleCheck /> Resolvido
                      </Badge>
                    )}
                    {isPostClosed(post, now) && (
                      <Badge variant="outline" className="text-muted-foreground">
                        <Lock /> Encerrada
                      </Badge>
                    )}
                  </div>
                  <h3 className="leading-snug font-semibold">
                    <Link
                      href={`/assuntos/${topic.slug}/posts/${post.id}`}
                      className="rounded outline-none group-hover:text-primary after:absolute after:inset-0 after:rounded-xl focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                      {post.title}
                    </Link>
                  </h3>
                  <p className="line-clamp-2 text-sm text-muted-foreground">{post.content}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      {post.tags.map((tag) => (
                        <Badge key={tag} variant="secondary" className="font-mono text-[11px]">
                          #{tag}
                        </Badge>
                      ))}
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className={cn("flex items-center gap-1", post.likes.includes(user.id) && "text-pink-500")}>
                        <Heart className={cn("size-3.5", post.likes.includes(user.id) && "fill-current")} aria-hidden />
                        {likeCount(post)} <span className="sr-only">curtidas</span>
                      </span>
                      <span className="flex items-center gap-1">
                        <MessageCircle className="size-3.5" aria-hidden />
                        {post.replies.length} <span className="sr-only">respostas</span>
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            </StaggerItem>
          ))}
        </Stagger>
      )}

      <NewPostDialog topic={topic} open={dialogOpen} onOpenChange={setDialogOpen} />
    </div>
  )
}
