
import { z } from "zod"
import { format } from "date-fns";

const reportDatePreprocessor = (arg: any) => {
    if (typeof arg === 'string') {
        // It might be a full ISO string from older versions or already yyyy-MM-dd.
        // Let's ensure it's just the date part.
        return arg.substring(0, 10);
    }
    if (arg && typeof arg.toDate === 'function') {
        // Firestore Timestamp object
        return format(arg.toDate(), "yyyy-MM-dd");
    }
    if (arg instanceof Date) {
        // Javascript Date object
        return format(arg, "yyyy-MM-dd");
    }
    // Return as is for zod to handle other types of errors
    return arg;
};

// We use a preprocessor to handle both new string dates and old Firestore timestamp dates.
export const reportSchema = z.object({
  id: z.string(),
  date: z.preprocess(reportDatePreprocessor, z.string()),
  salesmanName: z.string(),
  cashSaleCans: z.number(),
  loadedCans: z.number(),
  emptyCansReturned: z.number(),
  balanceCashReturned: z.number(),
  foodExpense: z.number().default(0),
  dieselExpense: z.number().default(0),
  commissionPaid: z.number().default(0),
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
      customerId: z.string().optional(),
      cansReturned: z.coerce.number().min(0, "Cans returned cannot be negative"),
      depositReturned: z.coerce.number().min(0, "Deposit returned cannot be negative"),
  })).optional(),
});


export type Report = z.infer<typeof reportSchema>
