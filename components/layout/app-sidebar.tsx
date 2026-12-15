"use client"

import { Flame, LockKeyhole, Sparkles } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useShallow } from "zustand/react/shallow"

import { Logo } from "@/components/brand/logo"
import { DynamicIcon } from "@/components/shared/dynamic-icon"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { useTier } from "@/hooks/use-access"
import { useRequiredUser } from "@/hooks/use-current-user"
import { useNow } from "@/hooks/use-now"
import { canAccessVipArea } from "@/lib/access"
import { useDb } from "@/lib/store/db-store"
import { isActive, navFor } from "./nav-items"

export function AppSidebar() {
  const pathname = usePathname()
  const user = useRequiredUser()
  const { setOpenMobile } = useSidebar()
  const myTopics = useDb(useShallow((s) => s.topics.filter((t) => t.memberIds.includes(user.id) && t.status !== "archived")))
  const pendingReports = useDb((s) => s.reports.filter((r) => r.status === "pending").length)

  const tier = useTier()
  const now = useNow()
  const vipLocked = !canAccessVipArea(user, now)
  const items = navFor(tier, user.role === "admin")
  const closeMobile = () => setOpenMobile(false)

  return (
    <Sidebar collapsible="icon" variant="sidebar">
      <SidebarHeader className="h-16 justify-center border-b border-sidebar-border px-3 group-data-[collapsible=icon]:px-2">
        <Logo className="group-data-[collapsible=icon]:[&>span:last-child]:hidden" />
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navegação</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton asChild isActive={isActive(pathname, item.href)} tooltip={item.title}>
                    <Link href={item.href} onClick={closeMobile}>
                      <item.icon />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                  {item.href === "/admin" && pendingReports > 0 && (
                    <SidebarMenuBadge className="rounded-full bg-destructive/15 text-destructive">{pendingReports}</SidebarMenuBadge>
                  )}
                  {item.href === "/vip" && vipLocked && (
                    <SidebarMenuBadge aria-label="Exclusivo VIP e Elite">
                      <LockKeyhole className="size-3.5 text-muted-foreground" />
                    </SidebarMenuBadge>
                  )}
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {myTopics.length > 0 && (
          <SidebarGroup className="group-data-[collapsible=icon]:hidden">
            <SidebarGroupLabel>Meus assuntos</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {myTopics.slice(0, 6).map((topic) => (
                  <SidebarMenuItem key={topic.id}>
                    <SidebarMenuButton asChild size="sm" isActive={pathname.startsWith(`/assuntos/${topic.slug}`)}>
                      <Link href={`/assuntos/${topic.slug}`} onClick={closeMobile}>
                        <DynamicIcon name={topic.icon} />
                        <span>{topic.name}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      <SidebarFooter className="group-data-[collapsible=icon]:hidden">
        <div className="relative overflow-hidden rounded-xl border border-sidebar-border bg-gradient-to-br from-primary/20 via-transparent to-lime/10 p-3">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Flame className="size-4 text-orange-400" aria-hidden />
            {user.streak} dias de streak
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Estude hoje para manter sua sequência!</p>
          <Link
            href="/desafios"
            onClick={closeMobile}
            className="mt-2 inline-flex items-center gap-1 rounded font-mono text-xs text-lime hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <Sparkles className="size-3" aria-hidden /> desafio da semana →
          </Link>
        </div>
      </SidebarFooter>
    </Sidebar>
  )
}
