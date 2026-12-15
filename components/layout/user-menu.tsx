"use client"

import { Award, CreditCard, ExternalLink, GraduationCap, LogOut, RefreshCcw, Repeat, Shield, UserRound } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"

import { PlanBadge } from "@/components/billing/plan-badge"
import { UserAvatar } from "@/components/shared/user-avatar"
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useTier } from "@/hooks/use-access"
import { useRequiredUser } from "@/hooks/use-current-user"
import type { Role } from "@/lib/mock/types"
import { authService } from "@/lib/services"
import { useDb } from "@/lib/store/db-store"

export function UserMenu() {
  const user = useRequiredUser()
  const tier = useTier()
  const router = useRouter()
  const [confirmReset, setConfirmReset] = useState(false)

  async function changeRole(role: string) {
    if (role === user.role) return
    const next = await authService.switchRole(role as Role)
    toast.success(`Agora você está como ${role === "admin" ? "Admin" : "Aluno"}`, { description: `Conta de demonstração: ${next.name}` })
    router.push(role === "admin" ? "/admin" : "/")
  }

  async function logout() {
    await authService.logout()
    // Full navigation so the proxy sees the cleared session cookie.
    window.location.replace("/login")
  }

  function resetDemo() {
    useDb.getState().reset()
    toast.success("Dados da demo restaurados")
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-10 gap-2 rounded-full px-1 sm:pr-2" aria-label="Abrir menu do usuário">
            <UserAvatar user={user} className="size-8" />
            <span className="hidden max-w-28 truncate text-sm font-medium xl:inline">{user.name.split(" ")[0]}</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuLabel className="flex items-center gap-3 py-2 font-normal">
            <UserAvatar user={user} className="size-9" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">{user.name}</p>
              <p className="truncate font-mono text-xs text-muted-foreground">@{user.username}</p>
            </div>
            <PlanBadge tier={tier} showFree className="ml-auto shrink-0" />
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem asChild>
              <Link href="/perfil">
                <UserRound /> Meu perfil
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href={`/u/${user.username}`}>
                <ExternalLink /> Ver perfil público
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/assinatura">
                <CreditCard /> Minha assinatura
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/conquistas">
                <Award /> Conquistas
              </Link>
            </DropdownMenuItem>
            {user.role === "admin" && (
              <DropdownMenuItem asChild>
                <Link href="/admin">
                  <Shield /> Administração
                </Link>
              </DropdownMenuItem>
            )}
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <Repeat /> Alternar papel (demo)
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="w-44">
              <DropdownMenuRadioGroup value={user.role} onValueChange={changeRole}>
                <DropdownMenuRadioItem value="student">
                  <GraduationCap /> Aluno
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="admin">
                  <Shield /> Admin
                </DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          <DropdownMenuItem onSelect={() => setConfirmReset(true)}>
            <RefreshCcw /> Restaurar dados da demo
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={logout}>
            <LogOut /> Sair
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={confirmReset} onOpenChange={setConfirmReset}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Restaurar dados da demo?</AlertDialogTitle>
            <AlertDialogDescription>
              Todas as alterações feitas (perfil, assuntos, posts, edições do admin) serão descartadas e os dados fake originais serão recriados.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={resetDemo}>Restaurar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
