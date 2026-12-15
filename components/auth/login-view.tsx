"use client"

import { GraduationCap, LoaderCircle, Shield, Sparkles, Swords, Trophy, Users } from "lucide-react"
import { motion } from "motion/react"
import { useState } from "react"
import { toast } from "sonner"

import { Logo } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useStoreReady } from "@/hooks/use-store-ready"
import type { Role } from "@/lib/mock/types"
import { authService } from "@/lib/services"

const FEATURES = [
  { icon: Users, text: "Assuntos e fóruns com quem estuda o mesmo que você" },
  { icon: Swords, text: "Desafios semanais valendo XP" },
  { icon: Trophy, text: "Ranking, conquistas e streak de estudos" },
]

export function LoginView() {
  const ready = useStoreReady()
  const [pending, setPending] = useState<Role | null>(null)

  async function login(role: Role) {
    setPending(role)
    try {
      const user = await authService.loginAs(role)
      toast.success(`Bem-vindo(a), ${user.name.split(" ")[0]}!`)
      const next = new URLSearchParams(window.location.search).get("next")
      const destination = next?.startsWith("/") && !next.startsWith("//") ? next : role === "admin" ? "/admin" : "/"
      // Full navigation: the session cookie changed, so the proxy must re-evaluate
      // routes (the client router cache may still hold pre-login redirects).
      window.location.replace(destination)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível entrar.")
      setPending(null)
    }
  }

  return (
    <div className="relative grid min-h-svh lg:grid-cols-2">
      {/* Brand side */}
      <div className="relative hidden overflow-hidden border-r bg-sidebar lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div aria-hidden className="bg-grid absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />
        <div aria-hidden className="absolute -top-40 -left-40 size-[32rem] rounded-full bg-primary/30 blur-[120px]" />
        <div aria-hidden className="absolute -right-32 -bottom-32 size-[26rem] rounded-full bg-lime/15 blur-[120px]" />
        <Logo className="relative" />
        <div className="relative space-y-8">
          <motion.pre
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="w-fit rounded-xl border bg-background/60 p-5 font-mono text-sm leading-relaxed backdrop-blur"
          >
            <span className="text-muted-foreground">{"// sua jornada começa aqui"}</span>
            {"\n"}
            <span className="text-primary">const</span> aluno = <span className="text-primary">await</span> comunidade.<span className="text-lime">entrar</span>()
            {"\n"}
            aluno.<span className="text-lime">aprender</span>(<span className="text-amber-400">&quot;todo dia&quot;</span>)
            {"\n"}
            <span className="text-muted-foreground">{"// => 🚀 próxima vaga desbloqueada"}</span>
          </motion.pre>
          <div className="space-y-2">
            <h2 className="max-w-md text-3xl font-semibold tracking-tight text-balance">
              Aprenda junto. Evolua mais rápido. <span className="text-gradient">Bora codar.</span>
            </h2>
            <ul className="space-y-3 pt-4">
              {FEATURES.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-3 text-sm text-muted-foreground">
                  <span className="flex size-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
                    <Icon className="size-4" aria-hidden />
                  </span>
                  {text}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <p className="relative font-mono text-xs text-muted-foreground">© Hora de Codar · projeto de demonstração</p>
      </div>

      {/* Login side */}
      <div className="flex items-center justify-center p-6">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="w-full max-w-sm space-y-6">
          <Logo className="lg:hidden" />
          <Card className="gap-6 py-6">
            <CardHeader className="px-6">
              <CardTitle className="text-xl">Entrar na comunidade</CardTitle>
              <CardDescription>Ambiente de demonstração: escolha um perfil para explorar.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 px-6">
              <Button size="lg" className="h-12 w-full justify-start gap-3 text-base" disabled={!ready || pending !== null} onClick={() => login("student")}>
                {pending === "student" ? <LoaderCircle className="animate-spin" /> : <GraduationCap />}
                Entrar como Aluno
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="h-12 w-full justify-start gap-3 text-base"
                disabled={!ready || pending !== null}
                onClick={() => login("admin")}
              >
                {pending === "admin" ? <LoaderCircle className="animate-spin" /> : <Shield />}
                Entrar como Admin
              </Button>
              <p className="flex items-start gap-2 pt-2 text-xs text-muted-foreground">
                <Sparkles className="mt-0.5 size-3.5 shrink-0 text-lime" aria-hidden />
                Dá para alternar entre aluno e admin a qualquer momento pelo menu do avatar.
              </p>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  )
}
