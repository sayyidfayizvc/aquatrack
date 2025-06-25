
"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { PlusCircle } from "lucide-react";
import { CustomerForm } from "@/components/customers/customer-form";
import { saveCustomer } from "@/lib/storage";
import { useToast } from "@/hooks/use-toast";
import type { Customer } from "@/components/customers/schema";

interface CustomerSelectionDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectCustomer: (customerId: string) => void;
  customers: Customer[];
  refreshCustomers: () => Promise<void>;
}

export function CustomerSelectionDialog({
  isOpen,
  onClose,
  onSelectCustomer,
  customers,
  refreshCustomers,
}: CustomerSelectionDialogProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [isAddCustomerOpen, setIsAddCustomerOpen] = useState(false);
  const { toast } = useToast();

  const filteredCustomers = customers.filter(customer =>
    customer.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSaveNewCustomer = async (newCustomerData: Customer) => {
    try {
        await saveCustomer(newCustomerData);
        toast({
            title: "Customer Created",
            description: `Customer "${newCustomerData.name}" has been added.`,
        });
        setIsAddCustomerOpen(false);
        await refreshCustomers(); // Refresh the list
    } catch (error) {
        toast({
            title: "Save failed",
            description: "Could not save the new customer.",
            variant: "destructive",
        });
    }
  };


  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Select a Customer</DialogTitle>
            <DialogDescription>
              Search for an existing customer or add a new one.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            <Input
              placeholder="Search by name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
             <Button variant="outline" onClick={() => setIsAddCustomerOpen(true)}>
                <PlusCircle className="mr-2 h-4 w-4" />
                Add New Customer
             </Button>

            <ScrollArea className="h-[300px] border rounded-md">
              <div className="p-4">
                {filteredCustomers.length > 0 ? (
                  <div className="space-y-2">
                    {filteredCustomers.map((customer) => (
                      <div
                        key={customer.id}
                        className="flex items-center justify-between"
                      >
                        <div>
                          <p className="font-medium">{customer.name}</p>
                          <p className="text-sm text-muted-foreground">{customer.area}</p>
                        </div>
                        <Button
                          size="sm"
                          onClick={() => onSelectCustomer(customer.id)}
                        >
                          Select
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-center text-muted-foreground">No customers found.</p>
                )}
              </div>
            </ScrollArea>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isAddCustomerOpen} onOpenChange={setIsAddCustomerOpen}>
        <DialogContent className="sm:max-w-md">
            <DialogHeader>
                <DialogTitle>Add New Customer</DialogTitle>
                <DialogDescription>
                    Fill in the details below. Click save when you're done.
                </DialogDescription>
            </DialogHeader>
            <CustomerForm 
                onSave={handleSaveNewCustomer}
                onCancel={() => setIsAddCustomerOpen(false)}
            />
        </DialogContent>
      </Dialog>
    </>
  );
}
