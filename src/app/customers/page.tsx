
"use client"

import { useState, useEffect, useMemo, useCallback } from "react"
import { PlusCircle, Download } from "lucide-react"

import { getColumns } from "@/components/customers/columns"
import { DataTable } from "@/components/customers/data-table"
import { customerSchema, type Customer } from "@/components/customers/schema"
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
import { getCustomers, saveCustomer, deleteCustomer } from "@/lib/storage"

export default function CustomersPage() {
    const [allCustomers, setAllCustomers] = useState<Customer[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isFormDialogOpen, setIsFormDialogOpen] = useState(false);
    const [editingCustomer, setEditingCustomer] = useState<Customer | undefined>();
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [customerToDelete, setCustomerToDelete] = useState<Customer | undefined>();
    const { toast } = useToast();

    const refreshCustomers = useCallback(async () => {
        setIsLoading(true);
        try {
            const customers = await getCustomers();
            setAllCustomers(customers);
        } catch (error) {
            toast({
                title: "Error fetching customers",
                description: "Could not load customer data. Please try again.",
                variant: "destructive",
            });
        } finally {
            setIsLoading(false);
        }
    }, [toast]);
    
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

    const handleSaveCustomer = async (customerData: Customer) => {
        const isNew = customerData.id.startsWith('CUST_NEW');
        const originalCustomers = [...allCustomers];
        
        // Optimistic UI update
        const existingIndex = allCustomers.findIndex(c => c.id === customerData.id);
        if (isNew) {
            setAllCustomers(prev => [...prev, { ...customerData, id: 'temp-id' }]);
        } else {
            setAllCustomers(prev => prev.map(c => c.id === customerData.id ? customerData : c));
        }

        handleCloseForm();
        
        try {
            await saveCustomer(customerData);
            refreshCustomers(); // Re-fetch from sheet to get the final state
            toast({
                title: isNew ? "Customer Created" : "Customer Updated",
                description: `Customer "${customerData.name}" has been saved.`,
            });
        } catch (error) {
            setAllCustomers(originalCustomers); // Revert on error
            toast({
                title: "Save failed",
                description: "Could not save customer to the sheet.",
                variant: "destructive",
            });
        }
    };
    
    const handleToggleStatus = async (customer: Customer) => {
        const updatedCustomer = { ...customer, active: !customer.active };
        const originalCustomers = [...allCustomers];
        
        // Optimistic UI update
        setAllCustomers(prev => prev.map(c => c.id === updatedCustomer.id ? updatedCustomer : c));

        try {
            await saveCustomer(updatedCustomer);
            refreshCustomers();
            toast({
                title: "Status Updated",
                description: `Customer "${customer.name}" is now ${updatedCustomer.active ? 'active' : 'inactive'}.`
            });
        } catch (error) {
             setAllCustomers(originalCustomers);
             toast({
                title: "Update failed",
                description: "Could not update customer status.",
                variant: "destructive",
            });
        }
    }

    const handleDelete = (customer: Customer) => {
        setCustomerToDelete(customer);
        setIsDeleteDialogOpen(true);
    };

    const handleConfirmDelete = async () => {
        if (!customerToDelete) return;

        const customerId = customerToDelete.id;
        const customerName = customerToDelete.name;
        const originalCustomers = [...allCustomers];

        // Optimistic UI update
        setAllCustomers(prev => prev.filter(c => c.id !== customerId));
        setIsDeleteDialogOpen(false);

        try {
            await deleteCustomer(customerId);
            toast({
                title: "Customer Deleted",
                description: `Customer "${customerName}" has been deleted.`,
            });
        } catch (error) {
            setAllCustomers(originalCustomers);
            toast({
                title: "Delete failed",
                description: "Could not delete customer from the sheet.",
                variant: "destructive",
            });
        } finally {
            setCustomerToDelete(undefined);
        }
    };

    const handleExport = () => {
        if (allCustomers.length === 0) {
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
            ...allCustomers.map(toCsvRow)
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
                {isLoading ? (
                    <div className="flex justify-center items-center h-64">
                        <p>Loading customers from Google Sheet...</p>
                    </div>
                ) : (
                    <DataTable columns={columns} data={allCustomers} />
                )}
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
