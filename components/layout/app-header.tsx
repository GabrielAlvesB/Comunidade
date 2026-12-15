"use client"

import { Search } from "lucide-react"

import { UpgradeButton } from "@/components/billing/upgrade-button"
import { Button } from "@/components/ui/button"
import { Kbd, KbdGroup } from "@/components/ui/kbd"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { useUi } from "@/lib/store/ui-store"
import { NotificationsPopover } from "./notifications-popover"
import { ThemeToggle } from "./theme-toggle"
import { UserMenu } from "./user-menu"
import { XpProgress } from "./xp-progress"

export function AppHeader() {
  const setCommandOpen = useUi((s) => s.setCommandOpen)

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-2 border-b bg-background/80 px-3 backdrop-blur-xl supports-[backdrop-filter]:bg-background/60 md:px-6">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="mx-1 hidden h-5 data-[orientation=vertical]:h-5 md:block" />

      <Button
        variant="outline"
        onClick={() => setCommandOpen(true)}
        className="h-9 flex-1 justify-start gap-2 bg-muted/40 px-3 text-muted-foreground sm:max-w-sm md:flex-none md:w-72 lg:w-80"
        aria-label="Abrir busca global (Ctrl+K)"
      >
        <Search className="size-4" />
        <span className="truncate text-sm font-normal">Buscar...</span>
        <KbdGroup className="ml-auto hidden sm:inline-flex">
          <Kbd>Ctrl</Kbd>
          <Kbd>K</Kbd>
        </KbdGroup>
      </Button>

      <div className="ml-auto flex items-center gap-1 sm:gap-2">
        <UpgradeButton />
        <XpProgress />
        <NotificationsPopover />
        <ThemeToggle />
        <UserMenu />
      </div>
    </header>
  )
}
