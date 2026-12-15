"use client"

import { ImagePlus, X } from "lucide-react"
import { useId, useRef, useState } from "react"
import { toast } from "sonner"

import { Spinner } from "@/components/ui/spinner"
import { MAX_UPLOAD_BYTES, readFileAsDataUrl, resizeContain } from "@/lib/image"
import { cn } from "@/lib/utils"

/** Upload of example images (resized and stored as data URLs). */
export function ExampleImagesField({ value, onChange, max }: { value: string[]; onChange: (images: string[]) => void; max: number }) {
  const inputId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)

  async function add(files: FileList | null) {
    if (!files?.length) return
    const room = max - value.length
    const selected = Array.from(files).slice(0, room)
    if (files.length > room) toast.warning(`Máximo de ${max} imagens. Só as primeiras ${room} foram adicionadas.`)
    setBusy(true)
    try {
      const images: string[] = []
      for (const file of selected) {
        if (!file.type.startsWith("image/")) {
          toast.error(`${file.name} não é uma imagem.`)
          continue
        }
        if (file.size > MAX_UPLOAD_BYTES) {
          toast.error(`${file.name} passa de 5 MB.`)
          continue
        }
        images.push(await resizeContain(await readFileAsDataUrl(file)))
      }
      onChange([...value, ...images])
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível ler a imagem.")
    } finally {
      setBusy(false)
      if (inputRef.current) inputRef.current.value = ""
    }
  }

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {value.map((src, i) => (
        <div key={i} className="group relative overflow-hidden rounded-lg border">
          {/* eslint-disable-next-line @next/next/no-img-element -- local data URLs */}
          <img src={src} alt={`Imagem de exemplo ${i + 1}`} className="aspect-video w-full object-cover" />
          <button
            type="button"
            onClick={() => onChange(value.filter((_, index) => index !== i))}
            className="absolute top-1 right-1 flex size-6 items-center justify-center rounded-full bg-background/90 text-foreground shadow outline-none hover:bg-destructive hover:text-white focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={`Remover imagem ${i + 1}`}
          >
            <X className="size-3.5" />
          </button>
        </div>
      ))}
      {value.length < max && (
        <label
          htmlFor={inputId}
          className={cn(
            "flex aspect-video cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed text-xs text-muted-foreground transition-colors hover:border-primary hover:text-primary has-focus-visible:ring-2 has-focus-visible:ring-ring",
            busy && "pointer-events-none opacity-60",
          )}
        >
          {busy ? <Spinner /> : <ImagePlus className="size-5" />}
          {busy ? "Processando…" : "Adicionar imagem"}
          <input ref={inputRef} id={inputId} type="file" accept="image/*" multiple className="sr-only" onChange={(e) => add(e.target.files)} />
        </label>
      )}
    </div>
  )
}
