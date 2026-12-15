"use client"

import { Ban } from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect } from "react"
import { toast } from "sonner"

import { CheckoutDialog } from "@/components/billing/checkout-dialog"
import { LogoMark } from "@/components/brand/logo"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { Skeleton } from "@/components/ui/skeleton"
import { useCurrentUser } from "@/hooks/use-current-user"
import { useInactivityJob } from "@/hooks/use-inactivity-job"
import { useStoreReady } from "@/hooks/use-store-ready"
import { setSessionCookie } from "@/lib/store/session-cookie"
import { AppHeader } from "./app-header"
import { AppSidebar } from "./app-sidebar"
import { CommandMenu } from "./command-menu"
import { MobileNav } from "./mobile-nav"

/**
 * Authenticated shell: waits for the persisted store, checks the session and
 * renders sidebar + header. Everything inside renders on the client only.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const ready = useStoreReady()
  const user = useCurrentUser()
  const router = useRouter()
  useInactivityJob(ready && Boolean(user))

  useEffect(() => {
    if (!ready) return
    if (!user) {
      setSessionCookie(null)
      router.replace("/login")
      return
    }
    setSessionCookie(user.role)
  }, [ready, user, router])

  useEffect(() => {
    if (!ready) return
    const params = new URLSearchParams(window.location.search)
    if (params.get("acesso") === "negado") {
      toast.error("Acesso restrito", { description: "A área de administração é exclusiva para admins." })
      params.delete("acesso")
      const query = params.toString()
      window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}`)
    }
  }, [ready])

  if (!ready || !user) return <ShellSkeleton />

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="min-w-0">
        <AppHeader />
        {user.status === "suspended" && (
          <div role="alert" className="flex items-center gap-2 border-b border-destructive/30 bg-destructive/10 px-4 py-2 text-sm text-destructive md:px-8">
            <Ban className="size-4" aria-hidden /> Sua conta está suspensa: você pode navegar, mas não pode publicar.
          </div>
        )}
        <main id="conteudo" className="mx-auto w-full max-w-7xl flex-1 px-4 pt-6 pb-28 md:px-8 md:pb-12">
          {children}
        </main>
        <MobileNav />
      </SidebarInset>
      <CommandMenu />
      <CheckoutDialog />
    </SidebarProvider>
  )
}

function ShellSkeleton() {
  return (
    <div className="flex min-h-svh" aria-busy="true" aria-label="Carregando">
      <aside className="hidden w-64 shrink-0 flex-col gap-3 border-r bg-sidebar p-3 md:flex">
        <div className="flex h-10 items-center gap-2">
          <LogoMark />
          <Skeleton className="h-4 w-32" />
        </div>
        {Array.from({ length: 7 }).map((_, i) => (
          <Skeleton key={i} className="h-8 w-full" />
        ))}
      </aside>
      <div className="flex flex-1 flex-col">
        <div className="flex h-16 items-center gap-3 border-b px-4 md:px-6">
          <Skeleton className="h-9 w-full max-w-80" />
          <Skeleton className="ml-auto size-8 rounded-full" />
          <Skeleton className="size-8 rounded-full" />
        </div>
        <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 md:px-8">
          <Skeleton className="h-56 w-full rounded-2xl md:h-72" />
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
