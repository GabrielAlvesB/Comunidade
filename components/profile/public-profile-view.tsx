"use client"

import { ArrowLeft, CircleCheck, Lock, MessagesSquare, Pencil, UserX } from "lucide-react"
import Link from "next/link"
import { useParams } from "next/navigation"

import { PublicCertificates } from "@/components/certificates/certificates-manager"
import { EmptyState } from "@/components/shared/empty-state"
import { FadeIn } from "@/components/shared/motion"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useRequiredUser } from "@/hooks/use-current-user"
import { useQuery } from "@/hooks/use-query"
import { publicTier } from "@/lib/access"
import { formatDate, timeAgo } from "@/lib/dates"
import { postService, userService } from "@/lib/services"
import { ProfileCard } from "./profile-card"
import { ProfileStats } from "./profile-stats"

export function PublicProfileView() {
  const { username } = useParams<{ username: string }>()
  const viewer = useRequiredUser()
  const decoded = decodeURIComponent(username)
  const { data: user, isLoading } = useQuery(`user:${decoded}`, () => userService.getUserByUsername(decoded))
  const { data: posts, isLoading: loadingPosts } = useQuery(`posts:author:${user?.id ?? "none"}`, () =>
    user ? postService.listPostsByAuthor(user.id) : Promise.resolve([]),
  )

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-80 rounded-xl" />
        <Skeleton className="h-48 rounded-xl" />
      </div>
    )
  }

  if (!user) {
    return (
      <EmptyState
        icon={UserX}
        title="Perfil não encontrado"
        description={`Não existe nenhum aluno com o username @${decoded}.`}
        action={
          <Button asChild size="sm">
            <Link href="/ranking">Ver ranking</Link>
          </Button>
        }
      />
    )
  }

  const isOwn = viewer.id === user.id
  if (!user.preferences.publicProfile && !isOwn && viewer.role !== "admin") {
    return <EmptyState icon={Lock} title="Perfil privado" description={`@${user.username} optou por manter o perfil privado.`} />
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="ghost" size="sm" className="-ml-2 text-muted-foreground" onClick={() => window.history.back()}>
          <ArrowLeft /> Voltar
        </Button>
        {isOwn && (
          <Button variant="outline" size="sm" asChild>
            <Link href="/perfil">
              <Pencil /> Editar perfil
            </Link>
          </Button>
        )}
      </div>

      {!user.preferences.publicProfile && (
        <p className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-600 dark:text-amber-400">
          <Lock className="size-4" aria-hidden /> Este perfil é privado. {isOwn ? "Só você" : "Só você e a equipe"} conseguem vê-lo.
        </p>
      )}

      <FadeIn>
        <ProfileCard data={user} size="lg" tier={publicTier(user)} />
      </FadeIn>
      <p className="text-sm text-muted-foreground">
        Membro desde {formatDate(user.joinedAt, "MMMM 'de' yyyy")} · ativo {timeAgo(user.lastActiveAt)}
        {user.role === "admin" && (
          <Badge variant="outline" className="ml-2 border-primary/40 text-primary">
            Equipe Hora de Codar
          </Badge>
        )}
      </p>

      <ProfileStats user={user} />

      <PublicCertificates userId={user.id} ownerName={user.name} />

      <Card className="gap-3 px-5">
        <CardHeader className="px-0">
          <CardTitle className="text-sm">Posts recentes</CardTitle>
        </CardHeader>
        <CardContent className="px-0">
          {loadingPosts ? (
            <div className="space-y-2">
              <Skeleton className="h-14" />
              <Skeleton className="h-14" />
            </div>
          ) : !posts?.length ? (
            <EmptyState icon={MessagesSquare} title="Nenhum post ainda" className="border-0 py-6" />
          ) : (
            <ul className="divide-y">
              {posts.slice(0, 6).map(({ post, topic }) => (
                <li key={post.id}>
                  <Link
                    href={`/assuntos/${topic?.slug}/posts/${post.id}`}
                    className="flex items-center gap-3 rounded-lg py-3 outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{post.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {topic?.name} · {timeAgo(post.createdAt)}
                      </p>
                    </div>
                    {post.solved && <CircleCheck className="size-4 shrink-0 text-success" aria-label="Resolvido" />}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
