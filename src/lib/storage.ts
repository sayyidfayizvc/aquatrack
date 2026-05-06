
import { db } from './firebase';
import { collection, getDocs, getDoc, doc, addDoc, setDoc, deleteDoc, query, where, type Query, writeBatch, increment, limit, orderBy, runTransaction } from 'firebase/firestore';
import { z } from "zod";
import { format } from 'date-fns';

import { type Customer, customerSchema } from "@/components/customers/schema";
import { type Report, reportSchema } from "@/components/reports/schema";
import { type Transaction, transactionSchema, transactionCategories } from "@/components/financials/schema";
import { 
    type InventoryState,
    inventoryStateSchema,
    type ItemPurchase,
    itemPurchaseSchema,
    type RefillEntry,
    refillEntrySchema,
} from "@/lib/inventory";
import { type JourneySummary, journeySummarySchema } from "@/components/journey-summary/schema";
import { type UserData, userSchema } from '@/components/users/schema';

// --- Generic Firestore Functions ---

async function getCollection<T>(collectionName: string, schema: z.ZodType<T>, queryOptions?: { limit?: number, orderBy?: string, orderDir?: 'asc' | 'desc' }): Promise<T[]> {
    let colRef: any = collection(db, collectionName);
    
    if (queryOptions) {
        let q = query(colRef);
        if (queryOptions.orderBy) {
            q = query(q, orderBy(queryOptions.orderBy, queryOptions.orderDir || 'desc'));
        }
        if (queryOptions.limit) {
            q = query(q, limit(queryOptions.limit));
        }
        colRef = q;
    }

    const snapshot = await getDocs(colRef);
    const items = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }));
    
    const validItems: T[] = [];
    items.forEach(item => {
        const result = schema.safeParse(item);
        if (result.success) {
            validItems.push(result.data);
        } else {
            console.warn(`Zod validation failed for an item in '${collectionName}' and it was skipped:`, {
                documentId: (item as any).id,
                errors: result.error.flatten().fieldErrors,
            });
        }
    });

    return validItems;
}

async function getCollectionWithQuery<T>(q: Query, schema: z.ZodType<T>): Promise<T[]> {
    const snapshot = await getDocs(q);
    const items = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }));
    
    const validItems: T[] = [];
    items.forEach(item => {
        const result = schema.safeParse(item);
        if (result.success) {
            validItems.push(result.data);
        } else {
            console.warn(`Zod validation failed for a queried item and it was skipped:`, {
                documentId: (item as any).id,
                errors: result.error.flatten().fieldErrors
            });
        }
    });

    return validItems;
}


async function saveDocument<T extends { id: string }>(collectionName: string, item: T, newIdPrefix: string): Promise<T> {
    const isNew = item.id.startsWith(newIdPrefix);
    const { id, ...data } = item;

    // Clean undefined fields for Firestore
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

// --- User Management Functions ---
export const getUsers = (): Promise<UserData[]> => getCollection('salesman', userSchema);
export const saveUser = (user: UserData): Promise<UserData> => saveDocument('salesman', user, 'USER_NEW');
export const deleteUser = (id: string): Promise<void> => deleteDocument('salesman', id);


// --- Report Functions ---
export const getReports = (options?: { startDate?: Date, endDate?: Date, limit?: number }): Promise<Report[]> => {
    const reportsRef = collection(db, 'reports');
    if (options?.startDate && options?.endDate) {
        const startDateStr = format(options.startDate, 'yyyy-MM-dd');
        const endDateStr = format(options.endDate, 'yyyy-MM-dd');
        let q = query(reportsRef, where('date', '>=', startDateStr), where('date', '<=', endDateStr));
        if (options.limit) q = query(q, limit(options.limit));
        return getCollectionWithQuery(q, reportSchema);
    }
    
    if (options?.limit) {
        const q = query(reportsRef, orderBy('date', 'desc'), limit(options.limit));
        return getCollectionWithQuery(q, reportSchema);
    }

    return getCollection('reports', reportSchema);
};

export const saveReport = async (report: Report): Promise<Report> => {
    const isNew = report.id.startsWith('REP_NEW');
    const { id, ...data } = report;

    // Ensure submittedBy is always set for consistency
    data.submittedBy = "Admin";

    const batch = writeBatch(db);
    const customers = await getCustomers();
    const priceMap = new Map(customers.map(c => [c.id, c.pricePerCan]));
    const avgPrice = customers.length > 0 ? customers.reduce((sum, c) => sum + c.pricePerCan, 0) / customers.length : 70;

    const reportRef = isNew ? doc(collection(db, 'reports')) : doc(db, 'reports', id);
    const finalReportId = reportRef.id;

    // Changes to track for batch update
    const balanceChanges: Map<string, { creditChange: number, gpayChange: number }> = new Map();
    let revenueChange = 0;
    let expenseChange = 0;
    let cansSoldChange = 0;
    let customerCansChange = 0;

    const updateBalanceState = (customerId: string, credit: number, gpay: number) => {
        if (!customerId) return;
        const current = balanceChanges.get(customerId) || { creditChange: 0, gpayChange: 0 };
        current.creditChange += credit;
        current.gpayChange += gpay;
        balanceChanges.set(customerId, current);
    };

    if (!isNew) {
        const oldReportSnap = await getDoc(reportRef);
        if (oldReportSnap.exists()) {
            const oldReport = reportSchema.parse({ ...oldReportSnap.data(), id: oldReportSnap.id });
            
            // Revert balances
            oldReport.creditSales.forEach(sale => updateBalanceState(sale.customerId, -(sale.cans * (priceMap.get(sale.customerId) || avgPrice)), 0));
            oldReport.gpaySales.forEach(sale => updateBalanceState(sale.customerId, 0, -(sale.cans * (priceMap.get(sale.customerId) || avgPrice))));
            (oldReport.creditPayments || []).forEach(p => updateBalanceState(p.customerId, p.amount, 0));

            const oldTotalCreditCans = oldReport.creditSales.reduce((s, c) => s + c.cans, 0);
            const oldTotalGpayCans = oldReport.gpaySales.reduce((s, c) => s + c.cans, 0);
            const oldTotalCans = oldReport.cashSaleCans + oldTotalCreditCans + oldTotalGpayCans;
            
            const oldRev = (oldReport.cashSaleCans * avgPrice) + 
                          oldReport.creditSales.reduce((acc, s) => acc + (s.cans * (priceMap.get(s.customerId) || avgPrice)), 0) +
                          oldReport.gpaySales.reduce((acc, s) => acc + (s.cans * (priceMap.get(s.customerId) || avgPrice)), 0);

            revenueChange -= oldRev;
            expenseChange -= (oldReport.foodExpense || 0) + (oldReport.dieselExpense || 0) + (oldReport.commissionPaid || 0);
            cansSoldChange -= oldTotalCans;
            customerCansChange -= (oldTotalCreditCans + oldTotalGpayCans);

            // Delete old linked transactions
            const q = query(collection(db, "transactions"), where("reportId", "==", finalReportId));
            const oldTransactions = await getDocs(q);
            oldTransactions.forEach(doc => batch.delete(doc.ref));
        }
    }
    
    // Apply new changes
    const newTotalCreditCans = data.creditSales.reduce((s, c) => s + c.cans, 0);
    const newTotalGpayCans = data.gpaySales.reduce((s, c) => s + c.cans, 0);
    const newTotalCans = data.cashSaleCans + newTotalCreditCans + newTotalGpayCans;

    const newRev = (data.cashSaleCans * avgPrice) + 
                  data.creditSales.reduce((acc, s) => acc + (s.cans * (priceMap.get(s.customerId) || avgPrice)), 0) +
                  data.gpaySales.reduce((acc, s) => acc + (s.cans * (priceMap.get(s.customerId) || avgPrice)), 0);

    revenueChange += newRev;
    expenseChange += (data.foodExpense || 0) + (data.dieselExpense || 0) + (data.commissionPaid || 0);
    cansSoldChange += newTotalCans;
    customerCansChange += (newTotalCreditCans + newTotalGpayCans);

    data.creditSales.forEach(sale => updateBalanceState(sale.customerId, sale.cans * (priceMap.get(sale.customerId) || avgPrice), 0));
    data.gpaySales.forEach(sale => updateBalanceState(sale.customerId, 0, sale.cans * (priceMap.get(sale.customerId) || avgPrice)));
    (data.creditPayments || []).forEach(p => updateBalanceState(p.customerId, -p.amount, 0));

    // Batch commit changes
    for (const [customerId, changes] of balanceChanges.entries()) {
        batch.update(doc(db, 'customers', customerId), {
            creditBalance: increment(changes.creditChange),
            gpayBalance: increment(changes.gpayChange)
        });
    }

    batch.set(doc(db, 'state', 'summary'), {
        totalRevenue: increment(revenueChange),
        totalExpenses: increment(expenseChange),
        totalCansSold: increment(cansSoldChange)
    }, { merge: true });

    batch.set(doc(db, 'state', 'inventory'), {
        cansWithCustomers: increment(customerCansChange)
    }, { merge: true });

    // Transaction Logging
    const reportDate = new Date(data.date + 'T00:00:00');
    
    // Log Cash Income
    const totalCashOut = (data.foodExpense || 0) + (data.dieselExpense || 0) + (data.commissionPaid || 0) + (data.disconnections || []).reduce((s,d) => s + d.depositReturned, 0);
    const grossCashCollected = data.balanceCashReturned + totalCashOut;
    const creditPaymentsSum = (data.creditPayments || []).reduce((s,p) => s+p.amount, 0);
    const newConnectionsSum = (data.newConnections || []).reduce((s,p) => s+p.amount, 0);
    const cashFromSales = grossCashCollected - creditPaymentsSum - newConnectionsSum;

    if (cashFromSales > 0) {
        batch.set(doc(collection(db, 'transactions')), { date: reportDate, description: `Cash sales: ${data.salesmanName}`, type: 'income', category: 'Sales Revenue', amount: cashFromSales, reportId: finalReportId });
    }
    
    // Log Payments
    (data.creditPayments || []).forEach(p => {
        batch.set(doc(collection(db, 'transactions')), { date: reportDate, description: `Credit payment: ${data.salesmanName}`, type: 'income', category: 'Credit Payment', amount: p.amount, customerId: p.customerId, reportId: finalReportId });
    });

    // Log Expenses
    if (data.foodExpense > 0) batch.set(doc(collection(db, 'transactions')), { date: reportDate, description: `Food: ${data.salesmanName}`, type: 'expense', category: 'Food Expense', amount: data.foodExpense, reportId: finalReportId });
    if (data.dieselExpense > 0) batch.set(doc(collection(db, 'transactions')), { date: reportDate, description: `Diesel: ${data.salesmanName}`, type: 'expense', category: 'Diesel Expense', amount: data.dieselExpense, reportId: finalReportId });
    if (data.commissionPaid > 0) batch.set(doc(collection(db, 'transactions')), { date: reportDate, description: `Commission: ${data.salesmanName}`, type: 'expense', category: 'Commission', amount: data.commissionPaid, reportId: finalReportId });

    batch.set(reportRef, data);
    await batch.commit();
    return { ...report, id: finalReportId };
};

export const deleteReport = async (id: string): Promise<void> => {
    const reportRef = doc(db, 'reports', id);
    const reportSnap = await getDoc(reportRef);

    if (reportSnap.exists()) {
        const batch = writeBatch(db);
        const report = reportSchema.parse({ ...reportSnap.data(), id: reportSnap.id });
        const customers = await getCustomers();
        const priceMap = new Map(customers.map(c => [c.id, c.pricePerCan]));
        const avgPrice = customers.length > 0 ? customers.reduce((sum, c) => sum + c.pricePerCan, 0) / customers.length : 70;

        const creditCans = report.creditSales.reduce((s, c) => s + c.cans, 0);
        const gpayCans = report.gpaySales.reduce((s, c) => s + c.cans, 0);
        const totalCans = report.cashSaleCans + creditCans + gpayCans;
        
        const rev = (report.cashSaleCans * avgPrice) + 
                    report.creditSales.reduce((acc, s) => acc + (s.cans * (priceMap.get(s.customerId) || avgPrice)), 0) +
                    report.gpaySales.reduce((acc, s) => acc + (s.cans * (priceMap.get(s.customerId) || avgPrice)), 0);
        const exp = (report.foodExpense || 0) + (report.dieselExpense || 0) + (report.commissionPaid || 0);

        // Revert Balances
        report.creditSales.forEach(s => batch.update(doc(db, 'customers', s.customerId), { creditBalance: increment(-(s.cans * (priceMap.get(s.customerId) || avgPrice))) }));
        report.gpaySales.forEach(s => batch.update(doc(db, 'customers', s.customerId), { gpayBalance: increment(-(s.cans * (priceMap.get(s.customerId) || avgPrice))) }));
        (report.creditPayments || []).forEach(p => batch.update(doc(db, 'customers', p.customerId), { creditBalance: increment(p.amount) }));

        // Revert Summary
        batch.set(doc(db, 'state', 'summary'), { totalRevenue: increment(-rev), totalExpenses: increment(-exp), totalCansSold: increment(-totalCans) }, { merge: true });
        batch.set(doc(db, 'state', 'inventory'), { cansWithCustomers: increment(-(creditCans + gpayCans)) }, { merge: true });

        // Cleanup
        batch.delete(reportRef);
        const q = query(collection(db, "transactions"), where("reportId", "==", id));
        const txns = await getDocs(q);
        txns.forEach(d => batch.delete(d.ref));

        await batch.commit();
    }
};

// --- Transaction Functions ---
export const getTransactions = (options?: { limit?: number }): Promise<Transaction[]> => getCollection('transactions', transactionSchema, { limit: options?.limit, orderBy: 'date' });

export const saveTransaction = async (transaction: Transaction): Promise<Transaction> => {
    const isNew = transaction.id.startsWith('TXN_NEW');
    const batch = writeBatch(db);
    let revChange = 0;
    let expChange = 0;

    if (!isNew) {
        const oldSnap = await getDoc(doc(db, 'transactions', transaction.id));
        if (oldSnap.exists()) {
            const old = transactionSchema.parse({ ...oldSnap.data(), id: oldSnap.id });
            if (old.type === 'income') revChange -= old.amount; else expChange -= old.amount;
            
            if (old.customerId) {
                let c = 0, g = 0;
                if (old.category === 'Credit Payment') c = old.amount;
                if (old.category === 'GPay Payment') g = old.amount;
                if (old.category === 'Manual Credit') c = -old.amount;
                batch.update(doc(db, 'customers', old.customerId), { creditBalance: increment(c), gpayBalance: increment(g) });
            }
        }
    }

    if (transaction.type === 'income') revChange += transaction.amount; else expChange += transaction.amount;
    if (transaction.customerId) {
        let c = 0, g = 0;
        if (transaction.category === 'Credit Payment') c = -transaction.amount;
        if (transaction.category === 'GPay Payment') g = -transaction.amount;
        if (transaction.category === 'Manual Credit') c = transaction.amount;
        batch.update(doc(db, 'customers', transaction.customerId), { creditBalance: increment(c), gpayBalance: increment(g) });
    }

    batch.set(doc(db, 'state', 'summary'), { totalRevenue: increment(revChange), totalExpenses: increment(expChange) }, { merge: true });
    
    const { id, ...data } = transaction;
    const docRef = isNew ? doc(collection(db, 'transactions')) : doc(db, 'transactions', id);
    batch.set(docRef, data);
    await batch.commit();
    return { ...transaction, id: docRef.id };
}

export const deleteTransaction = async (id: string): Promise<void> => {
    const transactionRef = doc(db, 'transactions', id);
    const snap = await getDoc(transactionRef);
    if (snap.exists()) {
        const txn = transactionSchema.parse({ ...snap.data(), id: snap.id });
        const batch = writeBatch(db);
        if (txn.type === 'income') batch.set(doc(db, 'state', 'summary'), { totalRevenue: increment(-txn.amount) }, { merge: true });
        else batch.set(doc(db, 'state', 'summary'), { totalExpenses: increment(-txn.amount) }, { merge: true });

        if (txn.customerId) {
             let c = 0, g = 0;
             if (txn.category === 'Credit Payment') c = txn.amount;
             if (txn.category === 'GPay Payment') g = txn.amount;
             if (txn.category === 'Manual Credit') c = -txn.amount;
             batch.update(doc(db, 'customers', txn.customerId), { creditBalance: increment(c), gpayBalance: increment(g) });
        }
        batch.delete(transactionRef);
        await batch.commit();
    }
};

// --- Summary and State ---
export const getSummary = async (): Promise<any> => {
    const docSnap = await getDoc(doc(db, 'state', 'summary'));
    return docSnap.exists() ? docSnap.data() : { totalRevenue: 0, totalExpenses: 0, totalCansSold: 0 };
};

export const getInventoryState = async (): Promise<InventoryState> => {
    const docSnap = await getDoc(doc(db, 'state', 'inventory'));
    return docSnap.exists() ? inventoryStateSchema.parse(docSnap.data()) : { totalStockCans: 0, damagedCans: 0, dispensers: 0, stands: 0, cansWithCustomers: 0 };
};

export const saveInventoryState = async (state: InventoryState): Promise<InventoryState> => {
    await setDoc(doc(db, 'state', 'inventory'), state, { merge: true });
    return state;
};

export const calculateCansWithCustomers = async (): Promise<number> => {
    const state = await getInventoryState();
    return (state as any).cansWithCustomers || 0;
}

export const clearAllData = async (): Promise<void> => {
    const collectionsToDelete = ['reports', 'transactions', 'itemPurchases', 'refillHistory', 'journeySummaries'];
    const batch = writeBatch(db);
    for (const name of collectionsToDelete) {
        const snap = await getDocs(query(collection(db, name)));
        snap.forEach(d => batch.delete(d.ref));
    }
    batch.set(doc(db, 'state', 'inventory'), { totalStockCans: 0, damagedCans: 0, dispensers: 0, stands: 0, cansWithCustomers: 0 });
    batch.set(doc(db, 'state', 'summary'), { totalRevenue: 0, totalExpenses: 0, totalCansSold: 0 });
    
    // Reset all customer balances to zero
    const custs = await getDocs(query(collection(db, 'customers')));
    custs.forEach(d => batch.update(d.ref, { creditBalance: 0, gpayBalance: 0 }));
    
    await batch.commit();
};

export const getItemPurchases = (): Promise<ItemPurchase[]> => getCollection('itemPurchases', itemPurchaseSchema);
export const saveItemPurchase = (p: ItemPurchase): Promise<ItemPurchase> => saveDocument('itemPurchases', p, 'ITEM');
export const getRefillHistory = (): Promise<RefillEntry[]> => getCollection('refillHistory', refillEntrySchema);
export const saveRefill = (r: RefillEntry): Promise<RefillEntry> => saveDocument('refillHistory', r, 'REFILL');
export const getJourneySummaries = (): Promise<JourneySummary[]> => getCollection('journeySummaries', journeySummarySchema);

export const getAreas = async (): Promise<string[]> => {
    const areas = await getCollection('areas', z.object({ id: z.string(), name: z.string() }));
    return areas.map(a => a.name).sort();
};

export const addArea = async (name: string): Promise<{ name: string }> => {
    const newArea = { name };
    await addDoc(collection(db, 'areas'), newArea);
    return newArea;
};

export const getExpenseCategories = async (): Promise<string[]> => {
    const snap = await getDocs(collection(db, 'expenseCategories'));
    const existing = snap.docs.map(d => d.data().name as string);
    const missing = transactionCategories.filter(c => !existing.includes(c));
    
    if (missing.length > 0) {
        const batch = writeBatch(db);
        missing.forEach(n => batch.set(doc(collection(db, 'expenseCategories')), { name: n }));
        await batch.commit();
    }
    
    return Array.from(new Set([...existing, ...transactionCategories])).sort();
};

export const addExpenseCategory = async (name: string): Promise<void> => {
    await addDoc(collection(db, 'expenseCategories'), { name: name.trim() });
};
