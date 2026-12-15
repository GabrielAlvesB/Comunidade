import { createActivities, createAuditLogs } from "./activities"
import { createBadges } from "./badges"
import { applyMonetization, createAccessCodes, createPlans, createUpgradeOffers } from "./billing"
import { createCertificates } from "./certificates"
import { createChallenges, createSeasonalBadges } from "./challenges"
import { createChatMessages } from "./chat"
import { createEvents } from "./events"
import { createNotifications } from "./notifications"
import { createPosts } from "./posts"
import { createPromotions } from "./promotions"
import { createReports } from "./reports"
import { createTopics } from "./topics"
import type { Database } from "./types"
import { createUsers } from "./users"
import { createVipHighlights } from "./vip"

export * from "./types"
export { CURRENT_ADMIN_ID, CURRENT_STUDENT_ID, STACK_OPTIONS } from "./users"

/**
 * Builds the whole fake database. Dates are relative to `now`, so promotions,
 * events and deadlines always look current in the demo.
 */
export function createSeedDatabase(now: number): Database {
  const users = createUsers(now)
  const topics = createTopics(now, users)
  const posts = createPosts(now, users, topics)
  const challenges = createChallenges(now)
  const events = createEvents(now)
  const plans = createPlans()
  const orders = applyMonetization(now, { users, topics, events, plans })
  const accessCodes = createAccessCodes(now, users)

  // Whoever redeemed an access code has the topic unlocked.
  for (const code of accessCodes) {
    const topic = topics.find((t) => t.id === code.topicId)
    for (const userId of code.redeemedBy) {
      const user = users.find((u) => u.id === userId)
      if (!user || !topic) continue
      user.grants = [...(user.grants ?? []), topic.id]
      if (!topic.memberIds.includes(userId)) topic.memberIds.push(userId)
    }
  }

  return {
    plans,
    orders,
    upgradeOffers: createUpgradeOffers(now, users),
    vipHighlights: createVipHighlights(now, users),
    accessCodes,
    chatMessages: createChatMessages(now, users),
    certificates: createCertificates(now, users),
    users,
    topics,
    promotions: createPromotions(now),
    posts,
    challenges,
    events,
    badges: [...createBadges(), ...createSeasonalBadges()],
    notifications: createNotifications(now),
    reports: createReports(now),
    activities: createActivities(now),
    auditLogs: createAuditLogs(now),
  }
}
