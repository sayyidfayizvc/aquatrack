"use client"

import { useState, useEffect, useMemo, useCallback } from "react"
import { z } from "zod"
import { PlusCircle, Download } from "lucide-react"

import { getColumns } from "@/components/customers/columns"
import { DataTable } from "@/components/customers/data-table"
import { customerSchema, type Customer } from "@/components/customers/schema"
import { customers as seedCustomers } from "@/lib/data"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { useToast } from "@/hooks/use-toast"
import { CustomerForm } from "@/components/customers/customer-form"

function getStoredCustomers(): Customer[] {
    if (typeof window === "undefined") {
        return seedCustomers;
    }
    const storedData = localStorage.getItem("customers");
    if (storedData) {
        try {
            const storedCustomers = z.array(customerSchema).parse(JSON.parse(storedData));
            const allCustomerIds = new Set(storedCustomers.map(c => c.id));
            const customersToPrepend = seedCustomers.filter(c => !allCustomerIds.has(c.id));
            const allCustomers = [...customersToPrepend, ...storedCustomers];
            return allCustomers;
        } catch (e) {
            console.error("Error parsing customers from localStorage, seeding with initial data.", e);
            localStorage.setItem("customers", JSON.stringify(seedCustomers));
            return seedCustomers;
        }
    }
    localStorage.setItem("customers", JSON.stringify(seedCustomers));
    return seedCustomers;
}

function saveCustomers(customers: Customer[]) {
    if (typeof window === "undefined") return;
    localStorage.setItem("customers", JSON.stringify(customers));
}

export default function CustomersPage() {
    const [allCustomers, setAllCustomers] = useState<Customer[]>([]);
    const [isFormDialogOpen, setIsFormDialogOpen] = useState(false);
    const [editingCustomer, setEditingCustomer] = useState<Customer | undefined>();
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [customerToDelete, setCustomerToDelete] = useState<Customer | undefined>();
    const { toast } = useToast();

    const refreshCustomers = useCallback(() => {
        setAllCustomers(getStoredCustomers());
    }, []);
    
    useEffect(() => {
        refreshCustomers();
    }, [refreshCustomers]);

    const handleOpenForm = (customer?: Customer) => {
        setEditingCustomer(customer);
        setIsFormDialogOpen(true);
    };

    const handleCloseForm = () => {
        setEditingCustomer(undefined);
        setIsFormDialogOpen(false);
    }

    const handleSaveCustomer = (customerData: Customer) => {
        const newCustomers = [...allCustomers];
        const existingIndex = newCustomers.findIndex(c => c.id === customerData.id);

        if (existingIndex > -1) {
            newCustomers[existingIndex] = customerData;
        } else {
            newCustomers.push(customerData);
        }

        saveCustomers(newCustomers);
        refreshCustomers();
        handleCloseForm();
        toast({
            title: existingIndex > -1 ? "Customer Updated" : "Customer Created",
            description: `Customer "${customerData.name}" has been saved.`,
        });
    };
    
    const handleToggleStatus = (customer: Customer) => {
        const updatedCustomer = { ...customer, active: !customer.active };
        const newCustomers = allCustomers.map(c => c.id === updatedCustomer.id ? updatedCustomer : c);
        saveCustomers(newCustomers);
        refreshCustomers();
        toast({
            title: "Status Updated",
            description: `Customer "${customer.name}" is now ${updatedCustomer.active ? 'active' : 'inactive'}.`
        })
    }

    const handleDelete = (customer: Customer) => {
        setCustomerToDelete(customer);
        setIsDeleteDialogOpen(true);
    };

    const handleConfirmDelete = () => {
        if (!customerToDelete) return;
        const newCustomers = allCustomers.filter(c => c.id !== customerToDelete.id);
        saveCustomers(newCustomers);
        refreshCustomers();
        toast({
            title: "Customer Deleted",
            description: `Customer "${customerToDelete.name}" has been deleted.`,
            variant: "destructive"
        });
        setIsDeleteDialogOpen(false);
        setCustomerToDelete(undefined);
    };

    const handleExport = () => {
        const customersToExport = getStoredCustomers();
        if (customersToExport.length === 0) {
            toast({
                title: "No Customers to Export",
                description: "There is no customer data to export.",
                variant: "destructive"
            });
            return;
        }

        const headers = ["ID", "Name", "Area", "Phone", "Price per Can", "Status"];
        
        const toCsvRow = (customer: Customer) => [
            customer.id,
            `"${customer.name.replace(/"/g, '""')}"`,
            `"${customer.area.replace(/"/g, '""')}"`,
            customer.phone || 'N/A',
            customer.pricePerCan,
            customer.active ? 'Active' : 'Inactive'
        ].join(',');

        const csvContent = [
            headers.join(','),
            ...customersToExport.map(toCsvRow)
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', 'customers.csv');
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        
        toast({
            title: "Export Successful",
            description: "Your customer data has been exported to `customers.csv`.",
        });
    };

    const columns = useMemo(() => getColumns({
        onEdit: handleOpenForm,
        onDelete: handleDelete,
        onToggleStatus: handleToggleStatus
    }), [allCustomers]);

    return (
        <div className="p-4 md:p-8">
            <div className="max-w-6xl mx-auto">
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">Customers</h1>
                        <p className="text-muted-foreground">Manage your customer list and their pricing.</p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button variant="outline" onClick={handleExport}>
                            <Download className="mr-2 h-4 w-4" />
                            Export Data
                        </Button>
                        <Button onClick={() => handleOpenForm()}>
                            <PlusCircle className="mr-2 h-4 w-4" />
                            Add Customer
                        </Button>
                    </div>
                </div>
                <DataTable columns={columns} data={allCustomers} />
            </div>

            <Dialog open={isFormDialogOpen} onOpenChange={setIsFormDialogOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>{editingCustomer ? 'Edit Customer' : 'Add New Customer'}</DialogTitle>
                        <DialogDescription>
                            Fill in the details below. Click save when you're done.
                        </DialogDescription>
                    </DialogHeader>
                    <CustomerForm 
                        initialData={editingCustomer}
                        onSave={handleSaveCustomer}
                        onCancel={handleCloseForm}
                    />
                </DialogContent>
            </Dialog>

            <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete the customer "{customerToDelete?.name}".
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleConfirmDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
