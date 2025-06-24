
import { z } from "zod";
import { type Report } from "@/components/reports/schema";
import { getStoredReports } from "@/lib/storage";

// Schema for a single item purchase (can/dispenser/stand)
export const itemPurchaseSchema = z.object({
    id: z.string(),
    date: z.preprocess((arg) => {
        if (typeof arg == "string" || arg instanceof Date) return new Date(arg);
    }, z.date()),
    itemType: z.enum(['can', 'dispenser', 'stand']),
    quantity: z.coerce.number().positive("Must be a positive number"),
    totalCost: z.coerce.number().min(0, "Cost cannot be negative"),
    paid: z.boolean(),
});
export type ItemPurchase = z.infer<typeof itemPurchaseSchema>;

// Schema for a single refill entry
export const refillEntrySchema = z.object({
    id: z.string(),
    date: z.preprocess((arg) => {
        if (typeof arg == "string" || arg instanceof Date) return new Date(arg);
    }, z.date()),
    quantity: z.coerce.number().positive("Must be a positive number"),
    totalCost: z.coerce.number().min(0, "Cost cannot be negative"),
    paid: z.boolean(),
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

export function calculateCansWithCustomers(): number {
    const reports = getStoredReports();
    const totalCreditCans = reports.reduce((sum, report) => {
        return sum + report.creditSales.reduce((acc, sale) => acc + sale.cans, 0);
    }, 0);

    const totalReturnedCans = reports.reduce((sum, report) => {
        return sum + report.creditReturns.reduce((acc, cr) => acc + cr.cans, 0);
    }, 0);

    return totalCreditCans - totalReturnedCans;
}
