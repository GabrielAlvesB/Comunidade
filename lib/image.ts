"use client"

export interface PixelArea {
  x: number
  y: number
  width: number
  height: number
}

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error("Não foi possível ler o arquivo."))
    reader.readAsDataURL(file)
  })
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error("Imagem inválida."))
    image.src = src
  })
}

/** Crops `area` from the image and returns a square JPEG data URL (small enough for localStorage). */
export async function cropToDataUrl(src: string, area: PixelArea, size = 256): Promise<string> {
  const image = await loadImage(src)
  const canvas = document.createElement("canvas")
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext("2d")
  if (!context) throw new Error("Canvas indisponível.")
  context.drawImage(image, area.x, area.y, area.width, area.height, 0, 0, size, size)
  return canvas.toDataURL("image/jpeg", 0.85)
}

/** Scales an image down to fit inside `maxWidth` x `maxHeight` (no crop) and returns a JPEG data URL. */
export async function resizeContain(src: string, maxWidth = 960, maxHeight = 640): Promise<string> {
  const image = await loadImage(src)
  const scale = Math.min(1, maxWidth / image.width, maxHeight / image.height)
  const canvas = document.createElement("canvas")
  canvas.width = Math.round(image.width * scale)
  canvas.height = Math.round(image.height * scale)
  const context = canvas.getContext("2d")
  if (!context) throw new Error("Canvas indisponível.")
  context.fillStyle = "#ffffff"
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL("image/jpeg", 0.78)
}

/** Resizes an image to fit `maxWidth` x `maxHeight` (cover crop) and returns a JPEG data URL. */
export async function resizeCover(src: string, maxWidth = 1200, maxHeight = 360): Promise<string> {
  const image = await loadImage(src)
  const canvas = document.createElement("canvas")
  canvas.width = maxWidth
  canvas.height = maxHeight
  const context = canvas.getContext("2d")
  if (!context) throw new Error("Canvas indisponível.")
  const scale = Math.max(maxWidth / image.width, maxHeight / image.height)
  const width = image.width * scale
  const height = image.height * scale
  context.drawImage(image, (maxWidth - width) / 2, (maxHeight - height) / 2, width, height)
  return canvas.toDataURL("image/jpeg", 0.8)
}
