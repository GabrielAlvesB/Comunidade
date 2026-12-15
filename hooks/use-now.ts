"use client"

import { useSyncExternalStore } from "react"

/**
 * Shared, render-safe "current time". Components read a cached timestamp
 * (instead of calling Date.now() during render) that ticks every 30s.
 */
const TICK_MS = 30_000
let now = 0
let timer: ReturnType<typeof setInterval> | undefined
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  timer ??= setInterval(() => {
    now = Date.now()
    listeners.forEach((l) => l())
  }, TICK_MS)
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0 && timer) {
      clearInterval(timer)
      timer = undefined
    }
  }
}

function getSnapshot() {
  if (now === 0) now = Date.now()
  return now
}

const getServerSnapshot = () => 0

export function useNow() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
