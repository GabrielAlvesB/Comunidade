"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { cn } from "@/lib/utils"
import { isActive, MAIN_NAV } from "./nav-items"

const MOBILE_ITEMS = MAIN_NAV.filter((item) => item.short)

/** Bottom tab bar for small screens (the full menu stays available in the sidebar Sheet). */
export function MobileNav() {
  const pathname = usePathname()
  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
    >
      <ul className="grid grid-cols-5">
        {MOBILE_ITEMS.map((item) => {
          const active = isActive(pathname, item.href)
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium text-muted-foreground transition-colors outline-none focus-visible:text-foreground",
                  active && "text-primary",
                )}
              >
                <span className={cn("flex h-7 w-12 items-center justify-center rounded-full transition-colors", active && "bg-primary/15")}>
                  <item.icon className="size-5" aria-hidden />
                </span>
                {item.short}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
