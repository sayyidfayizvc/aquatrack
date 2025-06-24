
import { z } from "zod";
import { getReports } from "@/lib/storage";

const firestoreDatePreprocessor = (arg: any) => {
    if (arg && typeof arg.toDate === 'function') {
        return arg.toDate();
    }
    if (typeof arg === 'string' || arg instanceof Date) {
        return new Date(arg);
    }
    return arg;
};

// Schema for a single item purchase (can/dispenser/stand)
export const itemPurchaseSchema = z.object({
    id: z.string(),
    date: z.preprocess(firestoreDatePreprocessor, z.date()),
    itemType: z.enum(['can', 'dispenser', 'stand']),
    quantity: z.coerce.number().positive("Must be a positive number"),
    totalCost: z.coerce.number().min(0, "Cost cannot be negative"),
    paid: z.coerce.boolean(),
});
export type ItemPurchase = z.infer<typeof itemPurchaseSchema>;

// Schema for a single refill entry
export const refillEntrySchema = z.object({
    id: z.string(),
    date: z.preprocess(firestoreDatePreprocessor, z.date()),
    quantity: z.coerce.number().positive("Must be a positive number"),
    totalCost: z.coerce.number().min(0, "Cost cannot be negative"),
    paid: z.coerce.boolean(),
});
export type RefillEntry = z.infer<typeof refillEntrySchema>;


// Schema for manually managed inventory state
export const inventoryStateSchema = z.object({
    totalStockCans: z.coerce.number().min(0),
    damagedCans: z.coerce.number().min(0),
    dispensers: z.coerce.number().min(0),
    stands: z.coerce.number().min(0),
});
export type InventoryState = z.infer<typeof inventoryStateSchema>;

// --- Calculation Functions ---

export async function calculateCansWithCustomers(): Promise<number> {
    try {
        const reports = await getReports();
        const totalCreditCans = reports.reduce((sum, report) => {
            const creditCans = Array.isArray(report.creditSales) ? report.creditSales.reduce((acc, sale) => acc + sale.cans, 0) : 0;
            return sum + creditCans;
        }, 0);

        const totalReturnedCans = reports.reduce((sum, report) => {
            const returnedCans = Array.isArray(report.creditReturns) ? report.creditReturns.reduce((acc, cr) => acc + cr.cans, 0) : 0;
            return sum + returnedCans;
        }, 0);

        return totalCreditCans - totalReturnedCans;
    } catch (error) {
        console.error("Failed to calculate cans with customers:", error);
        return 0; // Return 0 or handle error as appropriate
    }
}
