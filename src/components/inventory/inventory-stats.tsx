
"use client";

import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { useEffect } from "react";

interface InventoryStatsProps {
    stats: {
        totalStockCans: number;
        cansWithCustomers: number;
        cansInWarehouse: number;
        damagedCans: number;
    };
    onSave: (data: { totalStockCans: number; damagedCans: number }) => void;
}

const statsFormSchema = z.object({
    totalStockCans: z.coerce.number().min(0, "Cannot be negative"),
    damagedCans: z.coerce.number().min(0, "Cannot be negative"),
});
type StatsFormValues = z.infer<typeof statsFormSchema>;

export function InventoryStats({ stats, onSave }: InventoryStatsProps) {
    const form = useForm<StatsFormValues>({
        resolver: zodResolver(statsFormSchema),
        defaultValues: {
            totalStockCans: stats.totalStockCans,
            damagedCans: stats.damagedCans,
        },
    });

    useEffect(() => {
        form.reset({
            totalStockCans: stats.totalStockCans,
            damagedCans: stats.damagedCans,
        });
    }, [stats, form]);

    return (
        <Card>
            <CardHeader>
                <CardTitle>Can Inventory Stats</CardTitle>
                <CardDescription>An overview of your water can stock.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 text-center">
                    <div className="p-4 bg-secondary rounded-lg">
                        <p className="text-sm text-muted-foreground">Total Cans</p>
                        <p className="text-2xl font-bold">{stats.totalStockCans}</p>
                    </div>
                    <div className="p-4 bg-secondary rounded-lg">
                        <p className="text-sm text-muted-foreground">In Warehouse</p>
                        <p className="text-2xl font-bold">{stats.cansInWarehouse}</p>
                    </div>
                     <div className="p-4 bg-secondary rounded-lg">
                        <p className="text-sm text-muted-foreground">With Customers</p>
                        <p className="text-2xl font-bold text-accent">{stats.cansWithCustomers}</p>
                    </div>
                    <div className="p-4 bg-secondary rounded-lg">
                        <p className="text-sm text-muted-foreground">Damaged</p>
                        <p className="text-2xl font-bold text-destructive">{stats.damagedCans}</p>
                    </div>
                </div>
                
                <Separator className="my-6" />

                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSave)} className="space-y-4">
                        <p className="text-sm font-medium text-muted-foreground">Manual Adjustments</p>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                             <FormField
                                control={form.control}
                                name="totalStockCans"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Update Total Cans</FormLabel>
                                        <FormControl>
                                            <Input type="number" {...field} onChange={(e) => field.onChange(parseInt(e.target.value, 10) || 0)} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="damagedCans"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Update Damaged Cans</FormLabel>
                                        <FormControl>
                                            <Input type="number" {...field} onChange={(e) => field.onChange(parseInt(e.target.value, 10) || 0)} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <Button type="submit">Save Adjustments</Button>
                        </div>
                         <p className="text-xs text-muted-foreground pt-2">
                           Note: 'Total Cans' is the overall count of cans your business owns.
                           'With Customers' is auto-calculated from reports.
                           'In Warehouse' is `Total Cans - With Customers - Damaged`.
                           Add new cans via the "Item Purchases" section.
                        </p>
                    </form>
                </Form>
            </CardContent>
        </Card>
    );
}
