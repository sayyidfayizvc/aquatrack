import { z } from "zod"

// We're keeping a simple non-relational schema here.
// In a real app, you might want to use a relational schema.
export const customerSchema = z.object({
  id: z.string(),
  name: z.string().min(1, 'Name is required'),
  phone: z.string().optional(),
  area: z.string().min(1, 'Area is required'),
  pricePerCan: z.coerce.number().positive('Price must be positive'),
  active: z.coerce.boolean(),
})

export type Customer = z.infer<typeof customerSchema>
