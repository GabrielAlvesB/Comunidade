"use client"

import { publicTier } from "@/lib/access"
import type { PlanTier } from "@/lib/mock/types"
import { zodResolver } from "@hookform/resolvers/zod"
import { AtSign, Briefcase, CircleCheck, CircleX, FolderGit2, Globe, Monitor, Moon, RotateCcw, Save, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import { useEffect, useMemo, useState } from "react"
import { Controller, useForm, useWatch, type Control } from "react-hook-form"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldContent, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldTitle } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import type { User } from "@/lib/mock/types"
import { userService } from "@/lib/services"
import { cn } from "@/lib/utils"
import { AvatarUploader } from "./avatar-uploader"
import { BannerPicker } from "./banner-picker"
import { ProfileCard } from "./profile-card"
import { createProfileSchema, GOAL_SUGGESTIONS, type ProfileFormValues } from "./profile-schema"
import { StackSelect } from "./stack-select"

function toFormValues(user: User): ProfileFormValues {
  return {
    name: user.name,
    username: user.username,
    avatar: user.avatar,
    banner: user.banner,
    bio: user.bio,
    city: user.city,
    goal: user.goal,
    stack: user.stack,
    links: { ...user.links },
    preferences: { ...user.preferences },
  }
}

export function ProfileForm({ user }: { user: User }) {
  const { setTheme } = useTheme()
  const schema = useMemo(() => createProfileSchema(user.id), [user.id])
  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(schema),
    defaultValues: toFormValues(user),
    mode: "onTouched",
  })
  const { isDirty, isSubmitting } = form.formState

  async function onSubmit(values: ProfileFormValues) {
    try {
      const updated = await userService.updateProfile(values)
      form.reset(toFormValues(updated))
      setTheme(values.preferences.theme)
      toast.success("Perfil atualizado! ✨", { description: "Suas alterações já estão visíveis para a comunidade." })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível salvar.")
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit, () => toast.error("Revise os campos destacados."))} noValidate className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <div className="min-w-0 space-y-6">
        <Card className="gap-5 px-5 sm:px-6">
          <CardHeader className="px-0">
            <CardTitle>Informações básicas</CardTitle>
            <CardDescription>Como você aparece para outros alunos.</CardDescription>
          </CardHeader>
          <CardContent className="px-0">
            <FieldGroup>
              <Controller
                control={form.control}
                name="avatar"
                render={({ field }) => (
                  <Field>
                    <FieldTitle>Foto de perfil</FieldTitle>
                    <AvatarUploader value={field.value} name={form.getValues("name")} onChange={(v) => field.onChange(v)} />
                  </Field>
                )}
              />
              <div className="grid gap-5 sm:grid-cols-2">
                <Controller
                  control={form.control}
                  name="name"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="profile-name">Nome de exibição</FieldLabel>
                      <Input id="profile-name" autoComplete="name" aria-invalid={fieldState.invalid} {...field} />
                      <FieldError errors={[fieldState.error]} />
                    </Field>
                  )}
                />
                <UsernameField control={form.control} currentUserId={user.id} originalUsername={user.username} />
              </div>
              <Controller
                control={form.control}
                name="bio"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <div className="flex items-center justify-between">
                      <FieldLabel htmlFor="profile-bio">Bio</FieldLabel>
                      <span className={cn("font-mono text-xs text-muted-foreground", field.value.length > 160 && "text-destructive")} aria-live="polite">
                        {field.value.length}/160
                      </span>
                    </div>
                    <Textarea id="profile-bio" rows={3} placeholder="Conte um pouco sobre você e o que está estudando..." aria-invalid={fieldState.invalid} {...field} />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
              <div className="grid gap-5 sm:grid-cols-2">
                <Controller
                  control={form.control}
                  name="city"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="profile-city">Cidade</FieldLabel>
                      <Input id="profile-city" placeholder="São Paulo, SP" autoComplete="address-level2" aria-invalid={fieldState.invalid} {...field} />
                      <FieldError errors={[fieldState.error]} />
                    </Field>
                  )}
                />
                <Controller
                  control={form.control}
                  name="goal"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="profile-goal">Cargo ou objetivo</FieldLabel>
                      <Input id="profile-goal" list="goal-suggestions" placeholder="Buscando primeira vaga" aria-invalid={fieldState.invalid} {...field} />
                      <datalist id="goal-suggestions">
                        {GOAL_SUGGESTIONS.map((goal) => (
                          <option key={goal} value={goal} />
                        ))}
                      </datalist>
                      <FieldError errors={[fieldState.error]} />
                    </Field>
                  )}
                />
              </div>
            </FieldGroup>
          </CardContent>
        </Card>

        <Card className="gap-5 px-5 sm:px-6">
          <CardHeader className="px-0">
            <CardTitle>Capa do perfil</CardTitle>
            <CardDescription>Escolha um gradiente pronto ou envie uma imagem.</CardDescription>
          </CardHeader>
          <CardContent className="px-0">
            <Controller control={form.control} name="banner" render={({ field }) => <BannerPicker value={field.value} onChange={field.onChange} />} />
          </CardContent>
        </Card>

        <Card className="gap-5 px-5 sm:px-6">
          <CardHeader className="px-0">
            <CardTitle>Stack e links</CardTitle>
            <CardDescription>Mostre o que você já sabe e onde encontrar seus projetos.</CardDescription>
          </CardHeader>
          <CardContent className="px-0">
            <FieldGroup>
              <Controller
                control={form.control}
                name="stack"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="profile-stack">Tecnologias</FieldLabel>
                    <StackSelect id="profile-stack" value={field.value} onChange={field.onChange} />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
              {(
                [
                  { name: "links.github", label: "GitHub", icon: FolderGit2, placeholder: "https://github.com/seu-usuario" },
                  { name: "links.linkedin", label: "LinkedIn", icon: Briefcase, placeholder: "https://linkedin.com/in/seu-perfil" },
                  { name: "links.portfolio", label: "Portfólio", icon: Globe, placeholder: "https://seuportfolio.dev" },
                ] as const
              ).map(({ name, label, icon: Icon, placeholder }) => (
                <Controller
                  key={name}
                  control={form.control}
                  name={name}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor={`profile-${name}`}>{label}</FieldLabel>
                      <InputGroup>
                        <InputGroupAddon>
                          <Icon />
                        </InputGroupAddon>
                        <InputGroupInput id={`profile-${name}`} type="url" placeholder={placeholder} aria-invalid={fieldState.invalid} {...field} />
                      </InputGroup>
                      <FieldError errors={[fieldState.error]} />
                    </Field>
                  )}
                />
              ))}
            </FieldGroup>
          </CardContent>
        </Card>

        <Card className="gap-5 px-5 sm:px-6">
          <CardHeader className="px-0">
            <CardTitle>Preferências</CardTitle>
            <CardDescription>Aparência, notificações e privacidade.</CardDescription>
          </CardHeader>
          <CardContent className="px-0">
            <FieldGroup>
              <Controller
                control={form.control}
                name="preferences.theme"
                render={({ field }) => (
                  <Field>
                    <FieldTitle>Tema</FieldTitle>
                    <RadioGroup value={field.value} onValueChange={field.onChange} className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { value: "light", label: "Claro", icon: Sun },
                          { value: "dark", label: "Escuro", icon: Moon },
                          { value: "system", label: "Sistema", icon: Monitor },
                        ] as const
                      ).map(({ value, label, icon: Icon }) => (
                        <FieldLabel
                          key={value}
                          htmlFor={`theme-${value}`}
                          className="cursor-pointer flex-col items-center gap-2 rounded-xl border p-3 has-data-[state=checked]:border-primary has-data-[state=checked]:bg-primary/10"
                        >
                          <RadioGroupItem value={value} id={`theme-${value}`} className="sr-only" />
                          <Icon className="size-5" aria-hidden />
                          <span className="text-sm">{label}</span>
                        </FieldLabel>
                      ))}
                    </RadioGroup>
                  </Field>
                )}
              />
              <PreferenceSwitch control={form.control} name="preferences.emailNotifications" title="Notificações por e-mail" description="Respostas aos seus posts e lembretes de eventos." />
              <PreferenceSwitch control={form.control} name="preferences.weeklyDigest" title="Resumo semanal" description="Um e-mail por semana com os destaques da comunidade." />
              <PreferenceSwitch
                control={form.control}
                name="preferences.publicProfile"
                title="Perfil público"
                description="Quando desativado, apenas você e a equipe veem seu perfil."
              />
            </FieldGroup>
          </CardContent>
        </Card>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
        <p className="font-mono text-xs text-muted-foreground">{"// pré-visualização ao vivo"}</p>
        <LivePreview control={form.control} xp={user.xp} tier={publicTier(user)} />
        <div className="flex gap-2">
          <Button type="button" variant="outline" className="flex-1" disabled={!isDirty || isSubmitting} onClick={() => form.reset(toFormValues(user))}>
            <RotateCcw /> Descartar
          </Button>
          <Button type="submit" className="flex-1" disabled={!isDirty || isSubmitting}>
            {isSubmitting ? <Spinner /> : <Save />} Salvar
          </Button>
        </div>
        {isDirty && <p className="text-center text-xs text-amber-500">Você tem alterações não salvas.</p>}
      </aside>
    </form>
  )
}

function LivePreview({ control, xp, tier }: { control: Control<ProfileFormValues>; xp: number; tier: PlanTier }) {
  const values = useWatch({ control })
  return (
    <ProfileCard
      tier={tier}
      data={{
        name: values.name ?? "",
        username: values.username ?? "",
        avatar: values.avatar ?? null,
        banner: values.banner ?? "violet",
        bio: values.bio ?? "",
        city: values.city ?? "",
        goal: values.goal ?? "",
        stack: (values.stack ?? []).filter((s): s is string => Boolean(s)),
        links: { github: values.links?.github ?? "", linkedin: values.links?.linkedin ?? "", portfolio: values.links?.portfolio ?? "" },
        xp,
      }}
    />
  )
}

function UsernameField({ control, currentUserId, originalUsername }: { control: Control<ProfileFormValues>; currentUserId: string; originalUsername: string }) {
  const username = useWatch({ control, name: "username" })
  const debounced = useDebouncedValue(username.trim().toLowerCase(), 400)
  const [status, setStatus] = useState<{ value: string; available: boolean } | null>(null)

  useEffect(() => {
    if (debounced.length < 3 || debounced === originalUsername || !/^[a-z0-9._]+$/.test(debounced)) return
    let cancelled = false
    userService.isUsernameAvailable(debounced, currentUserId).then((available) => {
      if (!cancelled) setStatus({ value: debounced, available })
    })
    return () => {
      cancelled = true
    }
  }, [debounced, currentUserId, originalUsername])

  const current = status?.value === debounced && debounced !== originalUsername ? status : null
  const checking = debounced !== username.trim().toLowerCase() || (debounced !== originalUsername && debounced.length >= 3 && !current)

  return (
    <Controller
      control={control}
      name="username"
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor="profile-username">Username</FieldLabel>
          <InputGroup>
            <InputGroupAddon>
              <AtSign />
            </InputGroupAddon>
            <InputGroupInput id="profile-username" autoComplete="username" aria-invalid={fieldState.invalid} aria-describedby="username-status" {...field} />
            <InputGroupAddon align="inline-end">
              <InputGroupText id="username-status" aria-live="polite">
                {username === originalUsername ? null : checking ? (
                  <Spinner className="size-3.5" />
                ) : current?.available ? (
                  <>
                    <CircleCheck className="text-success" /> <span className="sr-only">Disponível</span>
                  </>
                ) : current ? (
                  <>
                    <CircleX className="text-destructive" /> <span className="sr-only">Indisponível</span>
                  </>
                ) : null}
              </InputGroupText>
            </InputGroupAddon>
          </InputGroup>
          {!fieldState.error && current && <FieldDescription className={current.available ? "text-success" : "text-destructive"}>{current.available ? "Disponível ✓" : "Já está em uso."}</FieldDescription>}
          <FieldError errors={[fieldState.error]} />
        </Field>
      )}
    />
  )
}

function PreferenceSwitch({
  control,
  name,
  title,
  description,
}: {
  control: Control<ProfileFormValues>
  name: "preferences.emailNotifications" | "preferences.weeklyDigest" | "preferences.publicProfile"
  title: string
  description: string
}) {
  const id = `pref-${name.split(".")[1]}`
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <Field orientation="horizontal" className="rounded-xl border p-4">
          <FieldContent>
            <FieldTitle>
              <label htmlFor={id}>{title}</label>
            </FieldTitle>
            <FieldDescription>{description}</FieldDescription>
          </FieldContent>
          <Switch id={id} checked={field.value} onCheckedChange={field.onChange} />
        </Field>
      )}
    />
  )
}
