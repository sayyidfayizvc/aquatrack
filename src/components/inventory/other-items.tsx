"use client";

import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";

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
                <div className="grid grid-cols-2 gap-4 mb-6 text-center">
                    <div className="p-4 bg-secondary rounded-lg">
                        <p className="text-sm text-muted-foreground">Dispensers</p>
                        <p className="text-2xl font-bold">{items.dispensers}</p>
                    </div>
                    <div className="p-4 bg-secondary rounded-lg">
                        <p className="text-sm text-muted-foreground">Stands</p>
                        <p className="text-2xl font-bold">{items.stands}</p>
                    </div>
                </div>
                 <Separator className="my-4" />
                 <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSave)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="dispensers"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Update Dispensers Count</FormLabel>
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
                                    <FormLabel>Update Stands Count</FormLabel>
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
