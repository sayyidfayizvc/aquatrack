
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

// This preprocessor handles cases where a field that should be an array is null or undefined.
const emptyArrayPreprocessor = (val: unknown) => val ?? [];

// This schema is designed for READING data and is very lenient.
// It uses .catch() and .default() to handle malformed or missing data from any source,
// preventing the app from crashing.
export const reportSchema = z.object({
  id: z.string(),
  date: z.preprocess(reportDatePreprocessor, z.string()).catch(format(new Date(), "yyyy-MM-dd")),
  salesmanName: z.string().catch("Unknown Salesman"),
  
  cashSaleCans: z.coerce.number().catch(0),
  loadedCans: z.coerce.number().catch(0),
  emptyCansReturned: z.coerce.number().catch(0),
  balanceCashReturned: z.coerce.number().catch(0),
  
  foodExpense: z.coerce.number().optional().default(0),
  dieselExpense: z.coerce.number().optional().default(0),
  commissionPaid: z.coerce.number().optional().default(0),

  creditSales: z.preprocess(emptyArrayPreprocessor, z.array(z.object({
      customerId: z.string(),
      cans: z.coerce.number().catch(0),
  }))),

  gpaySales: z.preprocess(emptyArrayPreprocessor, z.array(z.object({
      customerId: z.string(),
      cans: z.coerce.number().catch(0),
  }))),

  creditPayments: z.preprocess(emptyArrayPreprocessor, z.array(z.object({
      customerId: z.string(),
      amount: z.coerce.number().catch(0),
  }))),

  newConnections: z.preprocess(emptyArrayPreprocessor, z.array(z.object({
      customerId: z.string(),
      amount: z.coerce.number().catch(0),
  }))),

  creditReturns: z.preprocess(emptyArrayPreprocessor, z.array(z.object({
      customerId: z.string(),
      cans: z.coerce.number().catch(0),
  }))),
  
  disconnections: z.preprocess(emptyArrayPreprocessor, z.array(z.object({
      customerId: z.string().optional(),
      cansReturned: z.coerce.number().catch(0),
      depositReturned: z.coerce.number().catch(0),
  }))),
});


export type Report = z.infer<typeof reportSchema>
