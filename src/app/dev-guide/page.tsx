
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
                    <h1 className="text-3xl font-bold tracking-tight">Developer Integration Guide</h1>
                    <p className="text-muted-foreground">How to read and write data correctly from another application.</p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Core Concept: Centralized Balances</CardTitle>
                        <CardDescription>
                            Customer balances (`creditBalance` and `gpayBalance`) are stored directly on the customer document in Firestore. Your other app should **only read these values**, not calculate them.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                         <p>
                            To get any customer's current balance, you simply need to read their document from the `customers` collection and check the `creditBalance` and `gpayBalance` fields. This makes reading data very fast and efficient.
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Required Data Structure for Balance Updates</CardTitle>
                        <CardDescription>
                            For balances to update automatically, your other application must save Daily Report documents with the correct data structure. If a field like `creditPayments` is missing or `null`, this app cannot process those payments.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <p className="mb-4">
                            Below is an example of the complete JSON structure a document in the `reports` collection must have.
                        </p>
                        <pre className="p-4 bg-secondary rounded-md text-xs overflow-x-auto">
                            <code>
{`{
  "date": "2024-07-28",
  "salesmanName": "Salesman from Other App",
  "loadedCans": 100,
  "emptyCansReturned": 90,
  "cashSaleCans": 50,
  "foodExpense": 150,
  "dieselExpense": 500,
  "commissionPaid": 300,
  "balanceCashReturned": 1200,

  // --- ARRAYS ---
  // If no sales/payments of a type, provide an empty array: []
  // Do NOT omit the key or set it to null.

  "creditSales": [
    { "customerId": "some_customer_id_1", "cans": 2 }
  ],
  "gpaySales": [
    { "customerId": "some_customer_id_2", "cans": 1 }
  ],
  "creditPayments": [
    { "customerId": "some_customer_id_3", "amount": 500 }
  ],
  "newConnections": [
    { "customerId": "new_customer_id_4", "amount": 2000 }
  ],
  "disconnections": [
    { "customerId": "leaving_customer_id_5", "cansReturned": 3, "depositReturned": 1800 }
  ]
}`}
                            </code>
                        </pre>
                        <p className="mt-4 text-sm">
                            When a report is saved with this structure, this app's backend logic will automatically:
                        </p>
                        <ul className="list-disc pl-5 mt-2 text-sm space-y-1">
                            <li>Increase the `creditBalance` for customers in `creditSales`.</li>
                            <li>Increase the `gpayBalance` for customers in `gpaySales`.</li>
                            <li><strong>Decrease</strong> the `creditBalance` for customers in `creditPayments`.</li>
                            <li>Generate separate transaction records in the `transactions` collection for all sales, payments, and expenses for accurate financial accounting.</li>
                        </ul>
                         <p className="mt-3 text-xs text-muted-foreground">
                           By creating documents with this exact structure, you trigger the balance update logic and keep both apps perfectly in sync.
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Live Example: Reading Balances</CardTitle>
                        <CardDescription>
                           This tool demonstrates how to read the final, calculated balances from a customer document. This is the simple logic your other application should use.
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
