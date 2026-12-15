"use client"

import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { CalendarIcon } from "lucide-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Input } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"

interface DatePickerProps {
  id?: string
  /** ISO string */
  value: string
  onChange: (value: string) => void
  withTime?: boolean
  invalid?: boolean
}

/** Date (and optional time) picker built on Popover + Calendar. Emits ISO strings. */
export function DatePicker({ id, value, onChange, withTime = true, invalid }: DatePickerProps) {
  const [open, setOpen] = useState(false)
  const date = value ? new Date(value) : undefined
  const time = date ? format(date, "HH:mm") : "09:00"

  function setDay(day: Date | undefined) {
    if (!day) return
    const next = new Date(day)
    const [h, m] = time.split(":").map(Number)
    next.setHours(h, m, 0, 0)
    onChange(next.toISOString())
    if (!withTime) setOpen(false)
  }

  function setTime(next: string) {
    const base = date ? new Date(date) : new Date()
    const [h, m] = next.split(":").map(Number)
    if (Number.isNaN(h) || Number.isNaN(m)) return
    base.setHours(h, m, 0, 0)
    onChange(base.toISOString())
  }

  return (
    <div className="flex gap-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            aria-invalid={invalid}
            className={cn("flex-1 justify-start font-normal", !date && "text-muted-foreground")}
          >
            <CalendarIcon />
            {date ? format(date, "dd 'de' MMM 'de' yyyy", { locale: ptBR }) : "Escolher data"}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar mode="single" locale={ptBR} selected={date} onSelect={setDay} defaultMonth={date} />
        </PopoverContent>
      </Popover>
      {withTime && <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="w-28" aria-label="Horário" />}
    </div>
  )
}
