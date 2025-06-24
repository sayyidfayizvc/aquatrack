
"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { PlusCircle, CalendarIcon, MoreHorizontal, Pencil } from "lucide-react";

import { ItemPurchase, itemPurchaseSchema } from "@/lib/inventory";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

interface ItemPurchasesProps {
    items: {
        dispensers: number;
        stands: number;
    };
    history: ItemPurchase[];
    onSavePurchase: (data: ItemPurchase) => void;
    onUpdatePurchase: (data: ItemPurchase) => void;
}

const formSchema = itemPurchaseSchema.omit({ id: true });
type FormValues = z.infer<typeof formSchema>;

export function ItemPurchases({ items, history, onSavePurchase, onUpdatePurchase }: ItemPurchasesProps) {
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingEntry, setEditingEntry] = useState<ItemPurchase | null>(null);

    const form = useForm<FormValues>({
        resolver: zodResolver(formSchema),
    });

    useEffect(() => {
        if (editingEntry) {
            form.reset({
                ...editingEntry,
                date: new Date(editingEntry.date)
            });
        } else {
            form.reset({
                date: new Date(),
                itemType: 'can',
                quantity: 1,
                totalCost: 0,
                paid: true,
            });
        }
    }, [editingEntry, form]);

    const handleOpenDialog = (entry: ItemPurchase | null) => {
        setEditingEntry(entry);
        setIsDialogOpen(true);
    };

    const handleSubmit = (values: FormValues) => {
        if (editingEntry) {
            onUpdatePurchase({ id: editingEntry.id, ...values });
        } else {
            onSavePurchase({ id: `ITEM${Date.now()}`, ...values });
        }
        setIsDialogOpen(false);
    };

    return (
        <Card>
            <CardHeader className="flex flex-row items-start justify-between">
                <div>
                    <CardTitle>Item Purchases</CardTitle>
                    <CardDescription>Log purchases of new cans, dispensers, and stands.</CardDescription>
                </div>
                <Button size="sm" onClick={() => handleOpenDialog(null)}>
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Add Purchase
                </Button>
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

                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>{editingEntry ? 'Edit Purchase' : 'Add New Purchase'}</DialogTitle>
                        </DialogHeader>
                        <Form {...form}>
                            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                                <FormField control={form.control} name="date" render={({ field }) => (
                                    <FormItem className="flex flex-col"><FormLabel>Purchase Date</FormLabel>
                                        <Popover><PopoverTrigger asChild><FormControl>
                                            <Button variant={"outline"} className={cn("w-full pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>
                                                {field.value ? format(field.value, "PPP") : <span>Pick a date</span>}
                                                <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                            </Button>
                                        </FormControl></PopoverTrigger>
                                        <PopoverContent className="w-auto p-0" align="start">
                                            <Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus />
                                        </PopoverContent></Popover><FormMessage />
                                    </FormItem>)}
                                />
                                <FormField control={form.control} name="itemType" render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Item Type</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl><SelectTrigger><SelectValue placeholder="Select an item" /></SelectTrigger></FormControl>
                                            <SelectContent>
                                                <SelectItem value="can">New Can</SelectItem>
                                                <SelectItem value="dispenser">Dispenser</SelectItem>
                                                <SelectItem value="stand">Stand</SelectItem>
                                            </SelectContent>
                                        </Select><FormMessage />
                                    </FormItem>)}
                                />
                                <FormField control={form.control} name="quantity" render={({ field }) => (
                                    <FormItem><FormLabel>Quantity</FormLabel>
                                    <FormControl><Input type="number" {...field} onChange={(e) => {
                                        const num = parseInt(e.target.value, 10);
                                        field.onChange(isNaN(num) ? 0 : num);
                                    }} /></FormControl><FormMessage /></FormItem>)}
                                />
                                <FormField control={form.control} name="totalCost" render={({ field }) => (
                                    <FormItem><FormLabel>Total Cost (₹)</FormLabel>
                                    <FormControl><Input type="number" {...field} onChange={(e) => {
                                        const num = parseFloat(e.target.value);
                                        field.onChange(isNaN(num) ? 0 : num);
                                    }}/></FormControl><FormMessage /></FormItem>)}
                                />
                                <FormField control={form.control} name="paid" render={({ field }) => (
                                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                                        <div className="space-y-0.5">
                                            <FormLabel>Paid</FormLabel>
                                            <p className="text-xs text-muted-foreground">Have you paid for this purchase?</p>
                                        </div>
                                        <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                                    </FormItem>
                                )} />
                                <Button type="submit" className="w-full">{editingEntry ? 'Save Changes' : 'Save Purchase'}</Button>
                            </form>
                        </Form>
                    </DialogContent>
                </Dialog>

                <div className="mt-4 border-t pt-4">
                     <h4 className="text-sm font-medium text-muted-foreground mb-2">Purchase History</h4>
                     <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Date</TableHead>
                                <TableHead>Item</TableHead>
                                <TableHead>Qty</TableHead>
                                <TableHead>Cost</TableHead>
                                <TableHead>Paid</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {history.length > 0 ? (
                                history.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(item => (
                                    <TableRow key={item.id}>
                                        <TableCell>{format(new Date(item.date), "dd/MM/yyyy")}</TableCell>
                                        <TableCell className="capitalize">{item.itemType}</TableCell>
                                        <TableCell>{item.quantity}</TableCell>
                                        <TableCell>{new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(item.totalCost)}</TableCell>
                                        <TableCell>{item.paid ? "Yes" : "No"}</TableCell>
                                        <TableCell className="text-right">
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild><Button variant="ghost" className="h-8 w-8 p-0"><span className="sr-only">Open menu</span><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <DropdownMenuItem onClick={() => handleOpenDialog(item)}><Pencil className="mr-2 h-4 w-4" />Edit</DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow><TableCell colSpan={6} className="text-center">No purchase history.</TableCell></TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>
            </CardContent>
        </Card>
    );
}
