import { z } from "zod"

export const registerSchema = z.object({
  name: z.string({ error: "O nome deve ser um texto" })
    .trim()
    .min(2, { error: "O nome deve ter pelo menos 2 caracteres" })
    .max(120, { error: "O nome deve ter no máximo 120 caracteres" }),
  email: z.string({ error: "O e-mail deve ser um texto" })
    .trim()
    .email({ error: "Informe um endereço de e-mail válido" })
    .transform((value) => value.toLowerCase()),
  password: z.string({ error: "A senha deve ser um texto" })
    .min(8, { error: "A senha deve ter pelo menos 8 caracteres" })
    .max(72, { error: "A senha deve ter no máximo 72 caracteres" }),
  organizationName: z.string({ error: "O nome da organização deve ser um texto" })
    .trim()
    .min(2, { error: "O nome da organização deve ter pelo menos 2 caracteres" })
    .max(150, { error: "O nome da organização deve ter no máximo 150 caracteres" }),
}, { error: "Os dados de cadastro são inválidos" })

export const loginSchema = z.object({
  email: z.string({ error: "O e-mail deve ser um texto" })
    .trim()
    .email({ error: "Informe um endereço de e-mail válido" })
    .transform((value) => value.toLowerCase()),
  password: z.string({ error: "A senha deve ser um texto" })
    .min(1, { error: "A senha é obrigatória" })
    .max(72, { error: "A senha deve ter no máximo 72 caracteres" }),
}, { error: "Os dados de acesso são inválidos" })

export const refreshSchema = z.object({
  refreshToken: z.string({ error: "O token de atualização deve ser um texto" })
    .min(32, { error: "O token de atualização é inválido" }),
}, { error: "Os dados de atualização da sessão são inválidos" })

export const logoutSchema = z.object({
  refreshToken: z.string({ error: "O token de atualização deve ser um texto" })
    .min(32, { error: "O token de atualização é inválido" }),
}, { error: "Os dados de encerramento da sessão são inválidos" })

export type RegisterInput = z.infer<typeof registerSchema>
export type LoginInput = z.infer<typeof loginSchema>
export type RefreshInput = z.infer<typeof refreshSchema>
export type LogoutInput = z.infer<typeof logoutSchema>
