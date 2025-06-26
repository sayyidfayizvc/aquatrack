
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

// This preprocessor handles cases where a field that should be an array is not an array (e.g. null or undefined).
const emptyArrayPreprocessor = (val: unknown) => Array.isArray(val) ? val : [];

// Schema for a single credit/gpay sale item
const saleItemSchema = z.object({
  customerId: z.string(),
  cans: z.coerce.number().catch(0),
});

// Schema for a single payment/connection item
const paymentItemSchema = z.object({
  customerId: z.string(),
  amount: z.coerce.number().catch(0),
});

// Schema for a disconnection item
const disconnectionItemSchema = z.object({
  customerId: z.string().optional(),
  cansReturned: z.coerce.number().catch(0),
  depositReturned: z.coerce.number().catch(0),
});

// A robust array parser that safely parses each element and filters out invalid ones
const safeArrayParser = <T extends z.ZodTypeAny>(schema: T) => {
  return z.preprocess(
    emptyArrayPreprocessor,
    z.array(z.any()).transform(items =>
      items
        .map(item => schema.safeParse(item))
        .filter((result): result is z.SafeParseSuccess<z.infer<T>> => result.success)
        .map(result => result.data)
    )
  );
};


// This schema is designed for READING data and is very lenient.
// It uses .catch() and .default() to handle malformed or missing data from any source,
// preventing the app from crashing.
export const reportSchema = z.object({
  id: z.string(),
  date: z.preprocess(reportDatePreprocessor, z.string()).catch(format(new Date(), "yyyy-MM-dd")),
  salesmanName: z.string().catch("Unknown Salesman"),
  submittedBy: z.string().optional(),
  
  cashSaleCans: z.coerce.number().catch(0),
  loadedCans: z.coerce.number().catch(0),
  emptyCansReturned: z.coerce.number().catch(0),
  balanceCashReturned: z.coerce.number().catch(0),
  
  foodExpense: z.coerce.number().optional().default(0),
  dieselExpense: z.coerce.number().optional().default(0),
  commissionPaid: z.coerce.number().optional().default(0),

  creditSales: safeArrayParser(saleItemSchema),
  gpaySales: safeArrayParser(saleItemSchema),
  creditPayments: safeArrayParser(paymentItemSchema),
  newConnections: safeArrayParser(paymentItemSchema),
  
  creditReturns: safeArrayParser(z.object({
      customerId: z.string(),
      cans: z.coerce.number().catch(0),
  })),
  
  disconnections: safeArrayParser(disconnectionItemSchema),
});


export type Report = z.infer<typeof reportSchema>
