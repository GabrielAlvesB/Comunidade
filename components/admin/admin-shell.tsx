"use client"

import { CalendarCog, Crown, Flag, Gem, Image, LayoutDashboard, Megaphone, MessagesSquare, ScrollText, ShieldAlert, Users } from "lucide-react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useEffect } from "react"

import { EmptyState } from "@/components/shared/empty-state"
import { Button } from "@/components/ui/button"
import { useRequiredUser } from "@/hooks/use-current-user"
import { useDb } from "@/lib/store/db-store"
import { cn } from "@/lib/utils"

const ADMIN_NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/monetizacao", label: "Monetização", icon: Gem },
  { href: "/admin/area-vip", label: "Área VIP", icon: Crown },
  { href: "/admin/usuarios", label: "Usuários", icon: Users },
  { href: "/admin/banners", label: "Banners e promoções", icon: Image },
  { href: "/admin/assuntos", label: "Assuntos", icon: MessagesSquare },
  { href: "/admin/moderacao", label: "Moderação", icon: Flag },
  { href: "/admin/desafios-eventos", label: "Desafios e eventos", icon: CalendarCog },
  { href: "/admin/comunicados", label: "Comunicados", icon: Megaphone },
  { href: "/admin/auditoria", label: "Auditoria", icon: ScrollText },
]

/** Client-side guard + sub-navigation for /admin (proxy.ts already blocks non-admins). */
export function AdminShell({ children }: { children: React.ReactNode }) {
  const user = useRequiredUser()
  const pathname = usePathname()
  const router = useRouter()
  const pending = useDb((s) => s.reports.filter((r) => r.status === "pending").length)
  const isAdmin = user.role === "admin"

  useEffect(() => {
    if (!isAdmin) router.replace("/?acesso=negado")
  }, [isAdmin, router])

  if (!isAdmin) {
    return (
      <EmptyState
        icon={ShieldAlert}
        title="Acesso restrito"
        description="Esta área é exclusiva para administradores."
        action={
          <Button asChild size="sm">
            <Link href="/">Voltar para a Home</Link>
          </Button>
        }
      />
    )
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <p className="font-mono text-xs font-medium tracking-wider text-primary uppercase">{"// administração"}</p>
        <nav aria-label="Administração" className="scrollbar-none -mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
          <ul className="flex w-max gap-1 border-b">
            {ADMIN_NAV.map((item) => {
              const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href)
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "-mb-px flex items-center gap-2 border-b-2 border-transparent px-3 py-2.5 text-sm whitespace-nowrap text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
                      active && "border-primary font-medium text-foreground",
                    )}
                  >
                    <item.icon className="size-4" aria-hidden />
                    {item.label}
                    {item.href === "/admin/moderacao" && pending > 0 && (
                      <span className="rounded-full bg-destructive/15 px-1.5 font-mono text-[11px] text-destructive">{pending}</span>
                    )}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
      </div>
      {children}
    </div>
  )
}
