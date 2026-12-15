"use client"

import { Camera, ImagePlus, Trash, ZoomIn } from "lucide-react"
import { useCallback, useRef, useState } from "react"
import Cropper, { type Area } from "react-easy-crop"
import { toast } from "sonner"

import { UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Slider } from "@/components/ui/slider"
import { Spinner } from "@/components/ui/spinner"
import { cropToDataUrl, MAX_UPLOAD_BYTES, readFileAsDataUrl } from "@/lib/image"

interface AvatarUploaderProps {
  value: string | null
  name: string
  onChange: (value: string | null) => void
}

/** Profile photo: upload → circular crop (react-easy-crop) → base64 JPEG. */
export function AvatarUploader({ value, name, onChange }: AvatarUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [source, setSource] = useState<string | null>(null)
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [area, setArea] = useState<Area | null>(null)
  const [saving, setSaving] = useState(false)

  const onCropComplete = useCallback((_: Area, pixels: Area) => setArea(pixels), [])

  async function onFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return
    if (!file.type.startsWith("image/")) return toast.error("Escolha um arquivo de imagem (JPG, PNG ou WebP).")
    if (file.size > MAX_UPLOAD_BYTES) return toast.error("A imagem deve ter no máximo 5 MB.")
    setSource(await readFileAsDataUrl(file))
    setZoom(1)
    setCrop({ x: 0, y: 0 })
  }

  async function confirmCrop() {
    if (!source || !area) return
    setSaving(true)
    try {
      onChange(await cropToDataUrl(source, area))
      setSource(null)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível recortar a imagem.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex items-center gap-4">
      <div className="relative">
        <UserAvatar user={{ name: name || "?", avatar: value }} className="size-20 text-xl" fallbackClassName="text-xl" />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="absolute -right-1 -bottom-1 flex size-8 items-center justify-center rounded-full border-2 border-card bg-primary text-primary-foreground shadow outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50"
          aria-label="Trocar foto de perfil"
        >
          <Camera className="size-4" />
        </button>
      </div>
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()}>
            <ImagePlus /> {value ? "Trocar foto" : "Enviar foto"}
          </Button>
          {value && (
            <Button type="button" variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={() => onChange(null)}>
              <Trash /> Remover
            </Button>
          )}
        </div>
        <p className="text-xs text-muted-foreground">JPG, PNG ou WebP até 5 MB. Sem foto, usamos suas iniciais.</p>
      </div>
      <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={onFile} tabIndex={-1} aria-hidden />

      <Dialog open={source !== null} onOpenChange={(open) => !open && setSource(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Recortar foto</DialogTitle>
            <DialogDescription>Arraste para posicionar e use o zoom para ajustar.</DialogDescription>
          </DialogHeader>
          <div className="relative h-72 overflow-hidden rounded-xl bg-black">
            {source && (
              <Cropper
                image={source}
                crop={crop}
                zoom={zoom}
                aspect={1}
                cropShape="round"
                showGrid={false}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={onCropComplete}
              />
            )}
          </div>
          <div className="flex items-center gap-3">
            <ZoomIn className="size-4 text-muted-foreground" aria-hidden />
            <Slider value={[zoom]} min={1} max={3} step={0.05} onValueChange={([v]) => setZoom(v)} aria-label="Zoom" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSource(null)}>
              Cancelar
            </Button>
            <Button onClick={confirmCrop} disabled={saving || !area}>
              {saving && <Spinner />} Aplicar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
