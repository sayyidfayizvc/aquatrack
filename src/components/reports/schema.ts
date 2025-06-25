
import { z } from "zod"

// We no longer use a preprocessor for dates in reports, as we store them as strings.
export const reportSchema = z.object({
  id: z.string(),
  date: z.string(),
  salesmanName: z.string(),
  cashSaleCans: z.number(),
  loadedCans: z.number(),
  emptyCansReturned: z.number(),
  balanceCashReturned: z.number(),
  foodExpense: z.number(),
  dieselExpense: z.number(),
  commissionPaid: z.number(),
  creditSales: z.array(z.object({
      customerId: z.string(),
      cans: z.number(),
  })),
  gpaySales: z.array(z.object({
      customerId: z.string(),
      cans: z.number(),
  })),
  creditPayments: z.array(z.object({
      customerId: z.string(),
      amount: z.number(),
  })).optional(),
  newConnections: z.array(z.object({
      customerId: z.string(),
      amount: z.number(),
  })).optional(),
  creditReturns: z.array(z.object({
      customerId: z.string(),
      cans: z.number(),
  })).optional(), // Keep for backwards compatibility if needed, but new logic uses creditPayments
  disconnections: z.array(z.object({
      customerId: z.string().min(1, "Customer is required"),
      cansReturned: z.coerce.number().min(0, "Cans returned cannot be negative"),
      depositReturned: z.coerce.number().min(0, "Deposit returned cannot be negative"),
  })).optional(),
});


export type Report = z.infer<typeof reportSchema>
