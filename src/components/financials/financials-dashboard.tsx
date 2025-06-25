
"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { PlusCircle, TrendingUp, TrendingDown, IndianRupee, Utensils, Fuel, Handshake } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription as FormDialogDescription } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { getTransactions, saveTransaction, deleteTransaction } from "@/lib/storage";
import { Transaction } from "./schema";
import { TransactionForm } from "./transaction-form";
import { getColumns } from "./columns";
import { DataTable } from "./data-table";
import { Loader } from "@/components/ui/loader";

export function FinancialsDashboard() {
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingTransaction, setEditingTransaction] = useState<Transaction | undefined>();
    const { toast } = useToast();

    const refreshData = useCallback(async () => {
        setIsLoading(true);
        try {
            const transactionsData = await getTransactions();
            setTransactions(transactionsData);
        } catch (error) {
            toast({
                title: "Error fetching financial data",
                description: "Could not load data. Please try again.",
                variant: "destructive",
            });
        } finally {
            setIsLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        refreshData();
    }, [refreshData]);

    const handleOpenForm = (transaction?: Transaction) => {
        setEditingTransaction(transaction);
        setIsFormOpen(true);
    };

    const handleCloseForm = () => {
        setEditingTransaction(undefined);
        setIsFormOpen(false);
    };

    const handleSaveTransaction = async (data: Transaction) => {
        const isNew = data.id.startsWith('TXN_NEW');
        handleCloseForm();
        
        try {
            await saveTransaction(data);
            await refreshData();
            toast({
                title: `Transaction ${isNew ? 'Created' : 'Updated'}`,
                description: `Transaction for ${formatCurrency(data.amount)} has been saved.`,
            });
        } catch (error) {
            toast({
                title: "Save Failed",
                description: "Could not save the transaction.",
                variant: "destructive",
            });
        }
    };

    const handleDeleteTransaction = async (transaction: Transaction) => {
        if (transaction.reportId) {
            toast({
                title: "Action Not Allowed",
                description: "This transaction is linked to a daily report. Please edit or delete the report to change this entry.",
                variant: "destructive",
            });
            return;
        }
        try {
            await deleteTransaction(transaction.id);
            await refreshData();
            toast({
                title: "Transaction Deleted",
                description: `The transaction has been deleted.`,
            });
        } catch (error) {
            toast({
                title: "Delete Failed",
                description: "Could not delete the transaction.",
                variant: "destructive",
            });
        }
    };

    const formatCurrency = (amount: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(amount);

    const summary = useMemo(() => {
        const totalIncome = transactions
            .filter(t => t.type === 'income')
            .reduce((acc, t) => acc + t.amount, 0);
        
        const totalExpense = transactions
            .filter(t => t.type === 'expense' && t.category !== 'Manual Credit')
            .reduce((acc, t) => acc + t.amount, 0);

        const food = transactions
            .filter(t => t.category === 'Food Expense')
            .reduce((acc, t) => acc + t.amount, 0);
        
        const diesel = transactions
            .filter(t => t.category === 'Diesel Expense')
            .reduce((acc, t) => acc + t.amount, 0);

        const commission = transactions
            .filter(t => t.category === 'Commission')
            .reduce((acc, t) => acc + t.amount, 0);
            
        return { income: totalIncome, expense: totalExpense, food, diesel, commission };
    }, [transactions]);
    
    const netProfit = summary.income - summary.expense;

    const columns = useMemo(() => getColumns({
        onEdit: handleOpenForm,
        onDelete: handleDeleteTransaction
    }), [handleDeleteTransaction]);


    return (
        <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-3">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Income</CardTitle>
                        <TrendingUp className="h-4 w-4 text-green-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-green-600">{formatCurrency(summary.income)}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Expenses</CardTitle>
                        <TrendingDown className="h-4 w-4 text-red-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-red-600">{formatCurrency(summary.expense)}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Net Profit</CardTitle>
                        <IndianRupee className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className={`text-2xl font-bold ${netProfit >= 0 ? 'text-primary' : 'text-destructive'}`}>{formatCurrency(netProfit)}</div>
                    </CardContent>
                </Card>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle className="text-lg font-medium">Operational Expenses</CardTitle>
                    <CardDescription>Summary of key expenses from daily reports.</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4 md:grid-cols-3">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Food Expenses</CardTitle>
                            <Utensils className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{formatCurrency(summary.food)}</div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Diesel Expenses</CardTitle>
                            <Fuel className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{formatCurrency(summary.diesel)}</div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Commission Paid</CardTitle>
                            <Handshake className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{formatCurrency(summary.commission)}</div>
                        </CardContent>
                    </Card>
                </CardContent>
            </Card>

            <div className="flex justify-end">
                 <Button onClick={() => handleOpenForm()}>
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Add Transaction
                </Button>
            </div>
            
            {isLoading ? <Loader /> : <DataTable columns={columns} data={transactions} />}

            <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>{editingTransaction ? 'Edit Transaction' : 'Add New Transaction'}</DialogTitle>
                        <FormDialogDescription>
                            Fill in the details below to log income or an expense.
                        </FormDialogDescription>
                    </DialogHeader>
                    <TransactionForm 
                        initialData={editingTransaction}
                        onSave={handleSaveTransaction}
                        onCancel={handleCloseForm}
                    />
                </DialogContent>
            </Dialog>
        </div>
    );
}
