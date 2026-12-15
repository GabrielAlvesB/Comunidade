"use client"

import { CircleCheck, FileText, Hash } from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect, useMemo } from "react"

import { DynamicIcon } from "@/components/shared/dynamic-icon"
import { UserAvatar } from "@/components/shared/user-avatar"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command"
import { useRequiredUser } from "@/hooks/use-current-user"
import { searchService } from "@/lib/services"
import { useDb } from "@/lib/store/db-store"
import { useUi } from "@/lib/store/ui-store"
import { useTier } from "@/hooks/use-access"
import { navFor } from "./nav-items"

export function CommandMenu() {
  const router = useRouter()
  const user = useRequiredUser()
  const open = useUi((s) => s.commandOpen)
  const setOpen = useUi((s) => s.setCommandOpen)
  const version = useDb((s) => s.version)

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.key === "k" || event.key === "K") && (event.metaKey || event.ctrlKey)) {
        event.preventDefault()
        setOpen(!useUi.getState().commandOpen)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [setOpen])

  // Rebuild the index when the data changes (version) or the palette opens.
  const index = useMemo(() => (open ? searchService.getSearchIndex() : null), [open, version]) // eslint-disable-line react-hooks/exhaustive-deps

  const tier = useTier()
  const pages = navFor(tier, user.role === "admin")

  function go(href: string) {
    setOpen(false)
    router.push(href)
  }

  return (
    <CommandDialog open={open} onOpenChange={setOpen} title="Busca global" description="Busque assuntos, posts e pessoas" className="sm:max-w-xl">
      <Command>
      <CommandInput placeholder="Buscar assuntos, posts e pessoas..." />
      <CommandList className="max-h-[min(60vh,28rem)]">
        <CommandEmpty>Nenhum resultado encontrado.</CommandEmpty>
        {index && (
          <>
            <CommandGroup heading="Assuntos">
              {index.topics.map((topic) => (
                <CommandItem key={topic.id} value={`assunto ${topic.name} ${topic.description}`} onSelect={() => go(`/assuntos/${topic.slug}`)}>
                  <DynamicIcon name={topic.icon} />
                  <span>{topic.name}</span>
                  <span className="ml-auto truncate text-xs text-muted-foreground">{topic.description}</span>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandSeparator />
            <CommandGroup heading="Posts">
              {index.posts.map(({ post, topic }) => (
                <CommandItem
                  key={post.id}
                  value={`post ${post.title} ${post.tags.join(" ")} ${topic?.name ?? ""}`}
                  onSelect={() => topic && go(`/assuntos/${topic.slug}/posts/${post.id}`)}
                >
                  {post.solved ? <CircleCheck className="text-success" /> : <FileText />}
                  <span className="truncate">{post.title}</span>
                  <span className="ml-auto shrink-0 text-xs text-muted-foreground">{topic?.name}</span>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandSeparator />
            <CommandGroup heading="Pessoas">
              {index.people.map((person) => (
                <CommandItem key={person.id} value={`pessoa ${person.name} ${person.username}`} onSelect={() => go(`/u/${person.username}`)}>
                  <UserAvatar user={person} className="size-6" fallbackClassName="text-[10px]" />
                  <span>{person.name}</span>
                  <span className="ml-auto font-mono text-xs text-muted-foreground">@{person.username}</span>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandSeparator />
            <CommandGroup heading="Páginas">
              {pages.map((page) => (
                <CommandItem key={page.href} value={`pagina ${page.title}`} onSelect={() => go(page.href)}>
                  <page.icon />
                  <span>{page.title}</span>
                  <Hash className="ml-auto opacity-40" />
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}
      </CommandList>
      </Command>
    </CommandDialog>
  )
}
