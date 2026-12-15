/**
 * Placeholder "screenshots" for challenge examples: tiny wireframe SVGs as data
 * URLs (no real brands, no external requests, cheap to persist).
 */

type Mockup = "kanban" | "landing" | "terminal" | "calendar" | "dashboard" | "chat"

const svg = (hue: number, body: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400"><rect width="640" height="400" rx="18" fill="hsl(${hue} 30% 12%)"/><rect x="0" y="0" width="640" height="34" rx="18" fill="hsl(${hue} 25% 18%)"/><circle cx="22" cy="17" r="6" fill="#f87171"/><circle cx="42" cy="17" r="6" fill="#fbbf24"/><circle cx="62" cy="17" r="6" fill="#4ade80"/>${body}</svg>`,
  )}`

const block = (x: number, y: number, w: number, h: number, fill: string, r = 8) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`
const text = (x: number, y: number, value: string, size = 16, fill = "#e5e7eb") =>
  `<text x="${x}" y="${y}" font-family="monospace" font-size="${size}" fill="${fill}">${value}</text>`

export function mockupImage(kind: Mockup, hue = 265): string {
  const accent = `hsl(${hue} 80% 65%)`
  const soft = `hsl(${hue} 25% 22%)`
  const line = `hsl(${hue} 15% 35%)`
  switch (kind) {
    case "kanban":
      return svg(
        hue,
        [0, 1, 2]
          .map((col) => {
            const x = 24 + col * 204
            const cards = [0, 1, 2 - (col % 2)].map((row) => block(x + 10, 96 + row * 72, 172, 58, row === 0 && col === 1 ? accent : line)).join("")
            return block(x, 52, 192, 330, soft, 12) + text(x + 14, 80, ["A fazer", "Fazendo", "Feito"][col], 15) + cards
          })
          .join(""),
      )
    case "landing":
      return svg(
        hue,
        block(40, 70, 300, 30, "#e5e7eb") +
          block(40, 116, 240, 16, line) +
          block(40, 142, 260, 16, line) +
          block(40, 186, 140, 42, accent, 21) +
          block(380, 60, 220, 200, soft, 16) +
          [0, 1, 2].map((i) => block(40 + i * 196, 290, 176, 84, soft, 12)).join(""),
      )
    case "terminal":
      return svg(
        hue,
        text(28, 74, "$ npx desafio --entregar", 18, accent) +
          text(28, 110, "✔ testes passando (12/12)", 18, "#4ade80") +
          text(28, 146, "✔ lint sem erros", 18, "#4ade80") +
          text(28, 182, "→ repositório: github.com/voce/desafio", 18) +
          text(28, 218, "→ deploy: seu-projeto.exemplo.dev", 18) +
          block(28, 240, 12, 22, accent, 2),
      )
    case "calendar":
      return svg(
        hue,
        text(32, 78, "Calendário do advento", 22) +
          Array.from({ length: 24 }, (_, i) => {
            const x = 32 + (i % 8) * 72
            const y = 100 + Math.floor(i / 8) * 92
            const open = i < 15
            return block(x, y, 62, 80, open ? soft : accent, 10) + text(x + 18, y + 48, String(i + 1).padStart(2, "0"), 20, open ? "#9ca3af" : "#111827")
          }).join(""),
      )
    case "dashboard":
      return svg(
        hue,
        [0, 1, 2].map((i) => block(28 + i * 200, 56, 184, 80, soft, 12) + block(44 + i * 200, 76, 70, 12, line) + block(44 + i * 200, 100, 110, 20, "#e5e7eb")).join("") +
          block(28, 152, 384, 228, soft, 12) +
          [60, 110, 80, 150, 120, 180, 140].map((h, i) => block(52 + i * 50, 360 - h, 30, h, i === 5 ? accent : line, 4)).join("") +
          block(428, 152, 184, 228, soft, 12),
      )
    case "chat":
      return svg(
        hue,
        block(24, 52, 150, 330, soft, 12) +
          [0, 1, 2, 3].map((i) => block(36, 70 + i * 44, 126, 30, i === 0 ? accent : line)).join("") +
          block(196, 70, 260, 44, line, 14) +
          block(330, 130, 280, 44, accent, 14) +
          block(196, 190, 220, 44, line, 14) +
          block(196, 336, 414, 40, soft, 20),
      )
  }
}
