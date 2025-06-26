import { z } from "zod";
import { format } from "date-fns";

// This preprocessor handles various date formats from Firestore.
const firestoreDatePreprocessor = (arg: any) => {
    if (!arg) return undefined;
    if (arg && typeof arg.toDate === 'function') { // Firestore Timestamp
        return format(arg.toDate(), "yyyy-MM-dd");
    }
    if (arg instanceof Date) { // JS Date
        return format(arg, "yyyy-MM-dd");
    }
    if (typeof arg === 'string') { // ISO string or "yyyy-MM-dd"
        // Return only the date part to handle full timestamps gracefully
        return arg.substring(0, 10);
    }
    return arg; // Let Zod handle other types
};

export const journeySummarySchema = z.object({
  id: z.string(),
  journeyDate: z.preprocess(firestoreDatePreprocessor, z.string()).catch(format(new Date(), "yyyy-MM-dd")),
  salesmanName: z.string().catch("Unknown Salesman"),
  salesmanId: z.string().optional(),
  
  balanceCashReturned: z.coerce.number().catch(0),
  cansSold: z.coerce.number().catch(0),
  commissionPaid: z.coerce.number().catch(0),
  dieselExpense: z.coerce.number().catch(0),
  foodExpense: z.coerce.number().catch(0),
  emptyCansCollected: z.coerce.number().catch(0),
  loadedCans: z.coerce.number().catch(0),
  newConnections: z.coerce.number().catch(0),
  
  endedAt: z.string().optional(), // Can be a full timestamp string
  
  totalCollection: z.object({
      Cash: z.coerce.number().catch(0),
  }).catch({ Cash: 0 }),
  
  reportId: z.string().optional(), // Preserving for potential linkage
});

export type JourneySummary = z.infer<typeof journeySummarySchema>;
