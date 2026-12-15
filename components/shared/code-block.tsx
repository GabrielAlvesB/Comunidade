"use client"

import { Check, Copy } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import type { CodeBlock as CodeBlockType } from "@/lib/mock/types"
import { cn } from "@/lib/utils"

export function CodeBlock({ code, className }: { code: CodeBlockType; className?: string }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(code.code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      toast.error("Não foi possível copiar o código.")
    }
  }

  return (
    <div className={cn("overflow-hidden rounded-xl border bg-[oklch(0.17_0.02_285)] text-[oklch(0.93_0.01_290)]", className)}>
      <div className="flex items-center justify-between border-b border-white/10 px-3 py-1.5">
        <div className="flex items-center gap-2">
          <span aria-hidden className="flex gap-1.5">
            <span className="size-2.5 rounded-full bg-red-400/80" />
            <span className="size-2.5 rounded-full bg-amber-300/80" />
            <span className="size-2.5 rounded-full bg-lime-400/80" />
          </span>
          <span className="font-mono text-xs text-white/60">{code.language}</span>
        </div>
        <Button
          variant="ghost"
          size="icon-xs"
          onClick={copy}
          className="text-white/70 hover:bg-white/10 hover:text-white"
          aria-label={copied ? "Código copiado" : "Copiar código"}
        >
          {copied ? <Check /> : <Copy />}
        </Button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-relaxed">
        <code>{code.code}</code>
      </pre>
    </div>
  )
}
