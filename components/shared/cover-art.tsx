import type { CoverKey } from "@/lib/mock/types"
import { cn } from "@/lib/utils"

export const COVER_OPTIONS: Array<{ key: CoverKey; label: string }> = [
  { key: "violet", label: "Violeta" },
  { key: "lime", label: "Terminal limão" },
  { key: "ocean", label: "Oceano" },
  { key: "sunset", label: "Pôr do sol" },
  { key: "pink", label: "Neon rosa" },
  { key: "terminal", label: "Matrix" },
  { key: "aurora", label: "Aurora" },
  { key: "midnight", label: "Meia-noite" },
]

export const isImageSource = (value: string) => /^(https?:|data:|\/)/.test(value)

interface CoverArtProps {
  /** CoverKey (gradient) or image URL / data URL */
  value: string
  alt?: string
  className?: string
  children?: React.ReactNode
  pattern?: boolean
}

/** Renders a gradient cover or an image, with an optional subtle grid pattern. */
export function CoverArt({ value, alt = "", className, children, pattern = true }: CoverArtProps) {
  const image = isImageSource(value)
  return (
    <div className={cn("relative overflow-hidden", !image && `cover-${value}`, className)}>
      {image && (
        // eslint-disable-next-line @next/next/no-img-element -- user uploads/data URLs and arbitrary admin URLs
        <img src={value} alt={alt} className="absolute inset-0 size-full object-cover" />
      )}
      {!image && pattern && (
        <div aria-hidden className="bg-grid absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_at_top_right,black,transparent_70%)]" />
      )}
      {children}
    </div>
  )
}
