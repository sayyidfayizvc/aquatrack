
import { db } from './firebase';
import { collection, getDocs, getDoc, doc, addDoc, setDoc, deleteDoc, query, where, type Query, writeBatch } from 'firebase/firestore';
import { z } from "zod";
import { format } from 'date-fns';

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
    const result = schema.array().safeParse(items);
    if (!result.success) {
        console.error("Zod validation error in getCollection:", result.error.errors);
        return [];
    }
    return result.data;
}

async function getCollectionWithQuery<T>(q: Query, schema: z.ZodType<T>): Promise<T[]> {
    const snapshot = await getDocs(q);
    const items = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }));
    const result = schema.array().safeParse(items);
    if (!result.success) {
        console.error("Zod validation error in getCollectionWithQuery:", result.error.errors);
        return [];
    }
    return result.data;
}


async function saveDocument<T extends { id: string }>(collectionName: string, item: T, newIdPrefix: string): Promise<T> {
    const isNew = item.id.startsWith(newIdPrefix);
    const { id, ...data } = item;

    // Remove undefined properties before sending to Firestore
    Object.keys(data).forEach(key => (data as any)[key] === undefined && delete (data as any)[key]);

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
        const startDateStr = format(options.startDate, 'yyyy-MM-dd');
        const endDateStr = format(options.endDate, 'yyyy-MM-dd');
        const q = query(reportsRef, where('date', '>=', startDateStr), where('date', '<=', endDateStr));
        return getCollectionWithQuery(q, reportSchema);
    }
    const q = query(reportsRef);
    return getCollectionWithQuery(q, reportSchema);
};

export const saveReport = async (report: Report): Promise<Report> => {
    const isNew = report.id.startsWith('REP_NEW');
    const { id, ...data } = report;

    const batch = writeBatch(db);
    const customers = await getCustomers();
    const customerMap = new Map(customers.map(c => [c.id, c.name]));
    
    // Determine Report ID ahead of time to link transactions
    const reportRef = isNew ? doc(collection(db, 'reports')) : doc(db, 'reports', id);
    const finalReportId = reportRef.id;

    // On edit, we remove all old associated transactions and regenerate them to avoid duplicates.
    if (!isNew) {
        const q = query(collection(db, "transactions"), where("reportId", "==", finalReportId));
        const oldTransactions = await getDocs(q);
        oldTransactions.forEach(doc => {
            batch.delete(doc.ref);
        });
    }
    
    const reportDate = new Date(data.date + 'T00:00:00');

    // --- Calculate total amounts from report sub-arrays ---
    const totalCreditPayments = (data.creditPayments || []).reduce((sum, p) => sum + p.amount, 0);
    const totalNewConnectionFees = (data.newConnections || []).reduce((sum, p) => sum + p.amount, 0);
    const totalDepositReturned = (data.disconnections || []).reduce((sum, d) => sum + d.depositReturned, 0);
    const totalExpenses = (data.foodExpense || 0) + (data.dieselExpense || 0) + (data.commissionPaid || 0);

    // This is the cash purely from selling cans for cash.
    // It's derived from the final cash balance, accounting for all other cash movements.
    const cashFromSales = data.balanceCashReturned 
                        + totalExpenses 
                        + totalDepositReturned 
                        - totalCreditPayments 
                        - totalNewConnectionFees;


    // --- Regenerate all transactions linked to this report ---

    // Credit Payments -> Income
    if (data.creditPayments && data.creditPayments.length > 0) {
        for (const payment of data.creditPayments) {
            if (payment.amount > 0) {
                 const transactionData: Omit<Transaction, 'id'> = {
                    date: reportDate,
                    description: `Credit payment from ${customerMap.get(payment.customerId) || 'Unknown Customer'} via daily report`,
                    type: 'income',
                    category: 'Credit Payment',
                    amount: payment.amount,
                    customerId: payment.customerId,
                    reportId: finalReportId,
                };
                batch.set(doc(collection(db, 'transactions')), transactionData);
            }
        }
    }
    
    // New Connection Fees -> Income
    if (data.newConnections && data.newConnections.length > 0) {
        for (const connection of data.newConnections) {
            if (connection.amount > 0) {
                const transactionData: Omit<Transaction, 'id'> = {
                    date: reportDate,
                    description: `New connection fee from ${customerMap.get(connection.customerId) || 'Unknown Customer'}`,
                    type: 'income',
                    category: 'New Connection Fee',
                    amount: connection.amount,
                    customerId: connection.customerId,
                    reportId: finalReportId,
                };
                batch.set(doc(collection(db, 'transactions')), transactionData);
            }
        }
    }

    // Disconnections (deposit returns) -> Expense
    if (data.disconnections && data.disconnections.length > 0) {
        for (const disconnection of data.disconnections) {
            if (disconnection.depositReturned > 0) {
                const transactionData: Omit<Transaction, 'id'> = {
                    date: reportDate,
                    description: `Deposit returned to ${customerMap.get(disconnection.customerId) || 'Unknown Customer'}`,
                    type: 'expense',
                    category: 'Other',
                    amount: disconnection.depositReturned,
                    customerId: disconnection.customerId,
                    reportId: finalReportId,
                };
                batch.set(doc(collection(db, 'transactions')), transactionData);
            }
        }
    }
    
    // Cash Sales -> Income
    if (cashFromSales > 0) {
        const transactionData: Omit<Transaction, 'id'> = {
            date: reportDate,
            description: `Cash sales from daily report: ${data.salesmanName}`,
            type: 'income',
            category: 'Sales Revenue',
            amount: cashFromSales,
            reportId: finalReportId,
        };
        batch.set(doc(collection(db, 'transactions')), transactionData);
    }

    // Food Expense -> Expense
    if (data.foodExpense > 0) {
        const transactionData: Omit<Transaction, 'id'> = {
            date: reportDate,
            description: `Food expense from daily report: ${data.salesmanName}`,
            type: 'expense',
            category: 'Food Expense',
            amount: data.foodExpense,
            reportId: finalReportId,
        };
        batch.set(doc(collection(db, 'transactions')), transactionData);
    }
    
    // Diesel Expense -> Expense
    if (data.dieselExpense > 0) {
        const transactionData: Omit<Transaction, 'id'> = {
            date: reportDate,
            description: `Diesel expense from daily report: ${data.salesmanName}`,
            type: 'expense',
            category: 'Diesel Expense',
            amount: data.dieselExpense,
            reportId: finalReportId,
        };
        batch.set(doc(collection(db, 'transactions')), transactionData);
    }

    // Commission Paid -> Expense
    if (data.commissionPaid > 0) {
        const transactionData: Omit<Transaction, 'id'> = {
            date: reportDate,
            description: `Commission paid from daily report: ${data.salesmanName}`,
            type: 'expense',
            category: 'Commission',
            amount: data.commissionPaid,
            reportId: finalReportId,
        };
        batch.set(doc(collection(db, 'transactions')), transactionData);
    }

    // --- Save the report itself ---
    batch.set(reportRef, data);
    
    await batch.commit();
    return { ...report, id: finalReportId };
};

export const deleteReport = async (id: string): Promise<void> => {
    const batch = writeBatch(db);

    // Delete the report itself
    const reportRef = doc(db, 'reports', id);
    batch.delete(reportRef);

    // Find and delete all associated transactions to prevent orphaned data
    const q = query(collection(db, "transactions"), where("reportId", "==", id));
    const linkedTransactions = await getDocs(q);
    linkedTransactions.forEach(doc => {
        batch.delete(doc.ref);
    });

    await batch.commit();
};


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
        const parseResult = inventoryStateSchema.safeParse(docSnap.data());
        if (parseResult.success) {
            return parseResult.data;
        }
    }
    // Return a default state if it doesn't exist or fails parsing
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
        
        // Cans that go to customers (credit or gpay)
        const totalCansOut = reports.reduce((sum, report) => {
            const creditCans = Array.isArray(report.creditSales) ? report.creditSales.reduce((acc, sale) => acc + sale.cans, 0) : 0;
            const gpayCans = Array.isArray(report.gpaySales) ? report.gpaySales.reduce((acc, sale) => acc + sale.cans, 0) : 0;
            return sum + creditCans + gpayCans;
        }, 0);

        // Cans that are returned by customers
        const totalReturnedCans = reports.reduce((sum, report) => {
            const legacyReturned = Array.isArray(report.creditReturns) ? report.creditReturns.reduce((acc, cr) => acc + cr.cans, 0) : 0;
            const newReturned = Array.isArray(report.disconnections) ? report.disconnections.reduce((acc, d) => acc + d.cansReturned, 0) : 0;
            return sum + legacyReturned + newReturned;
        }, 0);
        
        // This is an estimation based on sales vs returns logged in reports.
        // A customer-centric inventory would be more accurate.
        return totalCansOut - totalReturnedCans;

    } catch (error) {
        console.error("Failed to calculate cans with customers:", error);
        return 0;
    }
}

// --- Data Management Functions ---
export const clearAllData = async (): Promise<void> => {
    const collectionsToDelete = ['customers', 'reports', 'transactions', 'areas', 'itemPurchases', 'refillHistory'];
    const batch = writeBatch(db);

    for (const collectionName of collectionsToDelete) {
        const q = query(collection(db, collectionName));
        const snapshot = await getDocs(q);
        snapshot.forEach(doc => {
            batch.delete(doc.ref);
        });
    }

    // Reset inventory state
    const inventoryRef = doc(db, 'state', 'inventory');
    batch.set(inventoryRef, { totalStockCans: 0, damagedCans: 0, dispensers: 0, stands: 0 });

    await batch.commit();
};
