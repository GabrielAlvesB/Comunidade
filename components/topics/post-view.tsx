"use client"

import { ArrowLeft, CircleCheck, Code, EllipsisVertical, Flag, Heart, Hourglass, Lock, LockOpen, MessageCircle, SearchX, Send, Share2 } from "lucide-react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"

import { Paywall } from "@/components/billing/paywall"
import { CodeBlock } from "@/components/shared/code-block"
import { EmptyState } from "@/components/shared/empty-state"
import { FadeIn, Stagger, StaggerItem } from "@/components/shared/motion"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Badge } from "@/components/ui/badge"
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Field, FieldLabel } from "@/components/ui/field"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { useRequiredUser } from "@/hooks/use-current-user"
import { useAction } from "@/hooks/use-action"
import { useNow } from "@/hooks/use-now"
import { useQuery } from "@/hooks/use-query"
import { celebrate } from "@/lib/celebrate"
import { timeAgo, timeUntil } from "@/lib/dates"
import { autoCloseAt, INACTIVITY_DAYS, isPostClosed } from "@/lib/inactivity"
import { getLevelInfo } from "@/lib/gamification"
import type { Reply, Topic, User } from "@/lib/mock/types"
import { postService } from "@/lib/services"
import { likeCount, type PostDetails } from "@/lib/services/posts"
import { cn } from "@/lib/utils"
import { CODE_LANGUAGES } from "./code-fields"
import { ReportDialog } from "./report-dialog"

export function PostView() {
  const { postId } = useParams<{ slug: string; postId: string }>()
  const { data, isLoading } = useQuery(`post:${postId}`, () => postService.getPost(postId))

  if (isLoading) return <PostSkeleton />
  if (!data || data.post.status === "removed") {
    return (
      <EmptyState
        icon={SearchX}
        title={data?.post.status === "removed" ? "Este post foi removido pela moderação" : "Post não encontrado"}
        description="Ele pode ter sido removido ou o link está incorreto."
        action={
          <Button asChild size="sm">
            <Link href={data ? `/assuntos/${data.topic.slug}` : "/assuntos"}>Voltar</Link>
          </Button>
        }
      />
    )
  }

  if (data.locked) return <LockedPost details={data} />
  return <PostContent details={data} />
}

/** Teaser of a post in a paid topic: title + first lines, then the paywall. */
function LockedPost({ details }: { details: PostDetails }) {
  const { post, topic, author } = details
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Button variant="ghost" size="sm" asChild className="-ml-2 text-muted-foreground">
        <Link href={`/assuntos/${topic.slug}`}>
          <ArrowLeft /> {topic.name}
        </Link>
      </Button>
      <article className="space-y-3">
        <h1 className="text-2xl font-semibold tracking-tight text-balance">{post.title}</h1>
        <p className="text-sm text-muted-foreground">
          por {author?.name ?? "Usuário"} · {timeAgo(post.createdAt)} · respostas disponíveis para assinantes
        </p>
        <div className="relative">
          <p className="text-muted-foreground">{post.content}…</p>
          <div className="absolute inset-x-0 bottom-0 h-12 bg-linear-to-t from-background to-transparent" />
        </div>
      </article>
      <Paywall kind="topic" item={topic} title="Continue lendo com uma assinatura" />
    </div>
  )
}

function PostContent({ details }: { details: PostDetails }) {
  const { post, topic, author, replies } = details
  const user = useRequiredUser()
  const [report, setReport] = useState<{ replyId: string | null } | null>(null)
  const now = useNow()
  const { run, pending } = useAction()
  const liked = post.likes.includes(user.id)
  const canModerate = user.role === "admin" || topic.moderatorIds.includes(user.id)
  const canMarkBest = post.authorId === user.id || canModerate
  const closed = isPostClosed(post, now)
  const closesAt = autoCloseAt(post)
  const closingSoon = !closed && closesAt - now < 24 * 60 * 60 * 1000

  const sortedReplies = [...replies].sort((a, b) => {
    if (a.reply.id === post.bestReplyId) return -1
    if (b.reply.id === post.bestReplyId) return 1
    return +new Date(a.reply.createdAt) - +new Date(b.reply.createdAt)
  })

  async function share() {
    try {
      await navigator.clipboard.writeText(window.location.href)
      toast.success("Link copiado!")
    } catch {
      toast.error("Não foi possível copiar o link.")
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="space-y-3">
        <Button variant="ghost" size="sm" asChild className="-ml-2 text-muted-foreground">
          <Link href={`/assuntos/${topic.slug}`}>
            <ArrowLeft /> {topic.name}
          </Link>
        </Button>
        <Breadcrumb className="hidden sm:block">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href="/assuntos">Assuntos</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href={`/assuntos/${topic.slug}`}>{topic.name}</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage className="max-w-60 truncate">{post.title}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      <FadeIn>
        <Card className="gap-5 px-5 sm:px-6">
          <div className="flex items-start justify-between gap-3">
            <AuthorLine user={author} date={post.createdAt} />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label="Mais opções do post">
                  <EllipsisVertical />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={share}>
                  <Share2 /> Copiar link
                </DropdownMenuItem>
                {canModerate && (
                  <DropdownMenuItem
                    disabled={pending}
                    onSelect={() => run(() => postService.setPostClosed(post.id, !closed), { success: closed ? "Discussão reaberta. A contagem de 3 dias recomeçou." : "Discussão encerrada." })}
                  >
                    {closed ? <LockOpen /> : <Lock />} {closed ? "Reabrir discussão" : "Encerrar discussão"}
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem variant="destructive" onSelect={() => setReport({ replyId: null })}>
                  <Flag /> Denunciar
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              {post.solved && (
                <Badge className="border-0 bg-success/15 text-success">
                  <CircleCheck /> Resolvido
                </Badge>
              )}
              {closed && (
                <Badge variant="outline" className="text-muted-foreground">
                  <Lock /> Encerrada
                </Badge>
              )}
              {post.tags.map((tag) => (
                <Badge key={tag} variant="secondary" className="font-mono text-[11px]">
                  #{tag}
                </Badge>
              ))}
            </div>
            <h1 className="text-xl leading-snug font-semibold tracking-tight sm:text-2xl">{post.title}</h1>
            <p className="text-sm leading-relaxed whitespace-pre-wrap text-foreground/90 sm:text-base">{post.content}</p>
            {post.code && <CodeBlock code={post.code} />}
          </div>
          <div className="flex items-center gap-2 border-t pt-4">
            <LikeButton liked={liked} count={likeCount(post)} onToggle={() => postService.togglePostLike(post.id)} label="post" />
            <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <MessageCircle className="size-4" aria-hidden /> {replies.length} {replies.length === 1 ? "resposta" : "respostas"}
            </span>
          </div>
        </Card>
      </FadeIn>

      <section aria-labelledby="replies-title" className="space-y-3">
        <h2 id="replies-title" className="text-base font-semibold">
          {replies.length ? `${replies.length} ${replies.length === 1 ? "resposta" : "respostas"}` : "Respostas"}
        </h2>
        {replies.length === 0 ? (
          <EmptyState
            icon={MessageCircle}
            title={closed ? "Esta discussão foi encerrada sem respostas" : "Nenhuma resposta ainda"}
            description={closed ? post.closedReason === "moderator" ? "Encerrada pela moderação." : `Ficou sem interação por mais de ${INACTIVITY_DAYS} dias.` : "Seja a primeira pessoa a ajudar! Responder vale XP."}
          />
        ) : (
          <Stagger className="space-y-3">
            {sortedReplies.map(({ reply, author: replyAuthor }) => (
              <StaggerItem key={reply.id}>
                <ReplyCard
                  postId={post.id}
                  reply={reply}
                  author={replyAuthor}
                  isBest={post.bestReplyId === reply.id}
                  canMarkBest={canMarkBest}
                  userId={user.id}
                  onReport={() => setReport({ replyId: reply.id })}
                />
              </StaggerItem>
            ))}
          </Stagger>
        )}
      </section>

      {closed ? (
        <div role="status" className="flex items-start gap-3 rounded-xl border border-dashed bg-muted/30 p-4">
          <Lock className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
          <div className="space-y-1 text-sm">
            <p className="font-medium">
              {post.closedReason === "moderator" ? "Discussão encerrada pela moderação" : `Discussão encerrada automaticamente após ${INACTIVITY_DAYS} dias sem interação`}
            </p>
            <p className="text-muted-foreground">
              {post.closedAt ? `Encerrada ${timeAgo(post.closedAt)}. ` : ""}Novas respostas estão desativadas. Quer continuar o assunto? Abra um novo post e cite este.
            </p>
          </div>
        </div>
      ) : (
        <>
          <p className={cn("flex items-center gap-1.5 text-xs text-muted-foreground", closingSoon && "text-amber-600 dark:text-amber-400")}>
            <Hourglass className="size-3.5" aria-hidden />
            Sem novas interações, esta discussão será encerrada automaticamente {timeUntil(closesAt)}. Cada resposta ou curtida reinicia a contagem.
          </p>
          <ReplyForm topic={topic} postId={post.id} />
        </>
      )}

      <ReportDialog postId={post.id} replyId={report?.replyId ?? null} open={report !== null} onOpenChange={(open) => !open && setReport(null)} />
    </div>
  )
}

function AuthorLine({ user, date }: { user: User | undefined; date: string }) {
  return (
    <div className="flex items-center gap-3">
      <UserAvatar user={user} className="size-10" />
      <div className="min-w-0">
        {user ? (
          <Link href={`/u/${user.username}`} className="rounded text-sm font-medium outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring">
            {user.name}
          </Link>
        ) : (
          <span className="text-sm font-medium">Usuário removido</span>
        )}
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          {user && <span className="font-mono">Nv. {getLevelInfo(user.xp).level}</span>}
          <span aria-hidden>·</span>
          <time dateTime={date}>{timeAgo(date)}</time>
        </p>
      </div>
    </div>
  )
}

function LikeButton({ liked, count, onToggle, label }: { liked: boolean; count: number; onToggle: () => Promise<void>; label: string }) {
  const { run, pending } = useAction()
  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={pending}
      onClick={() => run(onToggle)}
      aria-pressed={liked}
      aria-label={`${liked ? "Descurtir" : "Curtir"} ${label} (${count} curtidas)`}
      className={cn(liked && "text-pink-500 hover:text-pink-500")}
    >
      <Heart className={cn("transition-transform", liked && "scale-110 fill-current")} /> {count}
    </Button>
  )
}

function ReplyCard({
  postId,
  reply,
  author,
  isBest,
  canMarkBest,
  userId,
  onReport,
}: {
  postId: string
  reply: Reply
  author: User | undefined
  isBest: boolean
  canMarkBest: boolean
  userId: string
  onReport: () => void
}) {
  const { run, pending } = useAction()
  return (
    <Card className={cn("gap-3 px-5", isBest && "bg-success/5 ring-2 ring-success/50")}>
      <div className="flex items-start justify-between gap-2">
        <AuthorLine user={author} date={reply.createdAt} />
        {isBest && (
          <Badge className="border-0 bg-success text-white">
            <CircleCheck /> Melhor resposta
          </Badge>
        )}
      </div>
      <p className="text-sm leading-relaxed whitespace-pre-wrap">{reply.content}</p>
      {reply.code && <CodeBlock code={reply.code} />}
      <div className="flex flex-wrap items-center gap-1">
        <LikeButton liked={reply.likes.includes(userId)} count={reply.likes.length} onToggle={() => postService.toggleReplyLike(postId, reply.id)} label="resposta" />
        {canMarkBest && (
          <Button
            variant="ghost"
            size="sm"
            disabled={pending}
            className={cn(isBest ? "text-success" : "text-muted-foreground")}
            onClick={() =>
              run(() => postService.markBestReply(postId, reply.id), {
                success: isBest ? "Marcação de melhor resposta removida." : "Melhor resposta marcada! ✅ Post resolvido.",
              })
            }
          >
            {pending ? <Spinner /> : <CircleCheck />} {isBest ? "Desmarcar" : "Marcar como melhor resposta"}
          </Button>
        )}
        <Button variant="ghost" size="sm" className="ml-auto text-muted-foreground" onClick={onReport} aria-label="Denunciar resposta">
          <Flag />
        </Button>
      </div>
    </Card>
  )
}

function ReplyForm({ topic, postId }: { topic: Topic; postId: string }) {
  const user = useRequiredUser()
  const { run, pending } = useAction()
  const [content, setContent] = useState("")
  const [showCode, setShowCode] = useState(false)
  const [language, setLanguage] = useState("tsx")
  const [code, setCode] = useState("")
  const [error, setError] = useState<string | null>(null)
  const canReply = topic.status !== "archived" && (topic.memberIds.includes(user.id) || user.role === "admin")

  if (!canReply) {
    return (
      <Card className="items-center gap-2 px-5 text-center">
        <p className="text-sm font-medium">{topic.status === "archived" ? "Este assunto está arquivado." : "Quer responder?"}</p>
        <p className="text-sm text-muted-foreground">
          {topic.status === "archived" ? "As discussões estão em modo somente leitura." : "Entre no assunto para participar da discussão."}
        </p>
        {topic.status !== "archived" && (
          <Button asChild size="sm" variant="outline" className="mt-1">
            <Link href={`/assuntos/${topic.slug}`}>Ir para {topic.name}</Link>
          </Button>
        )}
      </Card>
    )
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (content.trim().length < 5) {
      setError("Sua resposta precisa ter pelo menos 5 caracteres.")
      return
    }
    setError(null)
    const reward = await run(() => postService.createReply(postId, content.trim(), showCode && code.trim() ? { language, code } : undefined), {
      success: "Resposta publicada!",
    })
    if (reward) {
      celebrate(reward)
      setContent("")
      setCode("")
      setShowCode(false)
    }
  }

  return (
    <Card className="px-5">
      <form onSubmit={submit} className="space-y-3" noValidate>
        <Field data-invalid={Boolean(error)}>
          <FieldLabel htmlFor="reply-content" className="flex items-center gap-2">
            <UserAvatar user={user} className="size-6" fallbackClassName="text-[10px]" /> Sua resposta
          </FieldLabel>
          <Textarea
            id="reply-content"
            rows={4}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Compartilhe sua solução ou experiência..."
            aria-invalid={Boolean(error)}
            aria-describedby={error ? "reply-error" : undefined}
          />
          {error && (
            <p id="reply-error" role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </Field>
        {showCode && (
          <div className="space-y-2 rounded-lg border bg-muted/30 p-3">
            <Select value={language} onValueChange={setLanguage}>
              <SelectTrigger className="w-48" aria-label="Linguagem do código">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CODE_LANGUAGES.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Textarea
              rows={5}
              spellCheck={false}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="bg-background font-mono text-[13px]"
              placeholder="// cole o código aqui"
              aria-label="Código"
            />
          </div>
        )}
        <div className="flex items-center justify-between gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={() => setShowCode((v) => !v)} aria-pressed={showCode}>
            <Code /> {showCode ? "Remover código" : "Adicionar código"}
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? <Spinner /> : <Send />} Responder
          </Button>
        </div>
      </form>
    </Card>
  )
}

function PostSkeleton() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Skeleton className="h-8 w-40" />
      <Skeleton className="h-72 rounded-xl" />
      <Skeleton className="h-6 w-32" />
      <Skeleton className="h-32 rounded-xl" />
      <Skeleton className="h-32 rounded-xl" />
    </div>
  )
}
