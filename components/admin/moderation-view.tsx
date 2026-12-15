"use client"

import { CircleCheck, ExternalLink, Flag, ShieldCheck, Trash, TriangleExclamationPoint } from "lucide-react"
import Link from "next/link"
import { useState } from "react"

import { EmptyState } from "@/components/shared/empty-state"
import { Stagger, StaggerItem } from "@/components/shared/motion"
import { PageHeader } from "@/components/shared/page-header"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useAction } from "@/hooks/use-action"
import { useQuery } from "@/hooks/use-query"
import { timeAgo } from "@/lib/dates"
import { REPORT_STATUS_LABEL } from "@/lib/labels"
import type { ReportStatus } from "@/lib/mock/types"
import { moderationService } from "@/lib/services"
import type { ReportDetails } from "@/lib/services/moderation"
import { cn } from "@/lib/utils"

const RESOLVED_CLASS: Record<Exclude<ReportStatus, "pending">, string> = {
  approved: "border-success/40 text-success",
  removed: "border-destructive/40 text-destructive",
  warned: "border-amber-500/40 text-amber-500",
}

export function ModerationView() {
  const { data, isLoading } = useQuery("admin:reports", moderationService.listReports)
  const [tab, setTab] = useState<"pending" | "resolved">("pending")
  const pending = data?.filter((r) => r.report.status === "pending") ?? []
  const resolved = data?.filter((r) => r.report.status !== "pending") ?? []
  const list = tab === "pending" ? pending : resolved

  return (
    <div className="space-y-4">
      <PageHeader title="Moderação" description="Fila de posts e respostas denunciados pela comunidade." />
      <Tabs value={tab} onValueChange={(v) => setTab(v as "pending" | "resolved")}>
        <TabsList>
          <TabsTrigger value="pending">
            Pendentes <span className="ml-1 font-mono text-xs text-muted-foreground">{pending.length}</span>
          </TabsTrigger>
          <TabsTrigger value="resolved">
            Resolvidas <span className="ml-1 font-mono text-xs text-muted-foreground">{resolved.length}</span>
          </TabsTrigger>
        </TabsList>
      </Tabs>
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-44 rounded-xl" />
          ))}
        </div>
      ) : list.length === 0 ? (
        <EmptyState
          icon={tab === "pending" ? ShieldCheck : Flag}
          title={tab === "pending" ? "Fila zerada! 🎉" : "Nenhuma denúncia resolvida ainda"}
          description={tab === "pending" ? "Nenhuma denúncia aguardando análise." : undefined}
        />
      ) : (
        <Stagger key={tab} className="space-y-3">
          {list.map((item) => (
            <StaggerItem key={item.report.id}>
              <ReportCard item={item} />
            </StaggerItem>
          ))}
        </Stagger>
      )}
    </div>
  )
}

function ReportCard({ item }: { item: ReportDetails }) {
  const { report, post, topic, author, reporter, replyContent } = item
  const { run, pending } = useAction()
  const resolve = (action: Exclude<ReportStatus, "pending">, message: string) => run(() => moderationService.resolveReport(report.id, action), { success: message })
  const isPending = report.status === "pending"

  return (
    <Card className={cn("gap-4 px-5", isPending && "ring-destructive/25")}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="border-0 bg-destructive/15 text-destructive">
              <Flag /> {report.reason}
            </Badge>
            <Badge variant="outline">{report.replyId ? "Resposta" : "Post"}</Badge>
            {!isPending && (
              <Badge variant="outline" className={RESOLVED_CLASS[report.status as Exclude<ReportStatus, "pending">]}>
                {REPORT_STATUS_LABEL[report.status]}
              </Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            Denunciado por <span className="font-medium text-foreground">{reporter?.name ?? "—"}</span> · {timeAgo(report.createdAt)}
            {topic && <> · em {topic.name}</>}
          </p>
        </div>
        {post && topic && post.status !== "removed" && (
          <Button variant="ghost" size="sm" asChild>
            <Link href={`/assuntos/${topic.slug}/posts/${post.id}`}>
              <ExternalLink /> Ver no contexto
            </Link>
          </Button>
        )}
      </div>
      <div className="rounded-lg border bg-muted/30 p-3">
        <div className="mb-2 flex items-center gap-2 text-sm">
          <UserAvatar user={author} className="size-6" fallbackClassName="text-[10px]" />
          <span className="font-medium">{author?.name ?? "Usuário removido"}</span>
          {author && author.warnings > 0 && <span className="text-xs text-amber-500">· {author.warnings} advertência(s)</span>}
        </div>
        <p className="text-sm font-medium">{post?.title ?? "Conteúdo não encontrado"}</p>
        <p className="mt-1 line-clamp-3 text-sm text-muted-foreground">{replyContent ?? post?.content}</p>
      </div>
      {report.details && <p className="text-sm text-muted-foreground">“{report.details}”</p>}
      {isPending && (
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" disabled={pending} onClick={() => resolve("approved", "Conteúdo aprovado. Denúncia arquivada.")}>
            <CircleCheck /> Aprovar conteúdo
          </Button>
          <Button size="sm" variant="outline" className="text-amber-600 dark:text-amber-400" disabled={pending} onClick={() => resolve("warned", "Autor advertido e notificado.")}>
            <TriangleExclamationPoint /> Advertir autor
          </Button>
          <Button size="sm" variant="destructive" disabled={pending} onClick={() => resolve("removed", "Conteúdo removido da comunidade.")}>
            <Trash /> Remover
          </Button>
        </div>
      )}
    </Card>
  )
}
