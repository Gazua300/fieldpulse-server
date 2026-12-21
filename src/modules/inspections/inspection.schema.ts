import { z } from "zod"

export const createInspectionSchema = z.object({
  title: z.string({ error: "O título da inspeção deve ser um texto" })
    .trim()
    .min(3, { error: "O título da inspeção deve ter pelo menos 3 caracteres" })
    .max(200, { error: "O título da inspeção deve ter no máximo 200 caracteres" }),
  description: z.string({ error: "A descrição deve ser um texto" })
    .trim()
    .max(5000, { error: "A descrição deve ter no máximo 5000 caracteres" })
    .nullable()
    .optional(),
  latitude: z.number({ error: "A latitude deve ser um número" })
    .min(-90, { error: "A latitude deve ser igual ou superior a -90" })
    .max(90, { error: "A latitude deve ser igual ou inferior a 90" })
    .nullable()
    .optional(),
  longitude: z.number({ error: "A longitude deve ser um número" })
    .min(-180, { error: "A longitude deve ser igual ou superior a -180" })
    .max(180, { error: "A longitude deve ser igual ou inferior a 180" })
    .nullable()
    .optional(),
  photoUrl: z.url({ error: "A URL da foto é inválida" }).nullable().optional(),
  signatureUrl: z.url({ error: "A URL da assinatura digital é inválida" }).nullable().optional(),
}, { error: "Os dados da inspeção são inválidos" })

export const updateInspectionSchema = createInspectionSchema.partial()

export const inspectionIdSchema = z.object({
  id: z.uuid({ error: "O identificador da inspeção deve ser um UUID válido" }),
}, { error: "Os dados da inspeção são inválidos" })

export type CreateInspectionInput = z.infer<typeof createInspectionSchema>
export type UpdateInspectionInput = z.infer<typeof updateInspectionSchema>