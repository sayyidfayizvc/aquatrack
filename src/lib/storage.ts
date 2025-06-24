
import { type Customer } from "@/components/customers/schema";
import { type Report } from "@/components/reports/schema";
import { type Transaction } from "@/components/financials/schema";
import { 
    type InventoryState,
    type ItemPurchase,
    type RefillEntry,
} from "@/lib/inventory";


// --- Generic API Client ---
async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
    const response = await fetch(url, {
        headers: { 'Content-Type': 'application/json' },
        ...options,
    });
    if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Request failed with no error message.' }));
        console.error(`API Error on ${url}:`, errorData);
        throw new Error(errorData.message || `Request failed with status ${response.status}`);
    }
    return response.json();
}

async function apiPost<T>(url: string, body: any): Promise<T> {
    return apiFetch<T>(url, { method: 'POST', body: JSON.stringify(body) });
}

async function apiPut<T>(url: string, body: any): Promise<T> {
    return apiFetch<T>(url, { method: 'PUT', body: JSON.stringify(body) });
}

async function apiDelete(url: string): Promise<void> {
    await apiFetch(url, { method: 'DELETE' });
}


// --- Customer Functions ---
export const getCustomers = (): Promise<Customer[]> => apiFetch('/api/customers');

export async function saveCustomer(customer: Customer): Promise<Customer> {
    const isNew = customer.id.startsWith('CUST_NEW');
    if (isNew) {
        return apiPost('/api/customers', customer);
    } else {
        return apiPut('/api/customers', customer);
    }
}
export const deleteCustomer = (id: string): Promise<void> => apiDelete(`/api/customers?id=${id}`);


// --- Report Functions ---
export const getReports = (): Promise<Report[]> => apiFetch('/api/reports');

export async function saveReport(report: Report): Promise<Report> {
    const isNew = report.id.startsWith('REP_NEW');
    if (isNew) {
        return apiPost('/api/reports', report);
    } else {
        return apiPut('/api/reports', report);
    }
}
export const deleteReport = (id: string): Promise<void> => apiDelete(`/api/reports?id=${id}`);


// --- Transaction Functions ---
export const getTransactions = (): Promise<Transaction[]> => apiFetch('/api/transactions');

export async function saveTransaction(transaction: Transaction): Promise<Transaction> {
    const isNew = transaction.id.startsWith('TXN_NEW');
    if (isNew) {
        return apiPost('/api/transactions', transaction);
    } else {
        return apiPut('/api/transactions', transaction);
    }
}
export const deleteTransaction = (id: string): Promise<void> => apiDelete(`/api/transactions?id=${id}`);


// --- Inventory Functions ---
export const getInventoryState = (): Promise<InventoryState> => apiFetch('/api/inventory-state');
export const saveInventoryState = (state: InventoryState): Promise<InventoryState> => apiPost('/api/inventory-state', state);

export const getItemPurchases = (): Promise<ItemPurchase[]> => apiFetch('/api/item-purchases');
export async function saveItemPurchase(purchase: ItemPurchase): Promise<ItemPurchase> {
    const isNew = purchase.id.startsWith('ITEM');
     if (isNew) {
        return apiPost('/api/item-purchases', purchase);
    } else {
        return apiPut('/api/item-purchases', purchase);
    }
}

export const getRefillHistory = (): Promise<RefillEntry[]> => apiFetch('/api/refill-history');
export async function saveRefill(refill: RefillEntry): Promise<RefillEntry> {
    const isNew = refill.id.startsWith('REFILL');
    if (isNew) {
        return apiPost('/api/refill-history', refill);
    } else {
        return apiPut('/api/refill-history', refill);
    }
}

// --- Area Functions ---
export const getAreas = async (): Promise<string[]> => {
    const data = await apiFetch<{name: string}[]>('/api/areas');
    return data.map(item => item.name);
}

export const addArea = (name: string): Promise<{name: string}> => apiPost('/api/areas', { name });
