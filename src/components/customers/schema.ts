import { z } from "zod"

// We're keeping a simple non-relational schema here.
// In a real app, you might want to use a relational schema.
export const customerSchema = z.object({
  id: z.string(),
  name: z.string(),
  phone: z.string().optional(),
  area: z.string(),
  pricePerCan: z.number(),
  active: z.boolean(),
})

export type Customer = z.infer<typeof customerSchema>
