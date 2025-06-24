
"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { type Customer } from "@/components/customers/schema";
import { type Report } from "@/components/reports/schema";
import { type Transaction } from "@/components/financials/schema";
import { getCustomers, getReports, getTransactions, saveTransaction } from "@/lib/storage";
import { useToast } from "@/hooks/use-toast";
import { Loader } from "@/components/ui/loader";
import { DataTable } from "./data-table";
import { getColumns, type CreditData } from "./columns";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { TransactionForm } from "@/components/financials/transaction-form";

export function CreditDashboard() {
    const [customers, setCustomers] = useState<Customer[]>([]);
    const [reports, setReports] = useState<Report[]>([]);
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const { toast } = useToast();

    const [isFormOpen, setIsFormOpen] = useState(false);
    const [paymentCustomer, setPaymentCustomer] = useState<Customer | undefined>();

    const refreshData = useCallback(async () => {
        setIsLoading(true);
        try {
            const [customersData, reportsData, transactionsData] = await Promise.all([
                getCustomers(),
                getReports(),
                getTransactions(),
            ]);
            setCustomers(customersData);
            setReports(reportsData);
            setTransactions(transactionsData);
        } catch (error) {
            toast({
                title: "Error fetching data",
                description: "Could not load data for credit calculations. Please try again.",
                variant: "destructive",
            });
        } finally {
            setIsLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        refreshData();
    }, [refreshData]);

    const creditData = useMemo((): CreditData[] => {
        if (!customers.length) return [];

        const customerMap = new Map(customers.map(c => [c.id, c]));
        
        const balances = new Map<string, number>();

        // Calculate credit from sales/returns
        reports.forEach(report => {
            report.creditSales.forEach(sale => {
                const customer = customerMap.get(sale.customerId);
                if (customer) {
                    const currentBalance = balances.get(sale.customerId) || 0;
                    balances.set(sale.customerId, currentBalance + (sale.cans * customer.pricePerCan));
                }
            });
            report.creditReturns.forEach(ret => {
                 const customer = customerMap.get(ret.customerId);
                 if (customer) {
                    const currentBalance = balances.get(ret.customerId) || 0;
                    balances.set(ret.customerId, currentBalance - (ret.cans * customer.pricePerCan));
                 }
            });
        });

        // Subtract payments
        transactions.forEach(t => {
            if (t.type === 'income' && t.category === 'Credit Payment' && t.customerId) {
                const currentBalance = balances.get(t.customerId) || 0;
                balances.set(t.customerId, currentBalance - t.amount);
            }
        });
        
        return customers.map(customer => ({
            customer,
            balance: balances.get(customer.id) || 0,
        })).filter(item => item.balance > 0.01); // Filter out zero or negligible balances

    }, [customers, reports, transactions]);

    const handleOpenPaymentForm = (customer: Customer) => {
        setPaymentCustomer(customer);
        setIsFormOpen(true);
    };

    const handleClosePaymentForm = () => {
        setPaymentCustomer(undefined);
        setIsFormOpen(false);
    };

    const handleSavePayment = async (data: Transaction) => {
        handleClosePaymentForm();
        try {
            await saveTransaction(data);
            await refreshData();
            toast({
                title: "Payment Saved",
                description: `Payment for customer "${paymentCustomer?.name}" has been recorded.`,
            });
        } catch (error) {
             toast({
                title: "Save Failed",
                description: "Could not save the payment transaction.",
                variant: "destructive",
            });
        }
    };

    const columns = useMemo(() => getColumns({ onAddPayment: handleOpenPaymentForm }), [handleOpenPaymentForm]);
    
    const prefillData = useMemo(() => {
        if (!paymentCustomer) return undefined;
        return {
            customerId: paymentCustomer.id,
            type: 'income' as const,
            category: 'Credit Payment' as const,
            description: `Credit payment from ${paymentCustomer.name}`
        };
    }, [paymentCustomer]);

    return (
        <div className="space-y-6">
            {isLoading ? <Loader /> : <DataTable columns={columns} data={creditData} />}

             <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Record Payment for {paymentCustomer?.name}</DialogTitle>
                        <DialogDescription>
                            Log a credit payment received from this customer.
                        </DialogDescription>
                    </DialogHeader>
                    {paymentCustomer && (
                        <TransactionForm 
                            prefill={prefillData}
                            onSave={handleSavePayment}
                            onCancel={handleClosePaymentForm}
                        />
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}
