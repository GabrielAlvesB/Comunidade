import type { CommunityEvent } from "@/lib/mock/types"
import { createId } from "@/lib/utils"
import { assertAccess } from "./access-guard"
import { pushActivity, pushAudit, read, requireAdmin, requireCurrentUser, ServiceError, simulateLatency, write } from "./client"

export type EventInput = Pick<CommunityEvent, "title" | "description" | "type" | "startsAt" | "durationMin" | "host" | "hostRole" | "topicId" | "access">

export const attendeeCount = (e: CommunityEvent) => e.baseAttendees + e.registeredIds.length

export async function listEvents(): Promise<CommunityEvent[]> {
  await simulateLatency()
  return [...read().events].sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt))
}

export async function listUpcomingEvents(limit = 3): Promise<CommunityEvent[]> {
  await simulateLatency()
  return [...read().events]
    .filter((e) => new Date(e.startsAt).getTime() > Date.now())
    .sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt))
    .slice(0, limit)
}

/** Registers/unregisters the current user. Returns true when registered. */
export async function toggleEventRegistration(id: string): Promise<boolean> {
  await simulateLatency()
  const user = requireCurrentUser()
  let registered = false
  write((draft) => {
    const event = draft.events.find((e) => e.id === id)
    if (!event) throw new ServiceError("Evento não encontrado.")
    if (event.registeredIds.includes(user.id)) {
      event.registeredIds = event.registeredIds.filter((uid) => uid !== user.id)
    } else {
      assertAccess(draft, user, "event", event)
      event.registeredIds.push(user.id)
      registered = true
      pushActivity(draft, { type: "event", actorId: user.id, message: `se inscreveu em “${event.title}”`, href: "/eventos" })
    }
  })
  return registered
}

/* ---------------------------------- Admin --------------------------------- */

export async function createEvent(input: EventInput) {
  await simulateLatency()
  const admin = requireAdmin()
  write((draft) => {
    draft.events.push({ ...input, id: createId("e"), baseAttendees: 0, registeredIds: [] })
    pushAudit(draft, { actorId: admin.id, action: "Criou evento", entity: "evento", details: input.title })
  })
}

export async function updateEvent(id: string, input: Partial<EventInput>) {
  await simulateLatency()
  const admin = requireAdmin()
  write((draft) => {
    const event = draft.events.find((e) => e.id === id)
    if (!event) throw new ServiceError("Evento não encontrado.")
    Object.assign(event, input)
    pushAudit(draft, { actorId: admin.id, action: "Editou evento", entity: "evento", details: event.title })
  })
}

export async function deleteEvent(id: string) {
  await simulateLatency()
  const admin = requireAdmin()
  write((draft) => {
    const event = draft.events.find((e) => e.id === id)
    if (!event) return
    draft.events = draft.events.filter((e) => e.id !== id)
    pushAudit(draft, { actorId: admin.id, action: "Excluiu evento", entity: "evento", details: event.title })
  })
}
