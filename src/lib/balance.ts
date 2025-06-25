
import type { Customer } from "@/components/customers/schema";
import type { Report } from "@/components/reports/schema";
import type { Transaction } from "@/components/financials/schema";

export interface CustomerBalance {
    customer: Customer;
    creditBalance: number;
    gpayBalance: number;
}

/**
 * Calculates the current credit and GPay balances for all customers.
 * This is the central source of truth for customer debt calculations.
 * @param customers - Array of all customer objects.
 * @param reports - Array of all report objects.
 * @param transactions - Array of all transaction objects.
 * @returns An array of CustomerBalance objects.
 */
export function calculateAllCustomerBalances(
    customers: Customer[], 
    reports: Report[], 
    transactions: Transaction[]
): CustomerBalance[] {
    if (!customers.length) return [];

    const customerMap = new Map(customers.map(c => [c.id, c]));
    const priceMap = new Map(customers.map(c => [c.id, c.pricePerCan]));
    const avgPrice = customers.length > 0 ? customers.reduce((sum, c) => sum + c.pricePerCan, 0) / customers.length : 70;

    const creditBalances = new Map<string, number>();
    const gpayBalances = new Map<string, number>();

    // Calculate dues from sales reports
    reports.forEach(report => {
        // Credit Sales
        report.creditSales.forEach(sale => {
            const customer = customerMap.get(sale.customerId);
            if (customer) {
                const currentBalance = creditBalances.get(sale.customerId) || 0;
                const price = priceMap.get(sale.customerId) || avgPrice;
                creditBalances.set(sale.customerId, currentBalance + (sale.cans * price));
            }
        });
        // GPay Sales
        report.gpaySales.forEach(sale => {
            const customer = customerMap.get(sale.customerId);
            if (customer) {
                const currentBalance = gpayBalances.get(sale.customerId) || 0;
                const price = priceMap.get(sale.customerId) || avgPrice;
                gpayBalances.set(sale.customerId, currentBalance + (sale.cans * price));
            }
        });
    });

    // Subtract payments from transactions
    transactions.forEach(t => {
        if (t.type === 'income' && t.customerId) {
            if (t.category === 'Credit Payment') {
                const currentBalance = creditBalances.get(t.customerId) || 0;
                creditBalances.set(t.customerId, currentBalance - t.amount);
            } else if (t.category === 'GPay Payment') {
                const currentBalance = gpayBalances.get(t.customerId) || 0;
                gpayBalances.set(t.customerId, currentBalance - t.amount);
            }
        }
    });

    return customers.map(customer => ({
        customer,
        creditBalance: creditBalances.get(customer.id) || 0,
        gpayBalance: gpayBalances.get(customer.id) || 0,
    }));
}
