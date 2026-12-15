"use client"

import { create } from "zustand"

import type { BillingCycle, PaidItemKind, PaidTier } from "@/lib/mock/types"

/**
 * - plan: subscribe (free users). Subscribers asking for another plan get the upgrade flow.
 * - item: one-off purchase of a topic/event.
 * - upgrade: take an upgrade promotion published by an admin (VIP area banner).
 */
export type CheckoutRequest =
  | { type: "plan"; tier: PaidTier; cycle: BillingCycle }
  | { type: "item"; kind: PaidItemKind; itemId: string }
  | { type: "upgrade"; tier?: PaidTier; offerId?: string }

/** Ephemeral UI state (not persisted). */
interface UiState {
  commandOpen: boolean
  setCommandOpen: (open: boolean) => void
  /** global checkout dialog (mounted once in the app shell) */
  checkout: CheckoutRequest | null
  openCheckout: (request: CheckoutRequest) => void
  closeCheckout: () => void
}

export const useUi = create<UiState>((set) => ({
  commandOpen: false,
  setCommandOpen: (commandOpen) => set({ commandOpen }),
  checkout: null,
  openCheckout: (checkout) => set({ checkout }),
  closeCheckout: () => set({ checkout: null }),
}))
