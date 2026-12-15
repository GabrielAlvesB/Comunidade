"use client"

import { toast } from "sonner"

import type { Reward } from "@/lib/services"

export async function fireConfetti() {
  const confetti = (await import("canvas-confetti")).default
  const colors = ["#8b5cf6", "#a78bfa", "#bef264", "#84cc16", "#ffffff"]
  confetti({ particleCount: 120, spread: 75, origin: { y: 0.7 }, colors, disableForReducedMotion: true })
  setTimeout(() => confetti({ particleCount: 60, angle: 60, spread: 60, origin: { x: 0 }, colors, disableForReducedMotion: true }), 200)
  setTimeout(() => confetti({ particleCount: 60, angle: 120, spread: 60, origin: { x: 1 }, colors, disableForReducedMotion: true }), 350)
}

/** Shows toasts (and confetti) for XP, level-ups and unlocked badges. */
export function celebrate(reward: Reward | undefined, options: { confetti?: boolean } = {}) {
  if (!reward) return
  if (reward.xpGained > 0) toast.success(`+${reward.xpGained} XP`, { description: "Continue assim! 💜" })
  if (reward.leveledUp) toast(`Nível ${reward.level} alcançado! 🚀`, { description: "Você subiu de nível." })
  for (const badge of reward.badges) {
    toast(`🏅 Conquista desbloqueada: ${badge.name}`, { description: badge.description })
  }
  if (options.confetti || reward.leveledUp || reward.badges.length > 0) void fireConfetti()
}
