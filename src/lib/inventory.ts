
import { z } from "zod";
import { type Report, reportSchema } from "@/components/reports/schema";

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

const INVENTORY_STATE_KEY = "inventoryState";
const ITEM_PURCHASE_HISTORY_KEY = "itemPurchaseHistory";
const REFILL_HISTORY_KEY = "refillHistory";

// --- LocalStorage Functions ---

export function getStoredInventoryState(): InventoryState {
    if (typeof window === "undefined") {
        return { totalStockCans: 1000, damagedCans: 0, dispensers: 10, stands: 5 };
    }
    const storedData = localStorage.getItem(INVENTORY_STATE_KEY);
    if (storedData) {
        try {
            return inventoryStateSchema.parse(JSON.parse(storedData));
        } catch (e) {
            console.error("Error parsing inventory state, using default.", e);
        }
    }
    const defaultState = { totalStockCans: 1000, damagedCans: 0, dispensers: 10, stands: 5 };
    localStorage.setItem(INVENTORY_STATE_KEY, JSON.stringify(defaultState));
    return defaultState;
}

export function saveInventoryState(state: InventoryState) {
    if (typeof window === "undefined") return;
    localStorage.setItem(INVENTORY_STATE_KEY, JSON.stringify(state));
}

export function getStoredItemPurchaseHistory(): ItemPurchase[] {
    if (typeof window === "undefined") return [];
    const storedData = localStorage.getItem(ITEM_PURCHASE_HISTORY_KEY);
    if (storedData) {
        try {
            const rawData = JSON.parse(storedData);
            if (!Array.isArray(rawData)) {
                throw new Error("Stored item purchase history is not an array.");
            }
            
            const validatedData = rawData.map(item => {
                const result = itemPurchaseSchema.safeParse(item);
                if (result.success) {
                    return result.data;
                } else {
                    console.warn("Discarding invalid item purchase entry:", result.error);
                    return null;
                }
            }).filter((item): item is ItemPurchase => item !== null);

            if (validatedData.length < rawData.length) {
                console.log("Cleaned corrupt entries from item purchase history.");
                saveItemPurchaseHistory(validatedData);
            }

            return validatedData;
        } catch (e) {
            console.error("Error parsing item purchase history, clearing corrupt data.", e);
            if (typeof window !== "undefined") {
                localStorage.removeItem(ITEM_PURCHASE_HISTORY_KEY);
            }
        }
    }
    return [];
}

export function saveItemPurchaseHistory(history: ItemPurchase[]) {
    if (typeof window === "undefined") return;
    localStorage.setItem(ITEM_PURCHASE_HISTORY_KEY, JSON.stringify(history));
}

export function getStoredRefillHistory(): RefillEntry[] {
    if (typeof window === "undefined") return [];
    const storedData = localStorage.getItem(REFILL_HISTORY_KEY);
    if (storedData) {
        try {
            const rawData = JSON.parse(storedData);
            if (!Array.isArray(rawData)) {
                throw new Error("Stored refill history is not an array.");
            }

            const validatedData = rawData.map(item => {
                const result = refillEntrySchema.safeParse(item);
                if (result.success) {
                    return result.data;
                } else {
                    console.warn("Discarding invalid refill entry:", result.error);
                    return null;
                }
            }).filter((item): item is RefillEntry => item !== null);

            if (validatedData.length < rawData.length) {
                console.log("Cleaned corrupt entries from refill history.");
                saveRefillHistory(validatedData);
            }

            return validatedData;

        } catch (e) {
            console.error("Error parsing refill history, clearing corrupt data.", e);
             if (typeof window !== "undefined") {
                localStorage.removeItem(REFILL_HISTORY_KEY);
            }
        }
    }
    return [];
}

export function saveRefillHistory(history: RefillEntry[]) {
    if (typeof window === "undefined") return;
    localStorage.setItem(REFILL_HISTORY_KEY, JSON.stringify(history));
}


// --- Calculation Functions ---

function getStoredReports(): Report[] {
    if (typeof window === "undefined") {
        return [];
    }
    const storedData = localStorage.getItem("dailyReports");
    if (storedData) {
        try {
            return z.array(reportSchema).parse(JSON.parse(storedData));
        } catch (e) {
            return [];
        }
    }
    return [];
}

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
