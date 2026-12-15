"use client"

import { create } from "zustand"
import { createJSONStorage, persist } from "zustand/middleware"
import { immer } from "zustand/middleware/immer"

import { createSeedDatabase, type Database } from "@/lib/mock"

/**
 * Client-side "database" for the demo.
 * Everything lives in memory and is persisted to localStorage so that user
 * actions survive a page reload. Components should not write to it directly:
 * go through `lib/services`, which is the layer you would swap for a real API.
 */
export interface DbState extends Database {
  /** timestamp of the seed; null until the first client render seeds it */
  seededAt: number | null
  session: { userId: string } | null
  recentTopicIds: string[]
  /** bumped on every mutation so queries can revalidate */
  version: number
}

interface DbActions {
  seed: (now: number) => void
  reset: () => void
  mutate: (recipe: (draft: DbState) => void) => void
}

export type DbStore = DbState & DbActions

const STORAGE_KEY = "hora-de-codar:db"
const SCHEMA_VERSION = 5

const emptyState: DbState = {
  plans: [],
  orders: [],
  upgradeOffers: [],
  vipHighlights: [],
  accessCodes: [],
  chatMessages: [],
  certificates: [],
  users: [],
  promotions: [],
  topics: [],
  posts: [],
  challenges: [],
  events: [],
  badges: [],
  notifications: [],
  reports: [],
  activities: [],
  auditLogs: [],
  seededAt: null,
  session: null,
  recentTopicIds: [],
  version: 0,
}

export const useDb = create<DbStore>()(
  persist(
    immer((set) => ({
      ...emptyState,
      seed: (now) =>
        set((state) => {
          Object.assign(state, createSeedDatabase(now))
          state.seededAt = now
          state.version += 1
        }),
      reset: () =>
        set((state) => {
          const session = state.session
          Object.assign(state, emptyState, createSeedDatabase(Date.now()))
          state.seededAt = Date.now()
          state.session = session
          state.version += 1
        }),
      mutate: (recipe) =>
        set((state) => {
          recipe(state)
          state.version += 1
        }),
    })),
    {
      name: STORAGE_KEY,
      version: SCHEMA_VERSION,
      // Browser only: Node >= 25 exposes a global `localStorage` stub on the server.
      storage: createJSONStorage(() => {
        if (typeof window === "undefined") throw new Error("localStorage indisponível no servidor")
        return window.localStorage
      }),
      partialize: ({ seed, reset, mutate, ...data }) => {
        void seed
        void reset
        void mutate
        return data
      },
      // Data from an older schema is discarded and re-seeded.
      migrate: () => emptyState,
    },
  ),
)

/** Non-reactive access for services. */
export const getDb = () => useDb.getState()
