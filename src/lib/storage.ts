
import { db } from './firebase';
import { collection, getDocs, getDoc, doc, addDoc, setDoc, deleteDoc, query, where, type Query } from 'firebase/firestore';
import { z } from "zod";

import { type Customer, customerSchema } from "@/components/customers/schema";
import { type Report, reportSchema } from "@/components/reports/schema";
import { type Transaction, transactionSchema } from "@/components/financials/schema";
import { 
    type InventoryState,
    inventoryStateSchema,
    type ItemPurchase,
    itemPurchaseSchema,
    type RefillEntry,
    refillEntrySchema,
} from "@/lib/inventory";

// --- Generic Firestore Functions ---

async function getCollection<T>(collectionName: string, schema: z.ZodType<T>): Promise<T[]> {
    const col = collection(db, collectionName);
    const snapshot = await getDocs(col);
    const items = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }));
    return schema.array().parse(items);
}

async function getCollectionWithQuery<T>(q: Query, schema: z.ZodType<T>): Promise<T[]> {
    const snapshot = await getDocs(q);
    const items = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }));
    return schema.array().parse(items);
}


async function saveDocument<T extends { id: string }>(collectionName: string, item: T, newIdPrefix: string): Promise<T> {
    const isNew = item.id.startsWith(newIdPrefix);
    const { id, ...data } = item;

    if (isNew) {
        const docRef = await addDoc(collection(db, collectionName), data);
        return { ...item, id: docRef.id };
    } else {
        await setDoc(doc(db, collectionName, id), data);
        return item;
    }
}

async function deleteDocument(collectionName: string, id: string): Promise<void> {
    await deleteDoc(doc(db, collectionName, id));
}

// --- Customer Functions ---
export const getCustomers = (): Promise<Customer[]> => getCollection('customers', customerSchema);
export const saveCustomer = (customer: Customer): Promise<Customer> => saveDocument('customers', customer, 'CUST_NEW');
export const deleteCustomer = (id: string): Promise<void> => deleteDocument('customers', id);

// --- Report Functions ---
export const getReports = (options?: { startDate?: Date, endDate?: Date }): Promise<Report[]> => {
    const reportsRef = collection(db, 'reports');
    if (options?.startDate && options?.endDate) {
        const q = query(reportsRef, where('date', '>=', options.startDate), where('date', '<=', options.endDate));
        return getCollectionWithQuery(q, reportSchema);
    }
    const q = query(reportsRef);
    return getCollectionWithQuery(q, reportSchema);
};
export const saveReport = (report: Report): Promise<Report> => saveDocument('reports', report, 'REP_NEW');
export const deleteReport = (id: string): Promise<void> => deleteDocument('reports', id);

// --- Transaction Functions ---
export const getTransactions = (): Promise<Transaction[]> => getCollection('transactions', transactionSchema);
export const saveTransaction = (transaction: Transaction): Promise<Transaction> => saveDocument('transactions', transaction, 'TXN_NEW');
export const deleteTransaction = (id: string): Promise<void> => deleteDocument('transactions', id);

// --- Area Functions ---
const areaSchema = z.object({ id: z.string(), name: z.string() });
export const getAreas = async (): Promise<string[]> => {
    const areas = await getCollection('areas', areaSchema);
    return areas.map(a => a.name);
};
export const addArea = async (name: string): Promise<{ name: string }> => {
    const newArea = { name };
    await addDoc(collection(db, 'areas'), newArea);
    return newArea;
};

// --- Inventory Functions ---
export const getInventoryState = async (): Promise<InventoryState> => {
    const docRef = doc(db, 'state', 'inventory');
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
        return inventoryStateSchema.parse(docSnap.data());
    }
    // Return a default state if it doesn't exist
    return { totalStockCans: 0, damagedCans: 0, dispensers: 0, stands: 0 };
};

export const saveInventoryState = async (state: InventoryState): Promise<InventoryState> => {
    const docRef = doc(db, 'state', 'inventory');
    await setDoc(docRef, state);
    return state;
};

export const getItemPurchases = (): Promise<ItemPurchase[]> => getCollection('itemPurchases', itemPurchaseSchema);
export const saveItemPurchase = (purchase: ItemPurchase): Promise<ItemPurchase> => saveDocument('itemPurchases', purchase, 'ITEM');

export const getRefillHistory = (): Promise<RefillEntry[]> => getCollection('refillHistory', refillEntrySchema);
export const saveRefill = (refill: RefillEntry): Promise<RefillEntry> => saveDocument('refillHistory', refill, 'REFILL');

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
        return 0;
    }
}
