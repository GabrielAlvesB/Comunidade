import { ChevronRight } from "lucide-react"
import Link from "next/link"

export function SectionTitle({ title, href, linkLabel = "Ver todos", icon }: { title: string; href?: string; linkLabel?: string; icon?: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-2">
      <h2 className="flex items-center gap-2 text-base font-semibold tracking-tight sm:text-lg">
        {icon}
        {title}
      </h2>
      {href && (
        <Link href={href} className="flex items-center gap-0.5 rounded text-sm text-muted-foreground outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring">
          {linkLabel} <ChevronRight className="size-4" aria-hidden />
        </Link>
      )}
    </div>
  )
}
