
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { format } from "date-fns";
import { CalendarIcon, PlusCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState, useEffect, useCallback } from "react";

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
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { type Transaction } from "./schema";
import { type Customer } from "@/components/customers/schema";
import { getCustomers, getExpenseCategories, addExpenseCategory } from "@/lib/storage";
import { useToast } from "@/hooks/use-toast";


const transactionFormSchema = z.object({
    date: z.date({
        required_error: "A date for the transaction is required.",
    }),
    description: z.string().min(1, "Description is required."),
    type: z.enum(['income', 'expense']),
    category: z.string().min(1, "Category is required."),
    amount: z.coerce.number().positive("Amount must be a positive number."),
    customerId: z.string().optional(),
});

type FormValues = z.infer<typeof transactionFormSchema>;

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
    const [availableCategories, setAvailableCategories] = useState<string[]>([]);
    const [isAddCategoryOpen, setIsAddCategoryOpen] = useState(false);
    const [newCategory, setNewCategory] = useState("");

    const loadDynamicData = useCallback(async () => {
        try {
            const [customerData, dynamicCategories] = await Promise.all([
                getCustomers(),
                getExpenseCategories()
            ]);
            setCustomers(customerData.filter(c => c.active));
            setAvailableCategories(dynamicCategories);

        } catch (error) {
            toast({ title: "Error", description: "Could not load form data.", variant: "destructive" });
        }
    }, [toast]);
    
    useEffect(() => {
        loadDynamicData();
    }, [loadDynamicData]);
    
    const getInitialValues = (): FormValues => {
        if (initialData) {
             return {
                date: new Date(initialData.date),
                description: initialData.description || "",
                type: initialData.type || 'expense',
                category: initialData.category || 'Other',
                amount: initialData.amount || 0,
                customerId: initialData.customerId || undefined,
            };
        }
        
        return {
            date: new Date(),
            description: "",
            type: "expense" as const,
            category: "Other" as const,
            amount: 0,
            customerId: undefined,
            ...prefill,
        };
    }

    const form = useForm<FormValues>({
        resolver: zodResolver(transactionFormSchema),
        defaultValues: getInitialValues()
    });
    
    useEffect(() => {
        form.reset(getInitialValues());
    }, [initialData, prefill, form]);
    
    const watchedCategory = form.watch("category");
    const watchedCustomerId = form.watch("customerId");

    useEffect(() => {
        // This effect handles auto-setting the transaction type and description based on the category.
        if (isEditMode) return;

        const incomeCategories = ['Sales Revenue', 'Credit Payment', 'GPay Payment', 'New Connection Fee'];
        
        // 1. Auto-set transaction type
        if (incomeCategories.includes(watchedCategory)) {
            form.setValue('type', 'income');
        } else if (watchedCategory && watchedCategory !== 'Other') { // All other categories default to expense
             form.setValue('type', 'expense');
        }
        
        // 2. Auto-fill description
        const customerName = watchedCustomerId ? (customers.find(c => c.id === watchedCustomerId)?.name || '') : '';
        let newDescription = "";

        switch (watchedCategory) {
            case 'Credit Payment':
                newDescription = customerName ? `Credit payment from ${customerName}` : 'Credit payment';
                break;
            case 'GPay Payment':
                newDescription = customerName ? `GPay payment from ${customerName}` : 'GPay payment';
                break;
            case 'Manual Credit':
                newDescription = customerName ? `Manual credit for ${customerName}` : 'Manual credit';
                break;
            case 'New Connection Fee':
                newDescription = customerName ? `New connection fee for ${customerName}`: 'New connection fee';
                break;
            case 'Other':
                newDescription = ""; // User should manually enter a description for 'Other'
                break;
            default:
                if (watchedCategory) {
                    newDescription = watchedCategory;
                }
                break;
        }

        form.setValue('description', newDescription, { shouldValidate: true });

    }, [watchedCategory, watchedCustomerId, customers, form, isEditMode]);


    const handleAddNewCategory = async () => {
        const trimmedName = newCategory.trim();
        if (!trimmedName) {
            toast({ title: "Error", description: "Category name cannot be empty.", variant: "destructive" });
            return;
        }
        try {
            await addExpenseCategory(trimmedName);
            toast({ title: "Category Added", description: `"${trimmedName}" has been added.` });
            await loadDynamicData();
            form.setValue('category', trimmedName, { shouldValidate: true });
            setNewCategory("");
            setIsAddCategoryOpen(false);
        } catch (error) {
            toast({ title: "Error", description: "Failed to add new category.", variant: "destructive" });
        }
    };

    const categoriesThatNeedCustomer = ['Credit Payment', 'GPay Payment', 'Manual Credit', 'New Connection Fee'];

    const handleSubmit = (values: FormValues) => {
        const transactionData: Transaction = {
            id: initialData?.id || `TXN_NEW_${Date.now()}`,
            reportId: initialData?.reportId,
            ...values,
            customerId: categoriesThatNeedCustomer.includes(values.category) ? values.customerId : undefined,
        };
        onSave(transactionData);
    };

    return (
        <>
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
                        name="category"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Category</FormLabel>
                                <div className="flex items-center gap-2">
                                    <Select onValueChange={field.onChange} value={field.value}>
                                        <FormControl><SelectTrigger><SelectValue placeholder="Select a category" /></SelectTrigger></FormControl>
                                        <SelectContent>
                                            {availableCategories.map(cat => (
                                                <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <Button type="button" variant="outline" size="icon" onClick={() => setIsAddCategoryOpen(true)}>
                                        <PlusCircle className="h-4 w-4" />
                                    </Button>
                                </div>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    {categoriesThatNeedCustomer.includes(watchedCategory) && (
                         <FormField
                            control={form.control}
                            name="customerId"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Customer</FormLabel>
                                    <Select onValueChange={field.onChange} value={field.value || undefined}>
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
                                        disabled={!!watchedCategory && watchedCategory !== 'Other'}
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
            <Dialog open={isAddCategoryOpen} onOpenChange={setIsAddCategoryOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Add New Category</DialogTitle>
                        <DialogDescription>
                            This will add the new category to the list for future use.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <Input 
                            placeholder="e.g., Vehicle Maintenance" 
                            value={newCategory}
                            onChange={(e) => setNewCategory(e.target.value)}
                        />
                        <Button onClick={handleAddNewCategory} className="w-full">Add Category</Button>
                    </div>
                </DialogContent>
            </Dialog>
        </>
    )
}
