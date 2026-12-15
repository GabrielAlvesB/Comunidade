import { Award, CalendarDays, Gem, House, MessagesSquare, Shield, Sparkles, Swords, Trophy, UserRound, type LucideIcon } from "lucide-react"

import type { PlanTier } from "@/lib/mock/types"

export interface NavItem {
  title: string
  href: string
  icon: LucideIcon
  /** short label for the mobile bottom bar */
  short?: string
}

export const MAIN_NAV: NavItem[] = [
  { title: "Home", href: "/", icon: House, short: "Home" },
  { title: "Assuntos", href: "/assuntos", icon: MessagesSquare, short: "Assuntos" },
  { title: "Desafios", href: "/desafios", icon: Swords, short: "Desafios" },
  { title: "Ranking", href: "/ranking", icon: Trophy, short: "Ranking" },
  { title: "Eventos", href: "/eventos", icon: CalendarDays },
  { title: "Área VIP", href: "/vip", icon: Gem },
  { title: "Conquistas", href: "/conquistas", icon: Award },
  { title: "Perfil", href: "/perfil", icon: UserRound, short: "Perfil" },
  { title: "Planos", href: "/planos", icon: Sparkles },
]

export const ADMIN_NAV_ITEM: NavItem = { title: "Administração", href: "/admin", icon: Shield }

/**
 * Navigation for the signed-in user. Subscribers (and admins) don't see the
 * "Planos" link: once subscribed, plan changes only happen through admin promotions (VIP area banners).
 */
export function navFor(tier: PlanTier, isAdmin: boolean): NavItem[] {
  const items = MAIN_NAV.filter((item) => item.href !== "/planos" || tier === "free")
  return isAdmin ? [...items, ADMIN_NAV_ITEM] : items
}

export function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/"
  return pathname === href || pathname.startsWith(`${href}/`)
}
