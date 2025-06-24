"use client";

import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";

interface OtherItemsProps {
    items: {
        dispensers: number;
        stands: number;
    };
    onSave: (data: { dispensers: number; stands: number }) => void;
}

const otherItemsFormSchema = z.object({
    dispensers: z.coerce.number().min(0, "Cannot be negative"),
    stands: z.coerce.number().min(0, "Cannot be negative"),
});
type OtherItemsFormValues = z.infer<typeof otherItemsFormSchema>;

export function OtherItems({ items, onSave }: OtherItemsProps) {
    const form = useForm<OtherItemsFormValues>({
        resolver: zodResolver(otherItemsFormSchema),
        values: items,
    });
    
    return (
        <Card>
            <CardHeader>
                <CardTitle>Other Items</CardTitle>
                <CardDescription>Manage stock of dispensers and stands.</CardDescription>
            </CardHeader>
            <CardContent>
                 <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSave)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="dispensers"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Dispensers</FormLabel>
                                    <FormControl><Input type="number" {...field} /></FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                         <FormField
                            control={form.control}
                            name="stands"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Stands</FormLabel>
                                    <FormControl><Input type="number" {...field} /></FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <Button type="submit" className="w-full">Save Item Counts</Button>
                    </form>
                </Form>
            </CardContent>
        </Card>
    );
}
