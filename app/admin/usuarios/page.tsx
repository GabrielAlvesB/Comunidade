import type { Metadata } from "next"

import { UsersView } from "@/components/admin/users/users-view"

export const metadata: Metadata = { title: "Usuários" }

export default function AdminUsersPage() {
  return <UsersView />
}
