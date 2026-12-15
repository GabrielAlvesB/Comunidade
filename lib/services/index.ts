/**
 * Service layer: the only place the UI talks to for data.
 * Each function is async and simulates network latency, so swapping the mock
 * implementation for Supabase/Prisma (or a REST API) won't touch components.
 */
export * as activityService from "./activity"
export * as analyticsService from "./analytics"
export * as authService from "./auth"
export * as billingService from "./billing"
export * as certificateService from "./certificates"
export * as challengeService from "./challenges"
export * as chatService from "./chat"
export * as eventService from "./events"
export * as moderationService from "./moderation"
export * as notificationService from "./notifications"
export * as postService from "./posts"
export * as promotionService from "./promotions"
export * as rankingService from "./ranking"
export * as searchService from "./search"
export * as topicService from "./topics"
export * as userService from "./users"
export * as vipService from "./vip"
export { ServiceError } from "./client"
export type { Reward } from "./gamification"
