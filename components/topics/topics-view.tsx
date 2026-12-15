"use client"

import { Compass, Search, SearchX, X } from "lucide-react"
import { useMemo, useState } from "react"

import { EmptyState } from "@/components/shared/empty-state"
import { Stagger, StaggerItem } from "@/components/shared/motion"
import { PageHeader } from "@/components/shared/page-header"
import { Button } from "@/components/ui/button"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useRequiredUser } from "@/hooks/use-current-user"
import { useQuery } from "@/hooks/use-query"
import { CATEGORY_LABEL, LEVEL_LABEL } from "@/lib/labels"
import type { Level, TopicCategory } from "@/lib/mock/types"
import { topicService } from "@/lib/services"
import { memberCount } from "@/lib/services/topics"
import { TopicCard } from "./topic-card"

type TabValue = "mine" | "open" | "all"
type SortValue = "popular" | "recent"

export function TopicsView() {
  const user = useRequiredUser()
  const { data: topics, isLoading } = useQuery("topics", topicService.listTopics)
  const [tab, setTab] = useState<TabValue>("mine")
  const [category, setCategory] = useState<TopicCategory | "all">("all")
  const [level, setLevel] = useState<Level | "all">("all")
  const [query, setQuery] = useState("")
  const [sort, setSort] = useState<SortValue>("popular")

  const counts = useMemo(() => {
    const list = topics ?? []
    return {
      mine: list.filter((t) => t.memberIds.includes(user.id)).length,
      open: list.filter((t) => t.status === "open" && !t.memberIds.includes(user.id)).length,
      all: list.length,
    }
  }, [topics, user.id])

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    return (topics ?? [])
      .filter((t) => {
        if (tab === "mine") return t.memberIds.includes(user.id)
        if (tab === "open") return t.status === "open" && !t.memberIds.includes(user.id)
        return true
      })
      .filter((t) => category === "all" || t.category === category)
      .filter((t) => level === "all" || t.level === level)
      .filter((t) => !normalized || t.name.toLowerCase().includes(normalized) || t.description.toLowerCase().includes(normalized))
      .sort((a, b) => (sort === "popular" ? memberCount(b) - memberCount(a) : +new Date(b.createdAt) - +new Date(a.createdAt)))
  }, [topics, tab, category, level, query, sort, user.id])

  const hasFilters = category !== "all" || level !== "all" || query !== ""
  const clearFilters = () => {
    setCategory("all")
    setLevel("all")
    setQuery("")
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="comunidades"
        title="Assuntos"
        description="Entre nas comunidades dos temas que você estuda, tire dúvidas e ajude outros alunos."
      />

      <div className="space-y-4">
        <Tabs value={tab} onValueChange={(value) => setTab(value as TabValue)}>
          <TabsList className="w-full sm:w-fit">
            <TabsTrigger value="mine" className="flex-1 sm:flex-none">
              Meus assuntos <span className="ml-1 font-mono text-xs text-muted-foreground">{counts.mine}</span>
            </TabsTrigger>
            <TabsTrigger value="open" className="flex-1 sm:flex-none">
              <span className="sm:hidden">Abertos</span>
              <span className="hidden sm:inline">Abertos para entrar</span>
              <span className="ml-1 font-mono text-xs text-muted-foreground">{counts.open}</span>
            </TabsTrigger>
            <TabsTrigger value="all" className="flex-1 sm:flex-none">
              Todos <span className="ml-1 font-mono text-xs text-muted-foreground">{counts.all}</span>
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
          <InputGroup className="lg:max-w-xs">
            <InputGroupAddon>
              <Search />
            </InputGroupAddon>
            <InputGroupInput placeholder="Buscar por nome..." value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Buscar assuntos por nome" />
          </InputGroup>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <Select value={category} onValueChange={(v) => setCategory(v as TopicCategory | "all")}>
              <SelectTrigger className="w-full sm:w-40" aria-label="Filtrar por categoria">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as categorias</SelectItem>
                {Object.entries(CATEGORY_LABEL).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={level} onValueChange={(v) => setLevel(v as Level | "all")}>
              <SelectTrigger className="w-full sm:w-40" aria-label="Filtrar por nível">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os níveis</SelectItem>
                {Object.entries(LEVEL_LABEL).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={sort} onValueChange={(v) => setSort(v as SortValue)}>
              <SelectTrigger className="w-full sm:w-40" aria-label="Ordenar">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="popular">Mais populares</SelectItem>
                <SelectItem value="recent">Mais recentes</SelectItem>
              </SelectContent>
            </Select>
            {hasFilters && (
              <Button variant="ghost" onClick={clearFilters} className="w-full sm:w-auto">
                <X /> Limpar
              </Button>
            )}
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-72 rounded-xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        hasFilters ? (
          <EmptyState
            icon={SearchX}
            title="Nenhum assunto encontrado"
            description="Tente ajustar os filtros ou buscar por outro termo."
            action={
              <Button variant="outline" size="sm" onClick={clearFilters}>
                Limpar filtros
              </Button>
            }
          />
        ) : tab === "mine" ? (
          <EmptyState
            icon={Compass}
            title="Você ainda não entrou em nenhum assunto"
            description="Que tal começar pelos assuntos abertos? É só clicar em Entrar."
            action={
              <Button size="sm" onClick={() => setTab("open")}>
                Ver assuntos abertos
              </Button>
            }
          />
        ) : (
          <EmptyState icon={Compass} title="Você já está em todos os assuntos abertos 🎉" description="Fique de olho: novas comunidades surgem sempre." />
        )
      ) : (
        <Stagger key={`${tab}-${category}-${level}-${sort}`} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((topic) => (
            <StaggerItem key={topic.id}>
              <TopicCard topic={topic} />
            </StaggerItem>
          ))}
        </Stagger>
      )}
    </div>
  )
}
