
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState, useEffect } from "react";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { transactionSchema, transactionCategories, type Transaction } from "./schema";
import { type Customer } from "@/components/customers/schema";
import { getCustomers } from "@/lib/storage";
import { useToast } from "@/hooks/use-toast";


const formSchema = transactionSchema.omit({ id: true });
type FormValues = z.infer<typeof formSchema>;

interface TransactionFormProps {
    initialData?: Transaction;
    prefill?: Partial<FormValues>;
    onSave: (data: Transaction) => void;
    onCancel: () => void;
}

export function TransactionForm({ initialData, prefill, onSave, onCancel }: TransactionFormProps) {
    const isEditMode = !!initialData;
    const [customers, setCustomers] = useState<Customer[]>([]);
    const { toast } = useToast();

    const getInitialValues = () => {
        const defaults = initialData ? {
            ...initialData,
            date: new Date(initialData.date),
        } : {
            date: new Date(),
            description: "",
            type: "expense" as const,
            category: "Other" as const,
            amount: 0,
            customerId: undefined,
            ...prefill,
        };
        
        defaults.description = defaults.description || "";
        defaults.amount = defaults.amount || 0;
        
        return defaults;
    }

    const form = useForm<FormValues>({
        resolver: zodResolver(formSchema),
        defaultValues: getInitialValues()
    });
    
    useEffect(() => {
        form.reset(getInitialValues());
    }, [initialData, prefill]);

    useEffect(() => {
        async function loadCustomers() {
            try {
                const activeCustomers = (await getCustomers()).filter(c => c.active);
                setCustomers(activeCustomers);
            } catch (error) {
                toast({ title: "Error", description: "Could not load customers for the form.", variant: "destructive" });
            }
        }
        loadCustomers();
    }, [toast]);
    
    const watchedCategory = form.watch("category");

    useEffect(() => {
        if ((watchedCategory === 'Credit Payment' || watchedCategory === 'GPay Payment') && !isEditMode) {
            form.setValue('type', 'income');
        }
    }, [watchedCategory, form, isEditMode]);

    const handleSubmit = (values: FormValues) => {
        const transactionData: Transaction = {
            id: initialData?.id || `TXN_NEW_${Date.now()}`,
            ...values,
            customerId: (values.category === 'Credit Payment' || values.category === 'GPay Payment') ? values.customerId : undefined,
        };
        onSave(transactionData);
    };

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
                <FormField
                    control={form.control}
                    name="date"
                    render={({ field }) => (
                        <FormItem className="flex flex-col">
                            <FormLabel>Date</FormLabel>
                            <Popover>
                                <PopoverTrigger asChild>
                                    <FormControl>
                                        <Button
                                            variant={"outline"}
                                            className={cn("w-full pl-3 text-left font-normal", !field.value && "text-muted-foreground")}
                                        >
                                            {field.value ? format(field.value, "PPP") : <span>Pick a date</span>}
                                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                        </Button>
                                    </FormControl>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0" align="start">
                                    <Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus />
                                </PopoverContent>
                            </Popover>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Description</FormLabel>
                            <FormControl>
                                <Input placeholder="e.g., Monthly office rent" {...field} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="type"
                    render={({ field }) => (
                        <FormItem className="space-y-3">
                            <FormLabel>Transaction Type</FormLabel>
                            <FormControl>
                                <RadioGroup
                                    onValueChange={field.onChange}
                                    value={field.value}
                                    className="flex space-x-4"
                                    disabled={watchedCategory === 'Credit Payment' || watchedCategory === 'GPay Payment'}
                                >
                                    <FormItem className="flex items-center space-x-2 space-y-0">
                                        <FormControl><RadioGroupItem value="income" /></FormControl>
                                        <FormLabel className="font-normal">Income</FormLabel>
                                    </FormItem>
                                    <FormItem className="flex items-center space-x-2 space-y-0">
                                        <FormControl><RadioGroupItem value="expense" /></FormControl>
                                        <FormLabel className="font-normal">Expense</FormLabel>
                                    </FormItem>
                                </RadioGroup>
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="category"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Category</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl><SelectTrigger><SelectValue placeholder="Select a category" /></SelectTrigger></FormControl>
                                <SelectContent>
                                    {transactionCategories.map(cat => (
                                        <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                {(watchedCategory === 'Credit Payment' || watchedCategory === 'GPay Payment') && (
                     <FormField
                        control={form.control}
                        name="customerId"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Customer</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value}>
                                    <FormControl><SelectTrigger><SelectValue placeholder="Select a customer" /></SelectTrigger></FormControl>
                                    <SelectContent>
                                        {customers.map(c => (
                                            <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                )}
                
                <FormField
                    control={form.control}
                    name="amount"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Amount (₹)</FormLabel>
                            <FormControl>
                                <Input type="number" {...field} onChange={e => field.onChange(parseFloat(e.target.value) || 0)} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <div className="flex justify-end gap-2 pt-4">
                    <Button type="button" variant="outline" onClick={onCancel}>
                        Cancel
                    </Button>
                    <Button type="submit" disabled={form.formState.isSubmitting}>
                        {form.formState.isSubmitting ? "Saving..." : (isEditMode ? "Save Changes" : "Create Transaction")}
                    </Button>
                </div>
            </form>
        </Form>
    )
}
