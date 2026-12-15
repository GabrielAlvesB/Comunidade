import { z } from "zod"

import { userService } from "@/lib/services"

function optionalUrl(host?: { domain: string; label: string }) {
  return z
    .string()
    .trim()
    .refine(
      (value) => {
        if (!value) return true
        try {
          const url = new URL(value)
          if (!/^https?:$/.test(url.protocol)) return false
          return host ? url.hostname === host.domain || url.hostname.endsWith(`.${host.domain}`) : true
        } catch {
          return false
        }
      },
      { error: host ? `Informe um link válido do ${host.label} (https://${host.domain}/...)` : "Informe uma URL válida, começando com https://" },
    )
}

/** Profile form schema. Username availability is checked against the fake users list. */
export function createProfileSchema(currentUserId: string) {
  return z.object({
    name: z
      .string()
      .trim()
      .min(3, { error: "O nome deve ter pelo menos 3 caracteres." })
      .max(50, { error: "O nome pode ter no máximo 50 caracteres." }),
    username: z
      .string()
      .trim()
      .toLowerCase()
      .min(3, { error: "O @username deve ter pelo menos 3 caracteres." })
      .max(20, { error: "O @username pode ter no máximo 20 caracteres." })
      .regex(/^[a-z0-9._]+$/, { error: "Use apenas letras minúsculas, números, ponto (.) e underline (_)." })
      .refine((value) => userService.isUsernameAvailable(value, currentUserId), { error: "Esse @username já está em uso. Tente outro." }),
    avatar: z.string().nullable(),
    banner: z.string().min(1),
    bio: z.string().max(160, { error: "A bio pode ter no máximo 160 caracteres." }),
    city: z.string().trim().max(60, { error: "Máximo de 60 caracteres." }),
    goal: z.string().trim().max(60, { error: "Máximo de 60 caracteres." }),
    stack: z.array(z.string()).max(12, { error: "Selecione no máximo 12 tecnologias." }),
    links: z.object({
      github: optionalUrl({ domain: "github.com", label: "GitHub" }),
      linkedin: optionalUrl({ domain: "linkedin.com", label: "LinkedIn" }),
      portfolio: optionalUrl(),
    }),
    preferences: z.object({
      theme: z.enum(["dark", "light", "system"]),
      emailNotifications: z.boolean(),
      weeklyDigest: z.boolean(),
      publicProfile: z.boolean(),
    }),
  })
}

export type ProfileFormValues = z.infer<ReturnType<typeof createProfileSchema>>

export const GOAL_SUGGESTIONS = [
  "Buscando primeira vaga",
  "Migrando de carreira",
  "Desenvolvedor(a) Júnior",
  "Desenvolvedor(a) Pleno",
  "Freelancer",
  "Estudante",
]
