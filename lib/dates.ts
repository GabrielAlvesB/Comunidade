import { format, formatDistanceToNowStrict, isToday, isTomorrow } from "date-fns"
import { ptBR } from "date-fns/locale"

export function timeAgo(date: string | Date) {
  return formatDistanceToNowStrict(new Date(date), { addSuffix: true, locale: ptBR })
}

/** "em 2 dias" */
export function timeUntil(date: string | Date | number) {
  return formatDistanceToNowStrict(new Date(date), { addSuffix: true, locale: ptBR })
}

export function formatDate(date: string | Date, pattern = "dd 'de' MMM 'de' yyyy") {
  return format(new Date(date), pattern, { locale: ptBR })
}

export function formatDateTime(date: string | Date) {
  return format(new Date(date), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })
}

export function formatEventDate(date: string | Date) {
  const d = new Date(date)
  const time = format(d, "HH:mm")
  if (isToday(d)) return `Hoje, ${time}`
  if (isTomorrow(d)) return `Amanhã, ${time}`
  return format(d, "EEE, dd 'de' MMM '·' HH:mm", { locale: ptBR })
}

export function greeting(date = new Date()) {
  const hour = date.getHours()
  if (hour < 5) return "Boa madrugada"
  if (hour < 12) return "Bom dia"
  if (hour < 18) return "Boa tarde"
  return "Boa noite"
}

export function dayKey(date: Date) {
  return format(date, "yyyy-MM-dd")
}
