
"use client";

import { useState, useEffect, useCallback } from "react";
import { type Customer, customerSchema } from "@/components/customers/schema";
import { getCustomers } from "@/lib/storage";
import { db } from "@/lib/firebase";
import { doc, getDoc } from "firebase/firestore";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Loader } from "@/components/ui/loader";
import { useToast } from "@/hooks/use-toast";

const formatCurrency = (amount: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(amount);

export default function DevGuidePage() {
    const [customers, setCustomers] = useState<Customer[]>([]);
    const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
    const [balances, setBalances] = useState<{ credit: number; gpay: number } | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isFetching, setIsFetching] = useState(false);
    const { toast } = useToast();

    useEffect(() => {
        async function fetchInitialData() {
            try {
                const customerData = await getCustomers();
                setCustomers(customerData);
            } catch (error) {
                toast({ title: "Error", description: "Could not fetch initial customer list.", variant: "destructive" });
            } finally {
                setIsLoading(false);
            }
        }
        fetchInitialData();
    }, [toast]);

    const handleFetchBalances = useCallback(async () => {
        if (!selectedCustomerId) {
            toast({ title: "Select a Customer", description: "Please choose a customer from the list first.", variant: "destructive" });
            return;
        }
        setIsFetching(true);
        setBalances(null);
        try {
            const customerRef = doc(db, 'customers', selectedCustomerId);
            const docSnap = await getDoc(customerRef);

            if (docSnap.exists()) {
                const customerResult = customerSchema.safeParse({ ...docSnap.data(), id: docSnap.id });
                if (customerResult.success) {
                    const customerData = customerResult.data;
                    setBalances({
                        credit: customerData.creditBalance || 0,
                        gpay: customerData.gpayBalance || 0
                    });
                } else {
                     toast({ title: "Validation Error", description: "Could not parse customer data.", variant: "destructive" });
                }
            } else {
                toast({ title: "Not Found", description: "Customer document could not be found.", variant: "destructive" });
            }
        } catch (error) {
            toast({ title: "Fetch Error", description: "An error occurred while fetching balances.", variant: "destructive" });
        } finally {
            setIsFetching(false);
        }

    }, [selectedCustomerId, toast]);

    return (
        <div className="p-4 md:p-8">
            <div className="max-w-4xl mx-auto space-y-8">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Developer Guide</h1>
                    <p className="text-muted-foreground">How Customer Credit & GPay Balances Work</p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Core Concept: Reading Balances</CardTitle>
                        <CardDescription>
                            Customer balances are not calculated on the fly. They are stored as fields (`creditBalance` and `gpayBalance`) directly on the customer document in Firestore. This makes reading data fast and efficient.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                         <p>
                            To get any customer's current balance, you simply need to read their document from the `customers` collection and check the `creditBalance` and `gpayBalance` fields.
                        </p>
                    </CardContent>
                </Card>
                
                <Card>
                    <CardHeader>
                        <CardTitle>How Balances are Written (The "Backend" Logic)</CardTitle>
                        <CardDescription>
                            All logic for updating balances is contained within `src/lib/storage.ts`. This ensures data stays consistent. Your other app does not need to replicate this logic; it only needs to read the final balances.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <p>
                            Two main functions handle all balance updates:
                        </p>
                         <ul className="list-disc pl-5 space-y-2 text-sm">
                            <li>
                                <strong>`saveReport(report)`:</strong> This is the most complex function, triggered when a Daily Report is saved. It uses a Firestore `writeBatch` to do everything at once:
                                <ul className="list-circle pl-5 mt-1">
                                    <li>Calculates balance changes from all sales (credit/GPay) and payments.</li>
                                    <li>Updates the `creditBalance` and `gpayBalance` on multiple customer documents using `increment`.</li>
                                    <li>Creates new documents in the `transactions` collection for accounting (e.g., Sales Revenue, Expenses).</li>
                                </ul>
                            </li>
                            <li>
                                <strong>`saveTransaction(transaction)`:</strong> This handles standalone financial entries (e.g., from the Credit or Financials page).
                                 <ul className="list-circle pl-5 mt-1">
                                    <li>If the transaction category is 'Credit Payment', 'GPay Payment', or 'Manual Credit', it finds the relevant customer.</li>
                                    <li>It updates their `creditBalance` or `gpayBalance` using `increment`.</li>
                                    <li>This also uses a `writeBatch` to ensure the transaction and the balance update happen together.</li>
                                </ul>
                            </li>
                        </ul>
                         <p className="text-xs text-muted-foreground pt-2">
                           By using `writeBatch` and `increment`, the system guarantees that all database changes are atomic. This prevents partial updates and ensures your financial data is always reliable.
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Live Example: Reading Balances</CardTitle>
                        <CardDescription>
                           To get a customer's current balance, you only need to read their document from the 'customers' collection. Use the tool below to see it in action. This is the logic you can replicate in your other application.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {isLoading ? <Loader /> : (
                             <div className="space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="customer-select">Select a Customer</Label>
                                    <Select value={selectedCustomerId} onValueChange={setSelectedCustomerId}>
                                        <SelectTrigger id="customer-select">
                                            <SelectValue placeholder="Choose a customer..." />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {customers.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <Button onClick={handleFetchBalances} disabled={isFetching || !selectedCustomerId}>
                                    {isFetching && <Loader className="mr-2 h-4 w-4" />}
                                    Fetch Balances
                                </Button>

                                {balances && (
                                    <div className="mt-6 pt-4 border-t">
                                        <h3 className="font-semibold text-lg">Current Balances</h3>
                                        <div className="grid grid-cols-2 gap-4 mt-2">
                                            <div className="p-4 bg-secondary rounded-lg">
                                                <p className="text-sm text-muted-foreground">Credit Balance</p>
                                                <p className="text-2xl font-bold">{formatCurrency(balances.credit)}</p>
                                            </div>
                                            <div className="p-4 bg-secondary rounded-lg">
                                                <p className="text-sm text-muted-foreground">GPay Balance</p>
                                                <p className="text-2xl font-bold">{formatCurrency(balances.gpay)}</p>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
