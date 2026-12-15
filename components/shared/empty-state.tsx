import type { LucideIcon } from "lucide-react"

import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { cn } from "@/lib/utils"

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description?: string
  action?: React.ReactNode
  className?: string
}

export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <Empty className={cn("rounded-xl border border-dashed bg-card/40 py-12", className)}>
      <EmptyHeader>
        <EmptyMedia className="relative mb-2">
          <span aria-hidden className="absolute inset-0 -z-10 scale-150 rounded-full bg-primary/20 blur-2xl" />
          <span className="flex size-14 items-center justify-center rounded-2xl border bg-background text-primary shadow-sm">
            <Icon className="size-6" />
          </span>
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        {description && <EmptyDescription>{description}</EmptyDescription>}
      </EmptyHeader>
      {action && <EmptyContent>{action}</EmptyContent>}
    </Empty>
  )
}
