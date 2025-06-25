
import { z } from "zod"

const firestoreDatePreprocessor = (arg: any) => {
    if (arg && typeof arg.toDate === 'function') {
        return arg.toDate();
    }
    if (typeof arg === 'string' || arg instanceof Date) {
        return new Date(arg);
    }
    return arg;
};

export const reportSchema = z.object({
  id: z.string(),
  date: z.preprocess(firestoreDatePreprocessor, z.date()),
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
});


export type Report = z.infer<typeof reportSchema>

