"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { PlusCircle, CalendarIcon, MoreHorizontal, Pencil } from "lucide-react";

import { RefillEntry, refillEntrySchema } from "@/lib/inventory";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

interface RefillHistoryProps {
    history: RefillEntry[];
    onSave: (data: RefillEntry) => void;
    onUpdate: (data: RefillEntry) => void;
}

const formSchema = refillEntrySchema.omit({ id: true });
type FormValues = z.infer<typeof formSchema>;

const VISIBLE_ITEMS_INCREMENT = 5;

export function RefillHistory({ history, onSave, onUpdate }: RefillHistoryProps) {
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingEntry, setEditingEntry] = useState<RefillEntry | null>(null);
    const [visibleCount, setVisibleCount] = useState(VISIBLE_ITEMS_INCREMENT);

    const sortedHistory = history.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const form = useForm<FormValues>({
        resolver: zodResolver(formSchema),
    });

    useEffect(() => {
        if (!isDialogOpen) {
            setEditingEntry(null);
        }
    }, [isDialogOpen]);

    useEffect(() => {
        form.reset(editingEntry ? {
            ...editingEntry,
            date: new Date(editingEntry.date)
        } : {
            date: new Date(),
            cans: 100,
            pricePerCan: 10,
            paid: true,
        });
    }, [editingEntry, form]);

    const handleOpenDialog = (entry: RefillEntry | null) => {
        setEditingEntry(entry);
        setIsDialogOpen(true);
    };

    const handleCloseDialog = () => {
        setIsDialogOpen(false);
    };

    const handleSubmit = (values: FormValues) => {
        if (editingEntry) {
            onUpdate({ ...editingEntry, ...values });
        } else {
            onSave({
                id: `REF${Date.now()}`,
                ...values,
            });
        }
        handleCloseDialog();
    };

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between">
                <div>
                    <CardTitle>Refill History</CardTitle>
                    <CardDescription>Log of new can purchases.</CardDescription>
                </div>
                 <Button size="sm" onClick={() => handleOpenDialog(null)}>
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Add Refill
                </Button>
            </CardHeader>
            <CardContent>
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>{editingEntry ? 'Edit Refill' : 'Add New Refill'}</DialogTitle>
                        </DialogHeader>
                        <Form {...form}>
                            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                                <FormField
                                    control={form.control}
                                    name="date"
                                    render={({ field }) => (
                                        <FormItem className="flex flex-col">
                                        <FormLabel>Purchase Date</FormLabel>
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
                                    name="cans"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Number of Cans</FormLabel>
                                            <FormControl><Input type="number" {...field} onChange={e => field.onChange(parseInt(e.target.value, 10))} /></FormControl>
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
                                            <FormControl><Input type="number" {...field} onChange={e => field.onChange(parseFloat(e.target.value))} /></FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                 <FormField
                                    control={form.control}
                                    name="paid"
                                    render={({ field }) => (
                                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                                            <div className="space-y-0.5">
                                                <FormLabel>Paid</FormLabel>
                                                <p className="text-xs text-muted-foreground">Have you paid for this refill load?</p>
                                            </div>
                                            <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                                        </FormItem>
                                    )}
                                />
                                <Button type="submit" className="w-full">{editingEntry ? 'Save Changes' : 'Save Refill'}</Button>
                            </form>
                        </Form>
                    </DialogContent>
                </Dialog>
                <div className="space-y-4">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Date</TableHead>
                                <TableHead>Cans</TableHead>
                                <TableHead>Total Cost</TableHead>
                                <TableHead>Paid</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {sortedHistory.length > 0 ? (
                                sortedHistory.slice(0, visibleCount).map(item => (
                                    <TableRow key={item.id}>
                                        <TableCell>{format(new Date(item.date), "dd/MM/yyyy")}</TableCell>
                                        <TableCell>{item.cans}</TableCell>
                                        <TableCell>{new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(item.cans * item.pricePerCan)}</TableCell>
                                        <TableCell>{item.paid ? "Yes" : "No"}</TableCell>
                                        <TableCell className="text-right">
                                            <DropdownMenu>
                                              <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" className="h-8 w-8 p-0">
                                                  <span className="sr-only">Open menu</span>
                                                  <MoreHorizontal className="h-4 w-4" />
                                                </Button>
                                              </DropdownMenuTrigger>
                                              <DropdownMenuContent align="end">
                                                <DropdownMenuItem onClick={() => handleOpenDialog(item)}>
                                                    <Pencil className="mr-2 h-4 w-4" />
                                                    Edit
                                                </DropdownMenuItem>
                                              </DropdownMenuContent>
                                            </DropdownMenu>
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center">No refill history.</TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                    {sortedHistory.length > visibleCount && (
                        <div className="text-center">
                            <Button variant="secondary" onClick={() => setVisibleCount(prev => prev + VISIBLE_ITEMS_INCREMENT)}>
                                Show More
                            </Button>
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}
