import { UserAvatar } from "@/components/shared/user-avatar"
import type { User } from "@/lib/mock/types"
import { cn, formatNumber } from "@/lib/utils"

export function AvatarStack({ users, total, max = 4, className }: { users: User[]; total?: number; max?: number; className?: string }) {
  const visible = users.slice(0, max)
  const rest = (total ?? users.length) - visible.length
  return (
    <div className={cn("flex items-center", className)}>
      <div className="flex -space-x-2">
        {visible.map((user) => (
          <UserAvatar key={user.id} user={user} className="size-7 ring-2 ring-card" fallbackClassName="text-[10px]" />
        ))}
      </div>
      {rest > 0 && <span className="ml-2 text-xs text-muted-foreground">+{formatNumber(rest)}</span>}
    </div>
  )
}
