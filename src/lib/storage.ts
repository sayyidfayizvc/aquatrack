
import { z } from "zod";
import { type Customer, customerSchema } from "@/components/customers/schema";
import { type Report, reportSchema } from "@/components/reports/schema";
import { 
    type InventoryState, inventoryStateSchema, 
    type ItemPurchase, itemPurchaseSchema, 
    type RefillEntry, refillEntrySchema 
} from "@/lib/inventory";
import { customers as seedCustomers, dailyReports as seedReports } from "@/lib/data";

const CUSTOMERS_KEY = "customers";
const DAILY_REPORTS_KEY = "dailyReports";
const INVENTORY_STATE_KEY = "inventoryState";
const ITEM_PURCHASE_HISTORY_KEY = "itemPurchaseHistory";
const REFILL_HISTORY_KEY = "refillHistory";

// --- Customer Functions ---

export function getStoredCustomers(): Customer[] {
    if (typeof window === "undefined") {
        return seedCustomers;
    }
    const storedData = localStorage.getItem(CUSTOMERS_KEY);
    if (storedData) {
        try {
            const storedCustomers = z.array(customerSchema).parse(JSON.parse(storedData));
            const allCustomerIds = new Set(storedCustomers.map(c => c.id));
            const customersToPrepend = seedCustomers.filter(c => !allCustomerIds.has(c.id));
            const allCustomers = [...customersToPrepend, ...storedCustomers];
            return allCustomers;
        } catch (e) {
            console.error("Error parsing customers from localStorage, seeding with initial data.", e);
            localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(seedCustomers));
            return seedCustomers;
        }
    }
    localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(seedCustomers));
    return seedCustomers;
}

export function saveCustomers(customers: Customer[]) {
    if (typeof window === "undefined") return;
    localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(customers));
}

// --- Report Functions ---

export function getStoredReports(): Report[] {
    if (typeof window === "undefined") {
        return seedReports;
    }
    const storedData = localStorage.getItem(DAILY_REPORTS_KEY);
    if (storedData) {
        try {
            const storedReports = z.array(reportSchema).parse(JSON.parse(storedData));
            const allReportIds = new Set(storedReports.map(r => r.id));
            const reportsToPrepend = seedReports.filter(r => !allReportIds.has(r.id));
            const allReports = [...reportsToPrepend, ...storedReports];
            return allReports;
        } catch (e) {
            console.error("Error parsing reports from localStorage, seeding with initial data.", e);
            localStorage.setItem(DAILY_REPORTS_KEY, JSON.stringify(seedReports));
            return seedReports;
        }
    }
    localStorage.setItem(DAILY_REPORTS_KEY, JSON.stringify(seedReports));
    return seedReports;
}

export function saveReports(reports: Report[]) {
    if (typeof window === "undefined") return;
    localStorage.setItem(DAILY_REPORTS_KEY, JSON.stringify(reports));
}

// --- Inventory State Functions ---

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

// --- Item Purchase History Functions ---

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

// --- Refill History Functions ---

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
