"use client"

import { useCallback, useState } from "react"
import { toast } from "sonner"

interface RunOptions<T> {
  /** success toast (string or derived from the result) */
  success?: string | ((result: T) => string | undefined)
  /** fallback error message */
  error?: string
}

/** Runs an async service call with pending state and toast feedback. */
export function useAction() {
  const [pending, setPending] = useState(false)

  const run = useCallback(async <T>(fn: () => Promise<T>, options: RunOptions<T> = {}): Promise<T | undefined> => {
    setPending(true)
    try {
      const result = await fn()
      const message = typeof options.success === "function" ? options.success(result) : options.success
      if (message) toast.success(message)
      return result
    } catch (error) {
      toast.error(error instanceof Error ? error.message : (options.error ?? "Algo deu errado. Tente novamente."))
      return undefined
    } finally {
      setPending(false)
    }
  }, [])

  return { run, pending }
}
