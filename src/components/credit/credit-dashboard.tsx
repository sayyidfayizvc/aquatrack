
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { IndianRupee, Users, TrendingUp } from "lucide-react";


const formatCurrency = (amount: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(amount);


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
        const priceMap = new Map(customers.map(c => [c.id, c.pricePerCan]));
        const avgPrice = customers.length > 0 ? customers.reduce((sum, c) => sum + c.pricePerCan, 0) / customers.length : 70;
        
        const balances = new Map<string, number>();

        // Calculate credit from sales
        reports.forEach(report => {
            report.creditSales.forEach(sale => {
                const customer = customerMap.get(sale.customerId);
                if (customer) {
                    const currentBalance = balances.get(sale.customerId) || 0;
                    const price = priceMap.get(sale.customerId) || avgPrice;
                    balances.set(sale.customerId, currentBalance + (sale.cans * price));
                }
            });
        });

        // Subtract payments from transactions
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

    const summaryStats = useMemo(() => {
        if (!creditData.length) {
            return { total: 0, count: 0, max: 0 };
        }
        const total = creditData.reduce((sum, item) => sum + item.balance, 0);
        const max = creditData.reduce((maxVal, item) => (item.balance > maxVal ? item.balance : maxVal), 0);
        return {
            total,
            count: creditData.length,
            max,
        };
    }, [creditData]);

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

    const columns = useMemo(() => getColumns({ onAddPayment: handleOpenPaymentForm }), []);
    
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
            <div className="grid gap-4 md:grid-cols-3">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Outstanding Credit</CardTitle>
                        <IndianRupee className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{formatCurrency(summaryStats.total)}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Customers with Dues</CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{summaryStats.count}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Highest Individual Debt</CardTitle>
                        <TrendingUp className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{formatCurrency(summaryStats.max)}</div>
                    </CardContent>
                </Card>
            </div>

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
