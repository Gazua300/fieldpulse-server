import { z } from 'zod'



export const createInvitationSchema = z.object({
    email: z.string({ error: "O e-mail deve ser um texto" })
        .trim()
        .email({ error: "Informe um endereço de e-mail válido" })
        .transform((value) => value.toLowerCase()),
    role: z.enum(['ADMIN', 'INSPECTOR', 'VIEWER'], {
        error: "O perfil informado é inválido"
    }).default('INSPECTOR')
}, { error: "Os dados do convite são inválidos" })

export type CreateInvitationInput = z.infer<typeof createInvitationSchema>

export const accpetInvitationSchema = z.object({
    token: z.string({ error: "O token do convite deve ser um texto" })
        .trim()
        .min(32, { error: "O token do convite é inválido" })
        .max(128, { error: "O token do convite é inválido" })
}, { error: "Os dados de aceitação do convite são inválidos" })

export const registerFromInvitationSchema = z.object({
    token: z.string({ error: "O token do convite deve ser um texto" })
        .trim()
        .min(32, { error: "O token do convite é inválido" })
        .max(128, { error: "O token do convite é inválido" }),
    name: z.string({ error: "O nome deve ser um texto" })
        .trim()
        .min(2, { error: "O nome deve ter pelo menos 2 caracteres" })
        .max(120, { error: "O nome deve ter no máximo 120 caracteres" }),
    password: z.string({ error: "A senha deve ser um texto" })
        .trim()
        .min(8, { error: "A senha deve ter pelo menos 8 caracteres" })
        .max(72, { error: "A senha deve ter no máximo 72 caracteres" })
}, { error: "Os dados de cadastro pelo convite são inválidos" })

export type AcceptInvitationInput = z.infer<typeof accpetInvitationSchema>
export type RegisterFromInvitationInput = z.infer<
    typeof registerFromInvitationSchema
>