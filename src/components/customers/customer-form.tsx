
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";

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
import { Switch } from "@/components/ui/switch";
import { customerSchema, type Customer } from "./schema";

const customerFormSchema = customerSchema.omit({ id: true });
type CustomerFormValues = z.infer<typeof customerFormSchema>;

interface CustomerFormProps {
    initialData?: Customer;
    onSave: (data: Customer) => void;
    onCancel: () => void;
}

export function CustomerForm({ initialData, onSave, onCancel }: CustomerFormProps) {
    const isEditMode = !!initialData;

    const form = useForm<CustomerFormValues>({
        resolver: zodResolver(customerFormSchema),
        defaultValues: initialData ? {
            name: initialData.name,
            phone: initialData.phone || "",
            area: initialData.area,
            pricePerCan: initialData.pricePerCan,
            active: initialData.active,
        } : {
            name: "",
            phone: "",
            area: "",
            pricePerCan: 30, // A sensible default
            active: true,
        },
    });

    const handleSubmit = (values: CustomerFormValues) => {
        const customerData: Customer = {
            id: initialData?.id || `CUST_NEW_${Date.now()}`,
            ...values,
            phone: values.phone || undefined, // Ensure optional field is handled
        };
        onSave(customerData);
    };

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
                <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Customer Name</FormLabel>
                            <FormControl>
                                <Input placeholder="e.g., Modern Apartments" {...field} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="area"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Area</FormLabel>
                            <FormControl>
                                <Input placeholder="e.g., Koramangala" {...field} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Phone Number (Optional)</FormLabel>
                            <FormControl>
                                <Input placeholder="e.g., 9876543210" {...field} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="pricePerCan"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Price per Can (₹)</FormLabel>
                            <FormControl>
                                <Input type="number" {...field} onChange={e => field.onChange(parseFloat(e.target.value) || 0)} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="active"
                    render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                            <div className="space-y-0.5">
                                <FormLabel>Active Status</FormLabel>
                                <FormDescription>
                                    Inactive customers will not appear in new report dropdowns.
                                </FormDescription>
                            </div>
                            <FormControl>
                                <Switch
                                    checked={field.value}
                                    onCheckedChange={field.onChange}
                                />
                            </FormControl>
                        </FormItem>
                    )}
                />
                <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={onCancel}>
                        Cancel
                    </Button>
                    <Button type="submit">{isEditMode ? "Save Changes" : "Create Customer"}</Button>
                </div>
            </form>
        </Form>
    )
}
