
import { z } from "zod"

export const userSchema = z.object({
  id: z.string(),
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email address"),
  role: z.enum(['salesman', 'manager']),
  active: z.coerce.boolean().default(true),
});

export type UserData = z.infer<typeof userSchema>;
