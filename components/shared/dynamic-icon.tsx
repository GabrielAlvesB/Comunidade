import {
  Atom,
  Braces,
  Briefcase,
  ChartColumn,
  Cloud,
  Code,
  Compass,
  Cpu,
  Crown,
  Database,
  FileCode,
  Flame,
  Gift,
  GraduationCap,
  HeartHandshake,
  Leaf,
  MessageSquarePlus,
  Moon,
  Palette,
  PartyPopper,
  Rocket,
  Server,
  Smartphone,
  Snowflake,
  Star,
  Sun,
  Swords,
  Terminal,
  Triangle,
  Trophy,
  Zap,
  type LucideIcon,
} from "lucide-react"

/** Icons that can be referenced by name from mock data / admin forms. */
export const ICONS: Record<string, LucideIcon> = {
  Atom,
  Braces,
  Briefcase,
  ChartColumn,
  Cloud,
  Code,
  Compass,
  Cpu,
  Crown,
  Database,
  FileCode,
  FileCode2: FileCode,
  Flame,
  Gift,
  GraduationCap,
  HeartHandshake,
  Leaf,
  MessageSquarePlus,
  Moon,
  Palette,
  PartyPopper,
  Rocket,
  Server,
  Smartphone,
  Snowflake,
  Star,
  Sun,
  Swords,
  Terminal,
  Triangle,
  Trophy,
  Zap,
}

export const TOPIC_ICON_OPTIONS = ["Atom", "Server", "Triangle", "FileCode", "Braces", "Database", "ChartColumn", "Smartphone", "Briefcase", "Cloud", "Code", "Palette", "Cpu", "Terminal", "GraduationCap", "Rocket"]

/** Icons offered when an admin creates a seasonal achievement. */
export const BADGE_ICON_OPTIONS = ["Trophy", "Gift", "Snowflake", "PartyPopper", "Sun", "Leaf", "Flame", "Star", "Rocket", "Crown", "Zap", "Swords"]

export function DynamicIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICONS[name] ?? Code
  return <Icon className={className} aria-hidden />
}
