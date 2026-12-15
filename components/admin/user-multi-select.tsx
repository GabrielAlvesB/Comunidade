"use client"

import { Check, ChevronsUpDown, X } from "lucide-react"
import { useState } from "react"

import { UserAvatar } from "@/components/shared/user-avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useDb } from "@/lib/store/db-store"
import { cn } from "@/lib/utils"

export function UserMultiSelect({ id, value, onChange, placeholder = "Selecionar pessoas..." }: { id?: string; value: string[]; onChange: (value: string[]) => void; placeholder?: string }) {
  const users = useDb((s) => s.users)
  const [open, setOpen] = useState(false)
  const selected = users.filter((u) => value.includes(u.id))
  const toggle = (userId: string) => onChange(value.includes(userId) ? value.filter((v) => v !== userId) : [...value, userId])

  return (
    <div className="space-y-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button id={id} type="button" variant="outline" role="combobox" aria-expanded={open} className="w-full justify-between font-normal text-muted-foreground">
            {value.length ? `${value.length} selecionado(s)` : placeholder}
            <ChevronsUpDown className="opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-(--radix-popover-trigger-width) p-0" align="start">
          <Command>
            <CommandInput placeholder="Buscar por nome ou @username..." />
            <CommandList>
              <CommandEmpty>Ninguém encontrado.</CommandEmpty>
              <CommandGroup>
                {users
                  .filter((u) => u.status === "active")
                  .map((user) => (
                    <CommandItem key={user.id} value={`${user.name} ${user.username}`} onSelect={() => toggle(user.id)}>
                      <Check className={cn("text-primary", value.includes(user.id) ? "opacity-100" : "opacity-0")} />
                      <UserAvatar user={user} className="size-6" fallbackClassName="text-[10px]" />
                      <span className="truncate">{user.name}</span>
                      <span className="ml-auto font-mono text-xs text-muted-foreground">@{user.username}</span>
                    </CommandItem>
                  ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selected.map((user) => (
            <Badge key={user.id} variant="secondary" className="gap-1.5 py-1 pr-1 pl-1">
              <UserAvatar user={user} className="size-4" fallbackClassName="text-[8px]" />
              {user.name}
              <button type="button" onClick={() => toggle(user.id)} className="rounded-full p-0.5 outline-none hover:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-ring" aria-label={`Remover ${user.name}`}>
                <X className="size-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  )
}
