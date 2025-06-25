
"use client";

import { useState, useEffect, useCallback } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { PlusCircle } from "lucide-react";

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
import { type Customer } from "./schema";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { getAreas, addArea } from "@/lib/storage";

// Define a stricter schema specifically for form validation
const customerFormSchema = z.object({
    name: z.string().min(1, 'Name is required'),
    phone: z.string().min(1, 'Phone number is required'),
    area: z.string().min(1, 'Area is required'),
    address: z.string().optional(),
    pricePerCan: z.coerce.number().positive('Price must be positive'),
    active: z.coerce.boolean(),
});

type CustomerFormValues = z.infer<typeof customerFormSchema>;

interface CustomerFormProps {
    initialData?: Customer;
    onSave: (data: Customer) => void;
    onCancel: () => void;
}

export function CustomerForm({ initialData, onSave, onCancel }: CustomerFormProps) {
    const isEditMode = !!initialData;
    const [areas, setAreas] = useState<string[]>([]);
    const [isAddAreaOpen, setIsAddAreaOpen] = useState(false);
    const [newArea, setNewArea] = useState("");
    const { toast } = useToast();

    const refreshAreas = useCallback(async () => {
        try {
            const fetchedAreas = await getAreas();
            setAreas(fetchedAreas);
        } catch (error) {
            toast({ title: "Error", description: "Could not fetch areas.", variant: "destructive" });
        }
    }, [toast]);

    useEffect(() => {
        refreshAreas();
    }, [refreshAreas]);

    const handleAddArea = async () => {
        if (!newArea.trim()) {
            toast({ title: "Error", description: "Area name cannot be empty.", variant: "destructive" });
            return;
        }
        try {
            await addArea(newArea.trim());
            toast({ title: "Area Added", description: `"${newArea.trim()}" has been added.` });
            setNewArea("");
            setIsAddAreaOpen(false);
            await refreshAreas();
        } catch (error) {
            toast({ title: "Error", description: "Failed to add new area.", variant: "destructive" });
        }
    };

    const form = useForm<CustomerFormValues>({
        resolver: zodResolver(customerFormSchema),
        defaultValues: initialData ? {
            name: initialData.name,
            phone: initialData.phone || "",
            area: initialData.area || "",
            address: initialData.address || "",
            pricePerCan: initialData.pricePerCan,
            active: initialData.active,
        } : {
            name: "",
            phone: "",
            area: "",
            address: "",
            pricePerCan: 70, // A sensible default
            active: true,
        },
    });

    const handleSubmit = (values: CustomerFormValues) => {
        const customerData: Customer = {
            id: initialData?.id || `CUST_NEW_${Date.now()}`,
            ...values,
            address: values.address || undefined,
        };
        onSave(customerData);
    };

    return (
        <>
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
                     <div className="flex items-end gap-2">
                        <FormField
                            control={form.control}
                            name="area"
                            render={({ field }) => (
                                <FormItem className="flex-grow">
                                    <FormLabel>Area</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select an area" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {areas.map(area => <SelectItem key={area} value={area}>{area}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <Button type="button" variant="outline" size="icon" onClick={() => setIsAddAreaOpen(true)}>
                            <PlusCircle className="h-4 w-4" />
                        </Button>
                    </div>

                    <FormField
                        control={form.control}
                        name="address"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Address (Optional)</FormLabel>
                                <FormControl>
                                    <Textarea placeholder="e.g., #123, 4th Main, 5th Cross" {...field} />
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
                                <FormLabel>Phone Number</FormLabel>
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
            <Dialog open={isAddAreaOpen} onOpenChange={setIsAddAreaOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Add New Area</DialogTitle>
                        <DialogDescription>
                            Enter the name of the new area to add it to the dropdown list.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <Input 
                            placeholder="e.g., HSR Layout" 
                            value={newArea}
                            onChange={(e) => setNewArea(e.target.value)}
                        />
                        <Button onClick={handleAddArea} className="w-full">Add Area</Button>
                    </div>
                </DialogContent>
            </Dialog>
        </>
    )
}
