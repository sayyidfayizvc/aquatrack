"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { PlusCircle, TrendingUp, TrendingDown, IndianRupee } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { getStoredTransactions, saveTransactions } from "@/lib/storage";
import { Transaction } from "./schema";
import { TransactionForm } from "./transaction-form";
import { getColumns } from "./columns";
import { DataTable } from "./data-table";

export function FinancialsDashboard() {
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingTransaction, setEditingTransaction] = useState<Transaction | undefined>();
    const { toast } = useToast();

    const refreshTransactions = useCallback(() => {
        setTransactions(getStoredTransactions());
    }, []);

    useEffect(() => {
        refreshTransactions();
    }, [refreshTransactions]);

    const handleOpenForm = (transaction?: Transaction) => {
        setEditingTransaction(transaction);
        setIsFormOpen(true);
    };

    const handleCloseForm = () => {
        setEditingTransaction(undefined);
        setIsFormOpen(false);
    };

    const handleSaveTransaction = (data: Transaction) => {
        const newTransactions = [...transactions];
        const existingIndex = newTransactions.findIndex(t => t.id === data.id);

        if (existingIndex > -1) {
            newTransactions[existingIndex] = data;
        } else {
            newTransactions.push(data);
        }

        saveTransactions(newTransactions);
        refreshTransactions();
        handleCloseForm();
        toast({
            title: `Transaction ${existingIndex > -1 ? 'Updated' : 'Created'}`,
            description: `Transaction for ${formatCurrency(data.amount)} has been saved.`,
        });
    };

    const handleDeleteTransaction = (transaction: Transaction) => {
        const newTransactions = transactions.filter(t => t.id !== transaction.id);
        saveTransactions(newTransactions);
        refreshTransactions();
        toast({
            title: "Transaction Deleted",
            description: `The transaction has been deleted.`,
            variant: "destructive",
        });
    };

    const formatCurrency = (amount: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(amount);

    const summary = useMemo(() => {
        return transactions.reduce((acc, t) => {
            if (t.type === 'income') {
                acc.income += t.amount;
            } else {
                acc.expense += t.amount;
            }
            return acc;
        }, { income: 0, expense: 0 });
    }, [transactions]);
    
    const netProfit = summary.income - summary.expense;

    const columns = useMemo(() => getColumns({
        onEdit: handleOpenForm,
        onDelete: handleDeleteTransaction
    }), [transactions]);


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
            <div className="flex justify-end">
                 <Button onClick={() => handleOpenForm()}>
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Add Transaction
                </Button>
            </div>
            <DataTable columns={columns} data={transactions} />

            <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>{editingTransaction ? 'Edit Transaction' : 'Add New Transaction'}</DialogTitle>
                        <DialogDescription>
                            Fill in the details below to log income or an expense.
                        </DialogDescription>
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
