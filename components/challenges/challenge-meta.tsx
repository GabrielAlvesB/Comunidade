import { CircleCheck, Clock, Hourglass, Play } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { DIFFICULTY_LABEL } from "@/lib/labels"
import type { Difficulty } from "@/lib/mock/types"
import type { ChallengeStatus } from "@/lib/services/challenges"
import { cn } from "@/lib/utils"

const DIFFICULTY_CLASS: Record<Difficulty, string> = {
  facil: "bg-lime/15 text-lime border-lime/30",
  medio: "bg-amber-500/15 text-amber-500 border-amber-500/30",
  dificil: "bg-red-500/15 text-red-500 border-red-500/30",
}

export function DifficultyBadge({ difficulty }: { difficulty: Difficulty }) {
  return (
    <Badge variant="outline" className={cn("font-mono", DIFFICULTY_CLASS[difficulty])}>
      {DIFFICULTY_LABEL[difficulty]}
    </Badge>
  )
}

const STATUS: Record<ChallengeStatus, { label: string; icon: typeof Clock; className: string }> = {
  disponivel: { label: "Disponível", icon: Play, className: "bg-primary/15 text-primary" },
  "em-andamento": { label: "Em andamento", icon: Hourglass, className: "bg-sky-500/15 text-sky-500" },
  concluido: { label: "Concluído", icon: CircleCheck, className: "bg-success/15 text-success" },
  encerrado: { label: "Encerrado", icon: Clock, className: "bg-muted text-muted-foreground" },
}

export function ChallengeStatusBadge({ status }: { status: ChallengeStatus }) {
  const { label, icon: Icon, className } = STATUS[status]
  return (
    <Badge className={cn("border-0", className)}>
      <Icon /> {label}
    </Badge>
  )
}
