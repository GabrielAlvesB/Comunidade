"use client"

import { Check, ChevronsUpDown, X } from "lucide-react"
import { useState } from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { STACK_OPTIONS } from "@/lib/mock"
import { cn } from "@/lib/utils"

export function StackSelect({ id, value, onChange, max = 12 }: { id?: string; value: string[]; onChange: (value: string[]) => void; max?: number }) {
  const [open, setOpen] = useState(false)

  function toggle(tech: string) {
    if (value.includes(tech)) onChange(value.filter((t) => t !== tech))
    else if (value.length < max) onChange([...value, tech])
  }

  return (
    <div className="space-y-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button id={id} type="button" variant="outline" role="combobox" aria-expanded={open} className="w-full justify-between font-normal text-muted-foreground">
            {value.length ? `${value.length} selecionada(s)` : "Selecionar tecnologias..."}
            <ChevronsUpDown className="opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-(--radix-popover-trigger-width) p-0" align="start">
          <Command>
            <CommandInput placeholder="Buscar tecnologia..." />
            <CommandList>
              <CommandEmpty>Nenhuma tecnologia encontrada.</CommandEmpty>
              <CommandGroup>
                {STACK_OPTIONS.map((tech) => {
                  const selected = value.includes(tech)
                  return (
                    <CommandItem key={tech} value={tech} onSelect={() => toggle(tech)} disabled={!selected && value.length >= max}>
                      <Check className={cn("text-primary", selected ? "opacity-100" : "opacity-0")} />
                      {tech}
                    </CommandItem>
                  )
                })}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {value.map((tech) => (
            <Badge key={tech} variant="secondary" className="gap-1 pr-1">
              {tech}
              <button
                type="button"
                onClick={() => toggle(tech)}
                className="rounded-full p-0.5 outline-none hover:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-ring"
                aria-label={`Remover ${tech}`}
              >
                <X className="size-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  )
}
