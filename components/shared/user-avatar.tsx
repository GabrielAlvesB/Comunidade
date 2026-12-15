import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import type { User } from "@/lib/mock/types"
import { cn, getInitials, hashToHue } from "@/lib/utils"

interface UserAvatarProps {
  user: Pick<User, "name" | "avatar"> | undefined | null
  className?: string
  fallbackClassName?: string
}

export function UserAvatar({ user, className, fallbackClassName }: UserAvatarProps) {
  const name = user?.name ?? "Usuário removido"
  const hue = hashToHue(name)
  return (
    <Avatar className={cn("size-8", className)}>
      {user?.avatar ? <AvatarImage src={user.avatar} alt={`Foto de ${name}`} className="object-cover" /> : null}
      <AvatarFallback
        className={cn("font-medium text-white", fallbackClassName)}
        style={{ background: `linear-gradient(135deg, oklch(0.62 0.18 ${hue}), oklch(0.45 0.16 ${(hue + 40) % 360}))` }}
      >
        {getInitials(name)}
      </AvatarFallback>
    </Avatar>
  )
}
