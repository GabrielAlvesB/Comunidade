"use client"

import { Check, Lock, LockKeyhole, LogOut, Plus, Ticket } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { useRequiredUser } from "@/hooks/use-current-user"
import { useAccess } from "@/hooks/use-access"
import { useAction } from "@/hooks/use-action"
import { PLAN_NAME } from "@/lib/access"
import { celebrate } from "@/lib/celebrate"
import { useUi } from "@/lib/store/ui-store"
import type { PaidTier, Topic } from "@/lib/mock/types"
import { topicService } from "@/lib/services"
import { cn } from "@/lib/utils"

interface JoinTopicButtonProps {
  topic: Topic
  size?: "sm" | "default" | "lg"
  className?: string
}

export function JoinTopicButton({ topic, size = "sm", className }: JoinTopicButtonProps) {
  const user = useRequiredUser()
  const { run, pending } = useAction()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const isMember = topic.memberIds.includes(user.id)
  const access = useAccess("topic", topic)
  const openCheckout = useUi((s) => s.openCheckout)

  async function join() {
    const reward = await run(() => topicService.joinTopic(topic.id))
    if (reward) {
      toast.success(`Você entrou em ${topic.name}! 🎉`, { description: "Agora você pode participar das discussões." })
      celebrate(reward)
    }
  }

  async function leave() {
    await run(() => topicService.leaveTopic(topic.id), { success: `Você saiu de ${topic.name}.` })
  }

  if (isMember) {
    return (
      <>
        <Button
          size={size}
          variant="outline"
          className={cn("group/leave", className)}
          disabled={pending}
          onClick={() => setConfirmOpen(true)}
          aria-label={`Sair de ${topic.name}`}
        >
          {pending ? (
            <Spinner />
          ) : (
            <>
              <Check className="text-success group-hover/leave:hidden" />
              <LogOut className="hidden text-destructive group-hover/leave:block" />
            </>
          )}
          <span className="group-hover/leave:hidden">Participando</span>
          <span className="hidden group-hover/leave:inline">Sair</span>
        </Button>
        <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Sair de {topic.name}?</AlertDialogTitle>
              <AlertDialogDescription>
                Você deixará de receber notificações deste assunto e não poderá publicar até entrar novamente.
                {topic.status === "closed" && " Atenção: as inscrições estão fechadas, então você não conseguirá voltar por enquanto."}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={leave}>
                Sair do assunto
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </>
    )
  }

  if (topic.status === "open" && !access.allowed && access.purchaseOnly) {
    return (
      <Button
        size={size}
        className={cn("bg-linear-to-r from-lime-500 to-emerald-500 text-black hover:opacity-90", className)}
        onClick={() => openCheckout({ type: "item", kind: "topic", itemId: topic.id })}
        aria-label={`Garantir acesso a ${topic.name} (pago avulso)`}
      >
        <Ticket /> Garantir acesso
      </Button>
    )
  }

  if (topic.status === "open" && !access.allowed && access.required !== "free") {
    return (
      <Button
        size={size}
        className={cn("bg-linear-to-r from-violet-600 to-fuchsia-500 text-white hover:opacity-90", className)}
        onClick={() =>
          access.price != null
            ? openCheckout({ type: "item", kind: "topic", itemId: topic.id })
            : openCheckout({ type: "plan", tier: access.required as PaidTier, cycle: "monthly" })
        }
        aria-label={`Desbloquear ${topic.name} (plano ${PLAN_NAME[access.required]})`}
      >
        <LockKeyhole /> Desbloquear
      </Button>
    )
  }

  if (topic.status !== "open") {
    return (
      <Button size={size} variant="secondary" disabled className={className}>
        <Lock /> {topic.status === "archived" ? "Arquivado" : "Inscrições fechadas"}
      </Button>
    )
  }

  return (
    <Button size={size} className={className} disabled={pending} onClick={join} aria-label={`Entrar em ${topic.name}`}>
      {pending ? <Spinner /> : <Plus />} Entrar
    </Button>
  )
}
