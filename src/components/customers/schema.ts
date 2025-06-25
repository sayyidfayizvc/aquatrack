import { z } from "zod"

// This schema is for READING data. It's lenient to handle malformed or legacy data.
// It uses .catch() to provide default values for fields that fail validation,
// preventing the app from crashing if another app saves data in an unexpected format.
export const customerSchema = z.object({
  id: z.string(),
  name: z.string().min(1, "Name cannot be empty").catch("Unnamed Customer"),
  phone: z.string().optional().nullable(),
  area: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  pricePerCan: z.coerce.number().positive("Price must be positive").catch(70),
  active: z.coerce.boolean().catch(true),
  creditBalance: z.coerce.number().catch(0),
  gpayBalance: z.coerce.number().catch(0),
})

export type Customer = z.infer<typeof customerSchema>
