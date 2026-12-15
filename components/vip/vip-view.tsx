"use client"

import { CalendarHeart, Crown, Gem, Gift, Hash, Lock, MessageCircleReply, MessagesSquare, Rocket, SendHorizontal, Shield, Sparkles, Trash2, Users, X } from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"

import { PlanBadge } from "@/components/billing/plan-badge"
import { UpgradeOfferBanners } from "@/components/billing/upgrade-offer-banners"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useRequiredUser } from "@/hooks/use-current-user"
import { useNow } from "@/hooks/use-now"
import { useQuery } from "@/hooks/use-query"
import { canAccessVipArea, canSubscribeDirectly } from "@/lib/access"
import { formatDate, timeUntil } from "@/lib/dates"
import type { ChatChannel } from "@/lib/mock/types"
import { billingService, chatService, vipService } from "@/lib/services"
import { MAX_MESSAGE_LENGTH, VIP_CHANNELS, type ChatMessageView } from "@/lib/services/chat"
import type { VipPreview } from "@/lib/services/vip"
import { useDb } from "@/lib/store/db-store"
import { useUi } from "@/lib/store/ui-store"
import { cn, formatCurrency } from "@/lib/utils"
import { ComingSoon } from "./coming-soon"
import { HighlightsCarousel } from "./highlights-carousel"
import { VipHero } from "./vip-hero"
import { VipPerks } from "./vip-perks"

const isChannel = (value: string | null): value is ChatChannel => VIP_CHANNELS.some((c) => c.id === value)

type VipTab = "destaques" | "chat" | "beneficios"
const isTab = (value: string | null): value is VipTab => value === "destaques" || value === "chat" || value === "beneficios"

export function VipView() {
  const user = useRequiredUser()
  const now = useNow()
  const allowed = canAccessVipArea(user, now)
  return allowed ? <VipHomeView /> : <VipLocked />
}

/* ---------------------------------- Home ---------------------------------- */

function VipHomeView() {
  const user = useRequiredUser()
  const router = useRouter()
  const [preview, setPreview] = useState<VipPreview>("all")
  const { data: home, isLoading } = useQuery(`vip:home:${preview}`, () => vipService.getVipHome(preview))
  const [nav, setNav] = useState<{ tab: VipTab; channel: ChatChannel; chatKey: number }>(() => {
    const params = new URLSearchParams(window.location.search)
    const tab = params.get("aba")
    const canal = params.get("canal")
    return { tab: isTab(tab) ? tab : canal ? "chat" : "destaques", channel: isChannel(canal) ? canal : "geral", chatKey: 0 }
  })

  function syncUrl(tab: VipTab, channel?: ChatChannel) {
    const url = new URL(window.location.href)
    url.searchParams.set("aba", tab)
    if (channel) url.searchParams.set("canal", channel)
    else if (tab !== "chat") url.searchParams.delete("canal")
    window.history.replaceState(null, "", url)
  }

  function setTab(tab: VipTab) {
    setNav((n) => ({ ...n, tab }))
    syncUrl(tab)
  }

  /** Banner buttons: links inside the VIP area switch tab/channel in place. */
  function handleCta(href: string) {
    const url = new URL(href, window.location.origin)
    if (url.pathname !== "/vip") return router.push(href)
    const tab = url.searchParams.get("aba")
    const canal = url.searchParams.get("canal")
    const nextTab: VipTab = isTab(tab) ? tab : "chat"
    const nextChannel: ChatChannel = isChannel(canal) ? canal : "geral"
    setNav((n) => ({ tab: nextTab, channel: nextChannel, chatKey: n.chatKey + 1 }))
    syncUrl(nextTab, nextChannel)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  if (isLoading || !home) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-80 rounded-3xl" />
        <Skeleton className="h-10 w-80" />
        <Skeleton className="h-80 rounded-3xl" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <VipHero home={home} name={user.name} preview={preview} onPreviewChange={setPreview} />

      <Tabs value={nav.tab} onValueChange={(v) => setTab(v as VipTab)}>
        <TabsList className="grid h-11 w-full grid-cols-3 sm:inline-flex sm:w-auto">
          <TabsTrigger value="destaques" className="gap-1.5 px-2 sm:gap-2 sm:px-4">
            <Sparkles /> Destaques
            {home.highlights.length > 0 && <span className="hidden rounded-full bg-primary/15 px-1.5 font-mono text-[11px] text-primary sm:inline">{home.highlights.length}</span>}
          </TabsTrigger>
          <TabsTrigger value="chat" className="gap-1.5 px-2 sm:gap-2 sm:px-4">
            <MessagesSquare /> Chat
          </TabsTrigger>
          <TabsTrigger value="beneficios" className="gap-1.5 px-2 sm:gap-2 sm:px-4">
            <Gift /> Benefícios
          </TabsTrigger>
        </TabsList>

        <TabsContent value="destaques" className="mt-6 space-y-10">
          <HighlightsCarousel key={preview} items={home.highlights} onCta={handleCta} />
          <ComingSoon items={home.highlights} />
          {home.viewer === "vip" && <UpgradeOfferBanners />}
        </TabsContent>
        <TabsContent value="chat" className="mt-6">
          <VipChat key={nav.chatKey} initialChannel={nav.channel} onChannelChange={(channel) => syncUrl("chat", channel)} />
        </TabsContent>
        <TabsContent value="beneficios" className="mt-6">
          <VipPerks viewer={home.viewer === "admin" ? (preview === "all" ? "admin" : preview) : home.viewer} />
        </TabsContent>
      </Tabs>
    </div>
  )
}

/* ---------------------------------- Chat ---------------------------------- */

function VipChat({ initialChannel, onChannelChange }: { initialChannel: ChatChannel; onChannelChange: (channel: ChatChannel) => void }) {
  const user = useRequiredUser()
  const [channel, setChannelState] = useState<ChatChannel>(initialChannel)
  const { data, isLoading } = useQuery(`vip:${channel}`, () => chatService.getChannel(channel))
  const [replyTo, setReplyTo] = useState<ChatMessageView | null>(null)
  const [highlight, setHighlight] = useState<string | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const info = VIP_CHANNELS.find((c) => c.id === channel)!
  const count = data?.messages.length ?? 0

  function setChannel(next: ChatChannel) {
    setChannelState(next)
    setReplyTo(null)
    onChannelChange(next)
  }

  // Keep the newest message in view.
  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [count, channel])

  function jumpTo(id: string) {
    document.getElementById(`msg-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" })
    setHighlight(id)
    window.setTimeout(() => setHighlight((current) => (current === id ? null : current)), 1600)
  }

  return (
    <div className="space-y-3">
      <Tabs value={channel} onValueChange={(v) => setChannel(v as ChatChannel)} className="md:hidden">
        <TabsList className="w-full">
          {VIP_CHANNELS.map((c) => (
            <TabsTrigger key={c.id} value={c.id} className="flex-1">
              #{c.name}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="grid h-[calc(100svh-17rem)] min-h-[30rem] overflow-hidden rounded-2xl border bg-card md:grid-cols-[15rem_minmax(0,1fr)]">
        <aside className="hidden min-h-0 flex-col border-r md:flex" aria-label="Canais">
          <div className="space-y-1 border-b p-4">
            <p className="text-sm font-semibold">Canais</p>
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Users className="size-3.5" aria-hidden /> {data ? `${data.memberCount} membros · ` : ""}
              <span className="inline-flex items-center gap-1">
                <span className="size-1.5 rounded-full bg-success" aria-hidden /> {data?.online ?? "–"} online
              </span>
            </p>
          </div>
          <nav className="flex-1 space-y-1 p-2">
            {VIP_CHANNELS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setChannel(c.id)}
                aria-current={c.id === channel ? "page" : undefined}
                className={cn(
                  "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  c.id === channel ? "bg-primary/10 font-medium text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <Hash className="size-4" aria-hidden /> {c.name}
              </button>
            ))}
          </nav>
          <p className="m-3 rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
            <Shield className="mr-1 inline size-3.5 text-primary" aria-hidden />
            Mensagens com o selo <span className="font-medium text-foreground">Equipe</span> são do time Hora de Codar.
          </p>
        </aside>

        <section className="flex min-h-0 min-w-0 flex-col" aria-label={`Canal #${info.name}`}>
          <header className="flex items-center gap-2 border-b px-4 py-3">
            <Hash className="size-4 text-muted-foreground" aria-hidden />
            <div className="min-w-0">
              <h2 className="text-sm font-semibold">{info.name}</h2>
              <p className="truncate text-xs text-muted-foreground">{info.description}</p>
            </div>
          </header>

          <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-2 py-4 sm:px-4" role="log" aria-live="polite" aria-label="Mensagens">
            {isLoading || !data ? (
              <div className="space-y-5 px-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex gap-3">
                    <Skeleton className="size-9 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-3 w-40" />
                      <Skeleton className="h-4 w-3/4" />
                    </div>
                  </div>
                ))}
              </div>
            ) : data.messages.length === 0 ? (
              <p className="py-16 text-center text-sm text-muted-foreground">Nenhuma mensagem ainda. Puxe o assunto! 👋</p>
            ) : (
              <MessageList messages={data.messages} currentUserId={user.id} isAdmin={user.role === "admin"} highlight={highlight} onReply={setReplyTo} onJump={jumpTo} />
            )}
          </div>

          <Composer channel={channel} replyTo={replyTo} onCancelReply={() => setReplyTo(null)} onSent={() => setReplyTo(null)} />
        </section>
      </div>
    </div>
  )
}

function MessageList({
  messages,
  currentUserId,
  isAdmin,
  highlight,
  onReply,
  onJump,
}: {
  messages: ChatMessageView[]
  currentUserId: string
  isAdmin: boolean
  highlight: string | null
  onReply: (message: ChatMessageView) => void
  onJump: (id: string) => void
}) {
  return (
    <ol className="space-y-1">
      {messages.map((view, index) => {
        const day = formatDate(view.message.createdAt, "yyyy-MM-dd")
        const showDay = index === 0 || formatDate(messages[index - 1].message.createdAt, "yyyy-MM-dd") !== day
        return (
          <li key={view.message.id}>
            {showDay && (
              <div className="my-3 flex items-center gap-3 text-xs text-muted-foreground" role="separator">
                <span className="h-px flex-1 bg-border" />
                {formatDate(view.message.createdAt, "EEEE, dd 'de' MMMM")}
                <span className="h-px flex-1 bg-border" />
              </div>
            )}
            <Message
              view={view}
              canDelete={!view.message.deleted && (isAdmin || view.message.authorId === currentUserId)}
              highlighted={highlight === view.message.id}
              onReply={() => onReply(view)}
              onJump={onJump}
            />
          </li>
        )
      })}
    </ol>
  )
}

function Message({
  view,
  canDelete,
  highlighted,
  onReply,
  onJump,
}: {
  view: ChatMessageView
  canDelete: boolean
  highlighted: boolean
  onReply: () => void
  onJump: (id: string) => void
}) {
  const { message, author, replyTo } = view
  const isTeam = author?.role === "admin"

  async function remove() {
    try {
      await chatService.deleteMessage(message.id)
      toast.success("Mensagem apagada.")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível apagar.")
    }
  }

  return (
    <article
      id={`msg-${message.id}`}
      className={cn(
        "group relative flex gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-muted/40",
        isTeam && "bg-primary/5 hover:bg-primary/10",
        highlighted && "ring-2 ring-primary/60",
      )}
    >
      <UserAvatar user={author} className="mt-0.5 size-9" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="text-sm font-semibold">{author?.name ?? "Membro"}</span>
          {isTeam ? (
            <Badge className="h-5 gap-1 border-0 bg-primary text-primary-foreground">
              <Shield /> Equipe
            </Badge>
          ) : (
            author && <PlanBadge tier={author.tier} className="h-5" />
          )}
          <time dateTime={message.createdAt} className="text-xs text-muted-foreground">
            {formatDate(message.createdAt, "HH:mm")}
          </time>
        </div>
        {replyTo && (
          <button
            type="button"
            onClick={() => onJump(replyTo.id)}
            className="mt-1 flex max-w-full items-center gap-1.5 rounded-md border-l-2 border-primary/60 bg-muted/60 px-2 py-1 text-left text-xs text-muted-foreground hover:bg-muted"
          >
            <MessageCircleReply className="size-3 shrink-0" aria-hidden />
            <span className="shrink-0 font-medium whitespace-nowrap text-foreground">{replyTo.authorName}:</span>
            <span className="min-w-0 truncate">{replyTo.deleted ? "mensagem apagada" : replyTo.content}</span>
          </button>
        )}
        {message.deleted ? (
          <p className="mt-0.5 text-sm text-muted-foreground italic">Mensagem apagada.</p>
        ) : (
          <p className="mt-0.5 text-sm break-words whitespace-pre-wrap">{message.content}</p>
        )}
      </div>
      {!message.deleted && (
        <div className="absolute top-1 right-2 flex gap-0.5 rounded-lg border bg-popover p-0.5 opacity-0 shadow-sm transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button size="icon-sm" variant="ghost" onClick={onReply} aria-label={`Responder ${author?.name ?? "mensagem"}`}>
                <MessageCircleReply />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Responder</TooltipContent>
          </Tooltip>
          {canDelete && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button size="icon-sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={remove} aria-label="Apagar mensagem">
                  <Trash2 />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Apagar</TooltipContent>
            </Tooltip>
          )}
        </div>
      )}
    </article>
  )
}

function Composer({ channel, replyTo, onCancelReply, onSent }: { channel: ChatChannel; replyTo: ChatMessageView | null; onCancelReply: () => void; onSent: () => void }) {
  const [text, setText] = useState("")
  const [sending, setSending] = useState(false)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const suspended = useRequiredUser().status === "suspended"

  useEffect(() => {
    if (replyTo) inputRef.current?.focus()
  }, [replyTo])

  async function send() {
    const content = text.trim()
    if (!content || sending) return
    setSending(true)
    setText("")
    try {
      await chatService.sendMessage(channel, content, replyTo?.message.id ?? null)
      onSent()
    } catch (error) {
      setText(content)
      toast.error(error instanceof Error ? error.message : "Não foi possível enviar.")
    } finally {
      setSending(false)
      inputRef.current?.focus()
    }
  }

  return (
    <div className="border-t p-3">
      {replyTo && (
        <div className="mb-2 flex items-center gap-2 rounded-lg bg-muted/60 px-3 py-1.5 text-xs">
          <MessageCircleReply className="size-3.5 shrink-0 text-primary" aria-hidden />
          <span className="min-w-0 flex-1 truncate">
            Respondendo <span className="font-medium">{replyTo.author?.name}</span>: {replyTo.message.content}
          </span>
          <Button size="icon-xs" variant="ghost" onClick={onCancelReply} aria-label="Cancelar resposta">
            <X />
          </Button>
        </div>
      )}
      <form
        className="flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          void send()
        }}
      >
        <label htmlFor="vip-message" className="sr-only">
          Mensagem para #{channel}
        </label>
        <Textarea
          ref={inputRef}
          id="vip-message"
          rows={1}
          value={text}
          maxLength={MAX_MESSAGE_LENGTH}
          disabled={suspended}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault()
              void send()
            }
          }}
          placeholder={suspended ? "Sua conta está suspensa." : `Mensagem para #${channel}  (Enter envia, Shift+Enter quebra linha)`}
          className="max-h-40 min-h-10 resize-none"
        />
        <Button type="submit" size="icon" disabled={!text.trim() || sending || suspended} aria-label="Enviar mensagem">
          <SendHorizontal />
        </Button>
      </form>
    </div>
  )
}

/* --------------------------------- Paywall -------------------------------- */

const LOCKED_PERKS = [
  { icon: MessagesSquare, text: "Chat com membros e a equipe Hora de Codar" },
  { icon: Rocket, text: "Lançamentos antes de todo mundo" },
  { icon: CalendarHeart, text: "Lives e eventos fechados" },
  { icon: Crown, text: "No Elite: masterclasses e mentoria 1:1" },
]

/** Outside view of the VIP area: what's waiting inside + how to get in. */
function VipLocked() {
  const user = useRequiredUser()
  const now = useNow()
  const plans = useDb((s) => s.plans)
  const openCheckout = useUi((s) => s.openCheckout)
  const { data: teaser } = useQuery("vip:teaser", vipService.getVipTeaser)
  const { data: offers } = useQuery("billing:my-offers", billingService.listMyOffers)
  const vip = plans.find((p) => p.id === "vip")
  const direct = canSubscribeDirectly(user, now)
  const hasOffer = Boolean(offers?.length)

  return (
    <div className="space-y-6">
      <section className="relative isolate overflow-hidden rounded-3xl border border-white/10 bg-zinc-950 text-white shadow-2xl">
        <div aria-hidden className="absolute -top-24 -left-16 size-72 rounded-full bg-sky-500/25 blur-3xl" />
        <div aria-hidden className="absolute -right-16 -bottom-28 size-80 rounded-full bg-amber-500/20 blur-3xl" />
        <div aria-hidden className="bg-grid absolute inset-0 opacity-[0.07]" />
        <div className="relative grid gap-8 p-6 sm:p-10 lg:grid-cols-[1fr_auto] lg:items-center">
          <div className="space-y-5">
            <p className="flex items-center gap-2 font-mono text-xs tracking-[0.2em] text-sky-300 uppercase">
              <Lock className="size-3.5" aria-hidden /> Área VIP · Exclusivo para VIP e Elite
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">O lado de dentro da Hora de Codar.</h1>
            <p className="max-w-xl text-sm text-balance text-white/70 sm:text-base">
              Membros VIP e Elite conversam direto com a equipe, recebem lançamentos antes de todo mundo e entram em eventos que nunca ficam públicos.
              {direct ? "" : " Quem já assina entra pelas promoções da equipe, que aparecem logo abaixo."}
            </p>
            <ul className="grid max-w-xl gap-2 sm:grid-cols-2">
              {LOCKED_PERKS.map((perk) => (
                <li key={perk.text} className="flex items-center gap-2 text-sm text-white/85">
                  <perk.icon className="size-4 shrink-0 text-sky-300" aria-hidden /> {perk.text}
                </li>
              ))}
            </ul>
            {user.role !== "admin" &&
              (direct
                ? vip && (
                    <Button size="lg" className="bg-white text-zinc-950 hover:bg-white/90" onClick={() => openCheckout({ type: "plan", tier: "vip", cycle: "monthly" })}>
                      <Gem /> Assinar VIP · {formatCurrency(vip.monthlyPrice)}/mês
                    </Button>
                  )
                : !hasOffer && (
                    <p className="max-w-md rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white/70">
                      Nenhuma promoção de upgrade aberta agora. Quando a equipe lançar uma, ela aparece aqui.
                    </p>
                  ))}
          </div>

          <div className="w-full max-w-sm space-y-3 lg:w-80" aria-label="Prévia do que está por vir">
            <p className="text-xs font-medium tracking-wide text-white/60 uppercase">Chegando na Área VIP</p>
            {(teaser?.upcoming ?? []).map((item) => (
              <div key={item.id} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3 backdrop-blur">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white/10">
                  <Rocket className="size-4 text-amber-300" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{item.title}</p>
                  <p className="text-xs text-white/60">{item.date ? `abre ${timeUntil(item.date)}` : "em breve"}</p>
                </div>
                <Lock className="ml-auto size-4 shrink-0 text-white/40" aria-label="bloqueado" />
              </div>
            ))}
            {teaser && teaser.exclusives > teaser.upcoming.length && (
              <p className="text-center text-xs text-white/60">+ {teaser.exclusives - teaser.upcoming.length} conteúdos e eventos exclusivos lá dentro</p>
            )}
          </div>
        </div>
      </section>

      {user.role !== "admin" && <UpgradeOfferBanners />}
    </div>
  )
}
