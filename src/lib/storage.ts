
import { db } from './firebase';
import { collection, getDocs, getDoc, doc, addDoc, setDoc, deleteDoc, query, where, type Query, writeBatch, increment } from 'firebase/firestore';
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

async function getCollection<T>(collectionName: string, schema: z.ZodType<T>): Promise<T[]> {
    const col = collection(db, collectionName);
    const snapshot = await getDocs(col);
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

// --- User Management Functions ---
export const getUsers = (): Promise<UserData[]> => getCollection('salesman', userSchema);
export const saveUser = (user: UserData): Promise<UserData> => saveDocument('salesman', user, 'USER_NEW');
export const deleteUser = (id: string): Promise<void> => deleteDocument('salesman', id);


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

    // Set submitted by to "Admin" for all reports saved through this app
    data.submittedBy = "Admin";

    const batch = writeBatch(db);
    const customers = await getCustomers();
    const customerMap = new Map(customers.map(c => [c.id, c]));
    const priceMap = new Map(customers.map(c => [c.id, c.pricePerCan]));
    const avgPrice = customers.length > 0 ? customers.reduce((sum, c) => sum + c.pricePerCan, 0) / customers.length : 70;

    const reportRef = isNew ? doc(collection(db, 'reports')) : doc(db, 'reports', id);
    const finalReportId = reportRef.id;

    const balanceChanges: Map<string, { creditChange: number, gpayChange: number }> = new Map();

    const updateBalance = (customerId: string, credit: number, gpay: number) => {
        if (!customerId) return;
        const current = balanceChanges.get(customerId) || { creditChange: 0, gpayChange: 0 };
        current.creditChange += credit;
        current.gpayChange += gpay;
        balanceChanges.set(customerId, current);
    };

    // If it's an edit, first revert the old report's balance changes
    if (!isNew) {
        const oldReportSnap = await getDoc(reportRef);
        if (oldReportSnap.exists()) {
            const oldReportResult = reportSchema.safeParse({ ...oldReportSnap.data(), id: oldReportSnap.id });
            if (oldReportResult.success) {
                const oldReport = oldReportResult.data;
                // Revert Credit Sales
                oldReport.creditSales.forEach(sale => {
                    const price = priceMap.get(sale.customerId) || avgPrice;
                    updateBalance(sale.customerId, -(sale.cans * price), 0);
                });
                // Revert GPay Sales
                oldReport.gpaySales.forEach(sale => {
                    const price = priceMap.get(sale.customerId) || avgPrice;
                    updateBalance(sale.customerId, 0, -(sale.cans * price));
                });
                // Revert Credit Payments (add back to balance)
                (oldReport.creditPayments || []).forEach(payment => {
                    updateBalance(payment.customerId, payment.amount, 0);
                });
            }
        }
        
        const q = query(collection(db, "transactions"), where("reportId", "==", finalReportId));
        const oldTransactions = await getDocs(q);
        oldTransactions.forEach(doc => batch.delete(doc.ref));
    }
    
    // Apply the new report's balance changes
    data.creditSales.forEach(sale => {
        const price = priceMap.get(sale.customerId) || avgPrice;
        updateBalance(sale.customerId, sale.cans * price, 0);
    });
    data.gpaySales.forEach(sale => {
        const price = priceMap.get(sale.customerId) || avgPrice;
        updateBalance(sale.customerId, 0, sale.cans * price);
    });
    (data.creditPayments || []).forEach(payment => {
        updateBalance(payment.customerId, -payment.amount, 0);
    });

    // Apply all calculated balance changes to customer documents
    for (const [customerId, changes] of balanceChanges.entries()) {
        const customerRef = doc(db, 'customers', customerId);
        batch.update(customerRef, {
            creditBalance: increment(changes.creditChange),
            gpayBalance: increment(changes.gpayChange)
        });
    }

    // --- Regenerate all transactions linked to this report ---
    const reportDate = new Date(data.date + 'T00:00:00');
    const totalCreditPayments = (data.creditPayments || []).reduce((sum, p) => sum + p.amount, 0);
    const totalNewConnectionFees = (data.newConnections || []).reduce((sum, p) => sum + p.amount, 0);
    const totalDepositReturned = (data.disconnections || []).reduce((sum, d) => sum + d.depositReturned, 0);
    const totalExpenses = (data.foodExpense || 0) + (data.dieselExpense || 0) + (data.commissionPaid || 0);
    
    // To accurately calculate pure "Cash Sales", we must work backwards from the final cash returned.
    // 1. Start with the net cash returned by the salesman.
    const netCashReturned = data.balanceCashReturned;
    // 2. Add back all cash expenses that were paid out from the day's earnings.
    const totalCashOut = totalExpenses + totalDepositReturned;
    const grossCashCollected = netCashReturned + totalCashOut;
    // 3. Subtract other cash income sources (which are logged as separate transactions).
    const otherCashIncome = totalCreditPayments + totalNewConnectionFees;
    // 4. The result is the revenue from cash-only can sales.
    const cashFromSales = grossCashCollected - otherCashIncome;

    if (data.creditPayments && data.creditPayments.length > 0) {
        for (const payment of data.creditPayments) {
            if (payment.amount > 0) {
                 const transactionData: Omit<Transaction, 'id'> = {
                    date: reportDate, description: `Credit payment from ${customerMap.get(payment.customerId)?.name || 'Unknown'} via daily report`,
                    type: 'income', category: 'Credit Payment', amount: payment.amount, customerId: payment.customerId, reportId: finalReportId,
                };
                batch.set(doc(collection(db, 'transactions')), transactionData);
            }
        }
    }
    if (data.newConnections && data.newConnections.length > 0) {
        for (const connection of data.newConnections) {
            if (connection.amount > 0) {
                const transactionData: Omit<Transaction, 'id'> = {
                    date: reportDate, description: `New connection fee from ${customerMap.get(connection.customerId)?.name || 'Unknown'}`,
                    type: 'income', category: 'New Connection Fee', amount: connection.amount, customerId: connection.customerId, reportId: finalReportId,
                };
                batch.set(doc(collection(db, 'transactions')), transactionData);
            }
        }
    }
    if (data.disconnections && data.disconnections.length > 0) {
        for (const disconnection of data.disconnections) {
            if (disconnection.depositReturned > 0) {
                const transactionData: Omit<Transaction, 'id'> = {
                    date: reportDate, description: `Deposit returned to ${customerMap.get(disconnection.customerId)?.name || 'Unknown'}`,
                    type: 'expense', category: 'Other', amount: disconnection.depositReturned, customerId: disconnection.customerId, reportId: finalReportId,
                };
                batch.set(doc(collection(db, 'transactions')), transactionData);
            }
        }
    }
    if (cashFromSales > 0) {
        const transactionData: Omit<Transaction, 'id'> = {
            date: reportDate, description: `Cash sales from daily report: ${data.salesmanName}`, type: 'income',
            category: 'Sales Revenue', amount: cashFromSales, reportId: finalReportId,
        };
        batch.set(doc(collection(db, 'transactions')), transactionData);
    }
    if (data.foodExpense > 0) {
        const transactionData: Omit<Transaction, 'id'> = {
            date: reportDate, description: `Food expense from daily report: ${data.salesmanName}`, type: 'expense',
            category: 'Food Expense', amount: data.foodExpense, reportId: finalReportId,
        };
        batch.set(doc(collection(db, 'transactions')), transactionData);
    }
    if (data.dieselExpense > 0) {
        const transactionData: Omit<Transaction, 'id'> = {
            date: reportDate, description: `Diesel expense from daily report: ${data.salesmanName}`, type: 'expense',
            category: 'Diesel Expense', amount: data.dieselExpense, reportId: finalReportId,
        };
        batch.set(doc(collection(db, 'transactions')), transactionData);
    }
    if (data.commissionPaid > 0) {
        const transactionData: Omit<Transaction, 'id'> = {
            date: reportDate, description: `Commission paid from daily report: ${data.salesmanName}`, type: 'expense',
            category: 'Commission', amount: data.commissionPaid, reportId: finalReportId,
        };
        batch.set(doc(collection(db, 'transactions')), transactionData);
    }

    batch.set(reportRef, data);
    
    await batch.commit();
    return { ...report, id: finalReportId };
};

export const deleteReport = async (id: string): Promise<void> => {
    const batch = writeBatch(db);
    const reportRef = doc(db, 'reports', id);
    const reportSnap = await getDoc(reportRef);

    if (reportSnap.exists()) {
        const reportResult = reportSchema.safeParse({ ...reportSnap.data(), id: reportSnap.id });
        if (reportResult.success) {
            const report = reportResult.data;
            const customers = await getCustomers();
            const priceMap = new Map(customers.map(c => [c.id, c.pricePerCan]));
            const avgPrice = customers.length > 0 ? customers.reduce((sum, c) => sum + c.pricePerCan, 0) / customers.length : 70;

            // Revert balance changes from the deleted report
            report.creditSales.forEach(sale => {
                const customerRef = doc(db, 'customers', sale.customerId);
                batch.update(customerRef, { creditBalance: increment(-(sale.cans * (priceMap.get(sale.customerId) || avgPrice))) });
            });
            report.gpaySales.forEach(sale => {
                const customerRef = doc(db, 'customers', sale.customerId);
                batch.update(customerRef, { gpayBalance: increment(-(sale.cans * (priceMap.get(sale.customerId) || avgPrice))) });
            });
            (report.creditPayments || []).forEach(payment => {
                const customerRef = doc(db, 'customers', payment.customerId);
                batch.update(customerRef, { creditBalance: increment(payment.amount) });
            });
        }
    }

    batch.delete(reportRef);

    const q = query(collection(db, "transactions"), where("reportId", "==", id));
    const linkedTransactions = await getDocs(q);
    linkedTransactions.forEach(doc => batch.delete(doc.ref));

    await batch.commit();
};


// --- Transaction Functions ---
export const getTransactions = (): Promise<Transaction[]> => getCollection('transactions', transactionSchema);

export const saveTransaction = async (transaction: Transaction): Promise<Transaction> => {
    const isNew = transaction.id.startsWith('TXN_NEW');
    
    if (transaction.reportId && !isNew) {
        throw new Error("Cannot edit a transaction linked to a daily report.");
    }

    const batch = writeBatch(db);
    let oldTransaction: Transaction | null = null;
    
    if (!isNew) {
        const oldDocSnap = await getDoc(doc(db, 'transactions', transaction.id));
        if (oldDocSnap.exists()) {
            const oldResult = transactionSchema.safeParse({ ...oldDocSnap.data(), id: oldDocSnap.id });
            if (oldResult.success) oldTransaction = oldResult.data;
        }
    }
    
    // Revert old transaction if editing
    if (oldTransaction && oldTransaction.customerId) {
        let creditChange = 0;
        let gpayChange = 0;
        if (oldTransaction.category === 'Credit Payment') creditChange = oldTransaction.amount;
        if (oldTransaction.category === 'GPay Payment') gpayChange = oldTransaction.amount;
        if (oldTransaction.category === 'Manual Credit') creditChange = -oldTransaction.amount;

        if(creditChange !== 0 || gpayChange !== 0) {
            batch.update(doc(db, 'customers', oldTransaction.customerId), {
                creditBalance: increment(creditChange),
                gpayBalance: increment(gpayChange)
            });
        }
    }

    // Apply new transaction
    if (transaction.customerId) {
        let creditChange = 0;
        let gpayChange = 0;
        if (transaction.category === 'Credit Payment') creditChange = -transaction.amount;
        if (transaction.category === 'GPay Payment') gpayChange = -transaction.amount;
        if (transaction.category === 'Manual Credit') creditChange = transaction.amount;

        if(creditChange !== 0 || gpayChange !== 0) {
            batch.update(doc(db, 'customers', transaction.customerId), {
                creditBalance: increment(creditChange),
                gpayBalance: increment(gpayChange)
            });
        }
    }
    
    const { id, ...data } = transaction;
    Object.keys(data).forEach(key => (data as any)[key] === undefined && delete (data as any)[key]);
    
    let finalId = id;
    const docRef = isNew ? doc(collection(db, 'transactions')) : doc(db, 'transactions', id);
    finalId = docRef.id;
    batch.set(docRef, data);
    
    await batch.commit();
    return { ...transaction, id: finalId };
}

export const deleteTransaction = async (id: string): Promise<void> => {
    const transactionRef = doc(db, 'transactions', id);
    const transactionSnap = await getDoc(transactionRef);

    if (!transactionSnap.exists()) return;
    
    const result = transactionSchema.safeParse({ ...transactionSnap.data(), id: transactionSnap.id });
    if (!result.success) { // If parsing fails, just delete the doc without balance changes
        await deleteDoc(transactionRef);
        return;
    };
    const transaction = result.data;
    
    if (transaction.reportId) {
        throw new Error("Cannot delete a transaction linked to a daily report. Delete the report instead.");
    }
    
    const batch = writeBatch(db);

    if (transaction.customerId) {
        let creditChange = 0;
        let gpayChange = 0;
        if (transaction.category === 'Credit Payment') creditChange = transaction.amount;
        if (transaction.category === 'GPay Payment') gpayChange = transaction.amount;
        if (transaction.category === 'Manual Credit') creditChange = -transaction.amount;

       if(creditChange !== 0 || gpayChange !== 0) {
           batch.update(doc(db, 'customers', transaction.customerId), {
               creditBalance: increment(creditChange),
               gpayBalance: increment(gpayChange)
           });
       }
   }

    batch.delete(transactionRef);
    await batch.commit();
};

// --- Area Functions ---
const areaSchema = z.object({ id: z.string(), name: z.string() });
export const getAreas = async (): Promise<string[]> => {
    const areas = await getCollection('areas', areaSchema);
    return areas.map(a => a.name).sort();
};
export const addArea = async (name: string): Promise<{ name: string }> => {
    const newArea = { name };
    await addDoc(collection(db, 'areas'), newArea);
    return newArea;
};

// --- Expense Category Functions ---
const expenseCategorySchema = z.object({ name: z.string() });
export const getExpenseCategories = async (): Promise<string[]> => {
    try {
        const categoriesSnapshot = await getDocs(collection(db, 'expenseCategories'));
        const existingCategories = categoriesSnapshot.docs.map(doc => doc.data().name as string);
        
        const defaultCategories = transactionCategories;
        
        const missingCategories = defaultCategories.filter(
            defaultCat => !existingCategories.includes(defaultCat)
        );

        if (missingCategories.length > 0) {
            const batch = writeBatch(db);
            missingCategories.forEach(catName => {
                const docRef = doc(collection(db, 'expenseCategories'));
                batch.set(docRef, { name: catName });
            });
            await batch.commit();
        }

        const allCategories = Array.from(new Set([...existingCategories, ...defaultCategories]));
        
        return allCategories.sort();

    } catch (error) {
        console.error("Failed to get or seed expense categories:", error);
        return [...transactionCategories].sort();
    }
};

export const addExpenseCategory = async (name: string): Promise<void> => {
    const trimmedName = name.trim();
    if (!trimmedName) return;

    const q = query(collection(db, "expenseCategories"), where("name", "==", trimmedName));
    const querySnapshot = await getDocs(q);
    if (!querySnapshot.empty) {
        console.warn(`Category "${trimmedName}" already exists.`);
        return;
    }
    
    await addDoc(collection(db, 'expenseCategories'), { name: trimmedName });
};

// --- Journey Summary Functions ---
export const getJourneySummaries = (): Promise<JourneySummary[]> => getCollection('journeySummaries', journeySummarySchema);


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
        
        const totalCansOut = reports.reduce((sum, report) => {
            const creditCans = Array.isArray(report.creditSales) ? report.creditSales.reduce((acc, sale) => acc + sale.cans, 0) : 0;
            const gpayCans = Array.isArray(report.gpaySales) ? report.gpaySales.reduce((acc, sale) => acc + sale.cans, 0) : 0;
            return sum + creditCans + gpayCans;
        }, 0);

        const totalReturnedCans = reports.reduce((sum, report) => {
            const legacyReturned = Array.isArray(report.creditReturns) ? report.creditReturns.reduce((acc, cr) => acc + cr.cans, 0) : 0;
            const newReturned = Array.isArray(report.disconnections) ? report.disconnections.reduce((acc, d) => acc + d.cansReturned, 0) : 0;
            return sum + legacyReturned + newReturned;
        }, 0);
        
        return totalCansOut - totalReturnedCans;

    } catch (error) {
        console.error("Failed to calculate cans with customers:", error);
        return 0;
    }
}

// --- Data Management Functions ---
export const clearAllData = async (): Promise<void> => {
    // This will NOT delete customers, salesman (users), or areas.
    const collectionsToDelete = ['reports', 'transactions', 'itemPurchases', 'refillHistory', 'journeySummaries'];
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

    // Reset customer balances
    const customerSnapshot = await getDocs(query(collection(db, 'customers')));
    customerSnapshot.forEach(customerDoc => {
        batch.update(customerDoc.ref, {
            creditBalance: 0,
            gpayBalance: 0,
        });
    });

    await batch.commit();
};
