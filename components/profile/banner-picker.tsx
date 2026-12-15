"use client"

import { Check, ImagePlus } from "lucide-react"
import { useRef } from "react"
import { toast } from "sonner"

import { COVER_OPTIONS, CoverArt, isImageSource } from "@/components/shared/cover-art"
import { Button } from "@/components/ui/button"
import { MAX_UPLOAD_BYTES, readFileAsDataUrl, resizeCover } from "@/lib/image"
import { cn } from "@/lib/utils"

export function BannerPicker({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const uploaded = isImageSource(value)

  async function onFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return
    if (!file.type.startsWith("image/")) return toast.error("Escolha um arquivo de imagem.")
    if (file.size > MAX_UPLOAD_BYTES) return toast.error("A imagem deve ter no máximo 5 MB.")
    try {
      onChange(await resizeCover(await readFileAsDataUrl(file)))
    } catch {
      toast.error("Não foi possível processar a imagem.")
    }
  }

  return (
    <div className="space-y-3">
      <div role="radiogroup" aria-label="Capa do perfil" className="grid grid-cols-4 gap-2 sm:grid-cols-8">
        {COVER_OPTIONS.map((option) => {
          const selected = value === option.key
          return (
            <button
              key={option.key}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={option.label}
              title={option.label}
              onClick={() => onChange(option.key)}
              className={cn(
                "relative h-12 overflow-hidden rounded-lg ring-offset-2 ring-offset-background outline-none focus-visible:ring-3 focus-visible:ring-ring",
                selected && "ring-2 ring-primary",
              )}
            >
              <CoverArt value={option.key} pattern={false} className="absolute inset-0" />
              {selected && (
                <span className="absolute inset-0 flex items-center justify-center bg-black/30">
                  <Check className="size-4 text-white" aria-hidden />
                </span>
              )}
            </button>
          )
        })}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()}>
          <ImagePlus /> Enviar imagem de capa
        </Button>
        {uploaded && <span className="text-xs text-success">Imagem personalizada selecionada</span>}
      </div>
      <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={onFile} tabIndex={-1} aria-hidden />
    </div>
  )
}
