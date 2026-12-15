"use client"

import { useEffect, useRef, useState } from "react"

import { withoutLatency } from "@/lib/services/client"
import { useDb } from "@/lib/store/db-store"

interface QueryState<T> {
  data: T | undefined
  error: Error | null
  key: string | null
}

/**
 * Minimal data-fetching hook for the service layer.
 * - First load for a `key` shows loading (skeletons) while the simulated request runs.
 * - Any store mutation revalidates silently (no latency, keeps previous data),
 *   so admin edits reflect immediately in the student area and vice versa.
 * Swap for TanStack Query / SWR when moving to a real API.
 */
export function useQuery<T>(key: string, fetcher: () => Promise<T>) {
  const version = useDb((s) => s.version)
  const fetcherRef = useRef(fetcher)
  const loadedKeyRef = useRef<string | null>(null)
  const [state, setState] = useState<QueryState<T>>({ data: undefined, error: null, key: null })

  useEffect(() => {
    fetcherRef.current = fetcher
  })

  useEffect(() => {
    let cancelled = false
    const run = () => fetcherRef.current()
    const promise = loadedKeyRef.current === key ? withoutLatency(run) : run()
    promise
      .then((data) => {
        if (cancelled) return
        loadedKeyRef.current = key
        setState({ data, error: null, key })
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setState({ data: undefined, error: error instanceof Error ? error : new Error(String(error)), key })
      })
    return () => {
      cancelled = true
    }
  }, [key, version])

  const isLoading = state.key !== key
  return { data: isLoading ? undefined : state.data, error: isLoading ? null : state.error, isLoading }
}
