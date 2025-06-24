
import { z } from "zod"

export const reportSchema = z.object({
  id: z.string(),
  date: z.preprocess((arg) => {
    if (typeof arg == "string" || arg instanceof Date) return new Date(arg);
  }, z.date()),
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
      amount: z.number(),
  })),
  creditReturns: z.array(z.object({
      customerId: z.string(),
      cans: z.number(),
  })),
});


export type Report = z.infer<typeof reportSchema>
