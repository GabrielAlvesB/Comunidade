/** Small helpers to generate deterministic, realistic mock data. */

const DAY = 24 * 60 * 60 * 1000
const HOUR = 60 * 60 * 1000

/** Deterministic pseudo-random generator (mulberry32). */
export function createRandom(seed: number) {
  let t = seed
  return () => {
    t += 0x6d2b79f5
    let r = Math.imul(t ^ (t >>> 15), t | 1)
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

export function hashString(value: string) {
  let hash = 0
  for (let i = 0; i < value.length; i++) {
    hash = (hash << 5) - hash + value.charCodeAt(i)
    hash |= 0
  }
  return Math.abs(hash)
}

export function pick<T>(random: () => number, items: readonly T[]): T {
  return items[Math.floor(random() * items.length)]
}

export function pickMany<T>(random: () => number, items: readonly T[], count: number): T[] {
  const copy = [...items]
  const result: T[] = []
  while (result.length < count && copy.length) {
    result.push(copy.splice(Math.floor(random() * copy.length), 1)[0])
  }
  return result
}

export function between(random: () => number, min: number, max: number) {
  return Math.floor(random() * (max - min + 1)) + min
}

export const daysAgo = (now: number, days: number, hours = 0) => new Date(now - days * DAY - hours * HOUR).toISOString()
export const daysFromNow = (now: number, days: number, hours = 0) =>
  new Date(now + days * DAY + hours * HOUR).toISOString()
export const hoursAgo = (now: number, hours: number) => new Date(now - hours * HOUR).toISOString()

/** Next occurrence of a given hour (e.g. 19h) `days` from now. */
export function atHour(now: number, days: number, hour: number, minute = 0) {
  const date = new Date(now + days * DAY)
  date.setHours(hour, minute, 0, 0)
  return date.toISOString()
}
