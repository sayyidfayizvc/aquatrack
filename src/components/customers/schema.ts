import { z } from "zod"

// This schema is for READING data. It's more lenient to handle legacy data.
export const customerSchema = z.object({
  id: z.string(),
  name: z.string().min(1, 'Name is required'),
  phone: z.string().optional(),
  area: z.string().optional(),
  address: z.string().optional(),
  pricePerCan: z.coerce.number().positive('Price must be positive').default(70),
  active: z.coerce.boolean().default(true),
})

export type Customer = z.infer<typeof customerSchema>
