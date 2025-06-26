import { z } from "zod";
import { format } from "date-fns";

const firestoreDatePreprocessor = (arg: any) => {
    if (arg && typeof arg.toDate === 'function') {
        return format(arg.toDate(), "yyyy-MM-dd");
    }
    if (arg instanceof Date) {
        return format(arg, "yyyy-MM-dd");
    }
    if (typeof arg === 'string') {
        return arg.substring(0, 10);
    }
    return arg;
};

export const journeySummarySchema = z.object({
  id: z.string(),
  date: z.preprocess(firestoreDatePreprocessor, z.string()).catch(format(new Date(), "yyyy-MM-dd")),
  salesmanName: z.string().catch("Unknown Salesman"),
  vehicleNumber: z.string().catch("N/A"),
  openingKm: z.coerce.number().catch(0),
  closingKm: z.coerce.number().catch(0),
  startTime: z.string().catch("00:00"),
  endTime: z.string().catch("00:00"),
  reportId: z.string().optional(),
});

export type JourneySummary = z.infer<typeof journeySummarySchema>;
