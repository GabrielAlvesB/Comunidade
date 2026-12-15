"use client"

import { useEffect } from "react"

import { postService } from "@/lib/services"

const INTERVAL_MS = 60 * 1000

/**
 * Simulates the scheduled job that closes inactive discussions: runs when the
 * app opens and then every minute. In production this is a cron / database
 * scheduler on the server, not something the browser does.
 */
export function useInactivityJob(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return
    const run = () => void postService.closeInactivePosts().catch(() => undefined)
    run()
    const id = window.setInterval(run, INTERVAL_MS)
    return () => window.clearInterval(id)
  }, [enabled])
}
