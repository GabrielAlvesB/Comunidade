import Link from "next/link"

import { cn } from "@/lib/utils"

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "relative flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary font-mono text-sm font-bold text-primary-foreground shadow-[0_0_24px_-6px_var(--primary)]",
        className,
      )}
    >
      {"</>"}
      <span className="absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full border-2 border-sidebar bg-lime" />
    </span>
  )
}

export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <Link href="/" className={cn("group flex items-center gap-2.5 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50", className)}>
      <LogoMark />
      {!compact && (
        <span className="font-mono text-sm font-semibold tracking-tight">
          <span className="text-muted-foreground">{"<"}</span>
          <span className="text-foreground">Hora</span>
          <span className="text-primary">De</span>
          <span className="text-foreground">Codar</span>
          <span className="text-muted-foreground"> {"/>"}</span>
        </span>
      )}
    </Link>
  )
}
