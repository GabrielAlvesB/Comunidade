import { CURRENT_ADMIN_ID, CURRENT_STUDENT_ID } from "@/lib/mock"
import type { Role, User } from "@/lib/mock/types"
import { setSessionCookie } from "@/lib/store/session-cookie"
import { read, ServiceError, simulateLatency, write } from "./client"

const DEMO_ACCOUNTS: Record<Role, string> = {
  student: CURRENT_STUDENT_ID,
  admin: CURRENT_ADMIN_ID,
}

/** Fake login: signs in as one of the demo accounts. */
export async function loginAs(role: Role): Promise<User> {
  await simulateLatency(400, 800)
  const userId = DEMO_ACCOUNTS[role]
  const user = read().users.find((u) => u.id === userId)
  if (!user) throw new ServiceError("Conta de demonstração não encontrada.")
  write((draft) => {
    draft.session = { userId }
    const draftUser = draft.users.find((u) => u.id === userId)
    if (draftUser) draftUser.lastActiveAt = new Date().toISOString()
  })
  setSessionCookie(user.role)
  return user
}

/** Switches the demo session to the account of the other role. */
export async function switchRole(role: Role) {
  return loginAs(role)
}

export async function logout() {
  await simulateLatency(150, 300)
  write((draft) => {
    draft.session = null
  })
  setSessionCookie(null)
}
