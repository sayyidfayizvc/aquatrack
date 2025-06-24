
import { z } from "zod";
import { type Customer, customerSchema } from "@/components/customers/schema";
import { type Report, reportSchema } from "@/components/reports/schema";
import { type Transaction, transactionSchema } from "@/components/financials/schema";
import { 
    type InventoryState, inventoryStateSchema, 
    type ItemPurchase, itemPurchaseSchema, 
    type RefillEntry, refillEntrySchema 
} from "@/lib/inventory";
import { dailyReports as seedReports, financialTransactions as seedTransactions } from "@/lib/data";

const DAILY_REPORTS_KEY = "dailyReports";
const INVENTORY_STATE_KEY = "inventoryState";
const ITEM_PURCHASE_HISTORY_KEY = "itemPurchaseHistory";
const REFILL_HISTORY_KEY = "refillHistory";
const TRANSACTIONS_KEY = "financialTransactions";


// --- Generic Storage Functions ---
function getStoredData<T>(key: string, schema: z.ZodType<T[]>, seedData: T[]): T[] {
    if (typeof window === "undefined") {
        return seedData;
    }
    const storedData = localStorage.getItem(key);
    if (storedData) {
        try {
            const parsedData = JSON.parse(storedData);
            const validatedData = schema.parse(parsedData);
            
            // This logic ensures seed data is included if not already present, useful for development
            if (seedData.length > 0 && 'id' in seedData[0]) {
                const allIds = new Set(validatedData.map((item: any) => item.id));
                const itemsToPrepend = seedData.filter((item: any) => !allIds.has(item.id));
                const combinedData = [...itemsToPrepend, ...validatedData];
                 if(itemsToPrepend.length > 0) {
                    saveStoredData(key, combinedData);
                }
                return combinedData;
            }
            return validatedData;

        } catch (e) {
            console.error(`Error parsing ${key} from localStorage, seeding with initial data.`, e);
            saveStoredData(key, seedData);
            return seedData;
        }
    }
    saveStoredData(key, seedData);
    return seedData;
}

function saveStoredData<T>(key: string, data: T[]) {
    if (typeof window === "undefined") return;
    localStorage.setItem(key, JSON.stringify(data));
}

// --- Customer Functions ---

export async function getCustomers(): Promise<Customer[]> {
    const response = await fetch('/api/customers');
    if (!response.ok) {
        throw new Error('Failed to fetch customers');
    }
    return response.json();
}

export async function saveCustomer(customer: Customer): Promise<Customer> {
    const response = await fetch('/api/customers', {
        method: customer.id.startsWith('CUST_NEW') ? 'POST' : 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(customer),
    });
    if (!response.ok) {
        throw new Error('Failed to save customer');
    }
    return response.json();
}

export async function deleteCustomer(customerId: string): Promise<void> {
    const response = await fetch('/api/customers', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: customerId }),
    });
    if (!response.ok) {
        throw new Error('Failed to delete customer');
    }
}


// --- Report Functions ---

export function getStoredReports(): Report[] {
    return getStoredData(DAILY_REPORTS_KEY, z.array(reportSchema), seedReports);
}

export function saveReports(reports: Report[]) {
    saveStoredData(DAILY_REPORTS_KEY, reports);
}

// --- Transaction Functions ---
export function getStoredTransactions(): Transaction[] {
    return getStoredData(TRANSACTIONS_KEY, z.array(transactionSchema), seedTransactions);
}

export function saveTransactions(transactions: Transaction[]) {
    saveStoredData(TRANSACTIONS_KEY, transactions);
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
