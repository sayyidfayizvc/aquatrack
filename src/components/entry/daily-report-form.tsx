
"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useFieldArray, useForm } from "react-hook-form";
import * as z from "zod";
import {
  CalendarIcon,
  PlusCircle,
  Trash2,
  ChevronsUpDown,
  Check,
  Search,
} from "lucide-react";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList, CommandGroup } from "@/components/ui/command";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { type Report } from "@/components/reports/schema";
import { type Customer } from "@/components/customers/schema";
import { getCustomers, saveReport, saveCustomer } from "@/lib/storage";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { CustomerForm } from "@/components/customers/customer-form";

const reportFormSchema = z.object({
  date: z.date({
    required_error: "A date is required.",
  }),
  salesmanName: z.string().min(1, "Salesman name is required."),
  loadedCans: z.coerce.number().min(0, "Loaded cans cannot be negative."),
  emptyCansReturned: z.coerce.number().min(0, "Returned cans cannot be negative."),
  cashSaleCans: z.coerce.number().min(0, "Cash sale cans cannot be negative."),
  creditSales: z.array(z.object({
      customerId: z.string().min(1, "Customer is required"),
      cans: z.coerce.number().min(1, "At least one can is required"),
  })),
  gpaySales: z.array(z.object({
      customerId: z.string().min(1, "Customer is required"),
      cans: z.coerce.number().min(1, "At least one can is required"),
  })),
  creditPayments: z.array(z.object({
      customerId: z.string().min(1, "Customer is required"),
      amount: z.coerce.number().min(1, "Amount must be at least 1"),
  })),
  newConnections: z.array(z.object({
      customerId: z.string().min(1, "Customer is required"),
      amount: z.coerce.number().min(0, "Amount cannot be negative"),
  })).optional(),
  foodExpense: z.coerce.number().min(0, "Food expense cannot be negative.").optional().default(0),
  dieselExpense: z.coerce.number().min(0, "Diesel expense cannot be negative.").optional().default(0),
  commissionPaid: z.coerce.number().min(0, "Commission cannot be negative.").optional().default(0),
  balanceCashReturned: z.coerce.number({invalid_type_error: "Balance cash returned is required."}).min(0, "Balance cash cannot be negative."),
});

type ReportFormValues = z.infer<typeof reportFormSchema>;

type DailyReportFormProps = {
    initialData?: Report;
    onSuccess?: () => void;
}

type NewCustomerTarget = {
    arrayName: 'creditSales' | 'gpaySales' | 'creditPayments' | 'newConnections';
    index: number;
    field: 'customerId';
}

export function DailyReportForm({ initialData, onSuccess }: DailyReportFormProps) {
  const { toast } = useToast();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const isEditMode = !!initialData;
  const [isBalanceManuallySet, setIsBalanceManuallySet] = useState(isEditMode);

  const [isAddCustomerDialogOpen, setIsAddCustomerDialogOpen] = useState(false);
  const [newCustomerTargetField, setNewCustomerTargetField] = useState<NewCustomerTarget | null>(null);


  const refreshCustomers = useCallback(async () => {
    try {
        const allCustomers = await getCustomers();
        const activeCustomers = allCustomers.filter(c => c.active);
        setCustomers(activeCustomers);
    } catch (error) {
         toast({
            title: "Error fetching customers",
            description: "Could not load customer data for the form.",
            variant: "destructive",
        });
    }
  }, [toast]);

  useEffect(() => {
    refreshCustomers();
  }, [refreshCustomers]);
  
  const avgPrice = useMemo(() => {
    if (customers.length === 0) return 70; // Default price
    const activeCustomers = customers.filter(c => c.active);
    if (activeCustomers.length === 0) return 70;
    return activeCustomers.reduce((sum, c) => sum + c.pricePerCan, 0) / activeCustomers.length;
  }, [customers]);


  const defaultValues = isEditMode && initialData ? {
    ...initialData,
    creditPayments: initialData.creditPayments || [],
    newConnections: initialData.newConnections || [],
    date: new Date(initialData.date),
  } : {
      date: new Date(),
      salesmanName: "",
      loadedCans: 0,
      emptyCansReturned: 0,
      cashSaleCans: 0,
      creditSales: [],
      gpaySales: [],
      creditPayments: [],
      newConnections: [],
      foodExpense: 0,
      dieselExpense: 0,
      commissionPaid: 0,
      balanceCashReturned: 0,
  }

  const form = useForm<ReportFormValues>({
    resolver: zodResolver(reportFormSchema),
    defaultValues,
  });
  
  const formValues = form.watch();

  useEffect(() => {
    if (isBalanceManuallySet || form.formState.isSubmitting) return;

    const cashFromSales = (formValues.cashSaleCans || 0) * avgPrice;
    const cashFromPaymentsValue = (formValues.creditPayments || []).reduce((sum, p) => sum + (p.amount || 0), 0);
    const cashFromNewConnections = (formValues.newConnections || []).reduce((sum, p) => sum + (p.amount || 0), 0);
    const totalCashIn = cashFromSales + cashFromPaymentsValue + cashFromNewConnections;

    const totalExpenses = (formValues.foodExpense || 0) + (formValues.dieselExpense || 0) + (formValues.commissionPaid || 0);

    const calculatedBalance = totalCashIn - totalExpenses;
    const newBalance = parseFloat(calculatedBalance.toFixed(2));
    
    if (!isNaN(newBalance)) {
        const currentBalance = form.getValues("balanceCashReturned");
        if (newBalance !== currentBalance) {
            form.setValue("balanceCashReturned", newBalance, { shouldValidate: true });
        }
    }
  }, [
      formValues.cashSaleCans, 
      formValues.foodExpense, 
      formValues.dieselExpense, 
      formValues.commissionPaid, 
      avgPrice, 
      form, 
      isBalanceManuallySet, 
      JSON.stringify(formValues.creditPayments),
      JSON.stringify(formValues.newConnections)
  ]);


  useEffect(() => {
    if (initialData) {
        form.reset({
            ...initialData,
            creditPayments: initialData.creditPayments || [],
            newConnections: initialData.newConnections || [],
            date: new Date(initialData.date),
        });
        setIsBalanceManuallySet(true);
    }
  }, [initialData, form]);

  const { fields: creditFields, append: appendCredit, remove: removeCredit } = useFieldArray({
    control: form.control,
    name: "creditSales",
  });

  const { fields: gpayFields, append: appendGpay, remove: removeGpay } = useFieldArray({
    control: form.control,
    name: "gpaySales",
  });

  const { fields: creditPaymentFields, append: appendCreditPayment, remove: removeCreditPayment } = useFieldArray({
    control: form.control,
    name: "creditPayments",
  });
  
  const { fields: newConnectionFields, append: appendNewConnection, remove: removeNewConnection } = useFieldArray({
    control: form.control,
    name: "newConnections",
  });

  async function onSubmit(data: ReportFormValues) {
    const reportToSave: Report = {
        ...data,
        id: initialData?.id || `REP_NEW_${Date.now()}`,
    };

    try {
        await saveReport(reportToSave);
        toast({
          title: isEditMode ? "Report Updated!" : "Report Submitted!",
          description: `Successfully ${isEditMode ? 'updated' : 'submitted'} report for ${data.salesmanName} on ${format(data.date, "PPP")}.`,
        });
        
        if (!isEditMode) {
            form.reset({
                ...defaultValues, 
                date: new Date(),
                salesmanName: "",
                creditSales: [],
                gpaySales: [],
                creditPayments: [],
                newConnections: []
            });
            setIsBalanceManuallySet(false);
        }
        
        onSuccess?.();
    } catch (error) {
        toast({
          title: "Save failed",
          description: "Could not save the report to the sheet.",
          variant: "destructive",
        });
    }
  }
  
  const handleSaveNewCustomer = async (newCustomerData: Customer) => {
    try {
        const savedCustomer = await saveCustomer(newCustomerData);
        toast({
            title: "Customer Created",
            description: `Customer "${savedCustomer.name}" has been added.`,
        });
        
        setIsAddCustomerDialogOpen(false);
        await refreshCustomers();
        
        if (newCustomerTargetField) {
            const { arrayName, index, field } = newCustomerTargetField;
            form.setValue(`${arrayName}.${index}.${field}` as any, savedCustomer.id);
            setNewCustomerTargetField(null);
        }
    } catch (error) {
        console.error("Error saving new customer:", error);
        toast({
            title: "Save failed",
            description: "Could not save the new customer.",
            variant: "destructive",
        });
    }
  };

  const CustomerCombobox = ({
    field,
    form,
    fieldName,
    arrayName,
    index,
  }: {
    field: any;
    form: any;
    fieldName: string;
    arrayName: 'creditSales' | 'gpaySales' | 'creditPayments' | 'newConnections';
    index: number;
  }) => {
    const [open, setOpen] = useState(false);
    
    const onSelect = (value: string) => {
      const customerId = customers.find(c => c.name.toLowerCase() === value)?.id;
      if (customerId) {
        form.setValue(fieldName, customerId);
      }
      setOpen(false);
    };

    return (
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <FormControl>
            <Button
              variant="outline"
              role="combobox"
              className={cn(
                "w-full justify-between",
                !field.value && "text-muted-foreground"
              )}
            >
              {field.value
                ? customers.find((customer) => customer.id === field.value)?.name
                : "Select customer"}
              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            </Button>
          </FormControl>
        </PopoverTrigger>
        <PopoverContent className="w-[300px] p-0">
          <Command
            filter={(value, search) => {
                const customerName = customers.find(c => c.id === value)?.name ?? '';
                return customerName.toLowerCase().includes(search.toLowerCase()) ? 1 : 0;
            }}
          >
             <div className="p-1">
                <Button
                    onClick={(e) => {
                        e.preventDefault();
                        setNewCustomerTargetField({ arrayName, index, field: 'customerId' });
                        setIsAddCustomerDialogOpen(true);
                        setOpen(false);
                    }}
                    variant="ghost"
                    className="w-full justify-start text-primary hover:text-primary"
                >
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Add New Customer
                </Button>
            </div>
            <CommandInput
              placeholder="Search customer..."
              className="border-t"
            />
            <CommandList>
              <CommandEmpty>No customer found.</CommandEmpty>
              <CommandGroup>
                {customers.map((customer) => (
                  <CommandItem
                    value={customer.name}
                    key={customer.id}
                    onSelect={() => {
                      form.setValue(fieldName, customer.id);
                      setOpen(false);
                    }}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4",
                        customer.id === field.value
                          ? "opacity-100"
                          : "opacity-0"
                      )}
                    />
                    {customer.name}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    );
  };

  return (
    <>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <Card>
            <CardHeader>
              <CardTitle>Report Details</CardTitle>
              <CardDescription>Enter the primary details for today's report.</CardDescription>
            </CardHeader>
            <CardContent className="grid md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="date"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Date</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant={"outline"}
                            className={cn(
                              "w-full pl-3 text-left font-normal",
                              !field.value && "text-muted-foreground"
                            )}
                          >
                            {field.value ? (
                              format(field.value, "PPP")
                            ) : (
                              <span>Pick a date</span>
                            )}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value}
                          onSelect={field.onChange}
                          disabled={(date) =>
                            date > new Date() || date < new Date("1900-01-01")
                          }
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="salesmanName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Salesman Name</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Ramesh Kumar" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="loadedCans"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Cans Loaded</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="e.g., 100" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="emptyCansReturned"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Empty Cans Returned</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="e.g., 95" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Sales & Payments</CardTitle>
              <CardDescription>Log all cash, credit, GPay sales, and credit payments received.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <FormField
                control={form.control}
                name="cashSaleCans"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Cash Sale Cans</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="e.g., 50" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Separator />
              <div>
                <h3 className="text-lg font-medium">Credit Sales</h3>
                {creditFields.map((field, index) => (
                  <div key={field.id} className="grid grid-cols-1 md:grid-cols-[1fr_auto_auto] gap-x-2 gap-y-4 md:items-end mt-2 p-3 border rounded-md">
                    <FormField
                      control={form.control}
                      name={`creditSales.${index}.customerId`}
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel>Customer</FormLabel>
                          <CustomerCombobox field={field} form={form} fieldName={`creditSales.${index}.customerId`} arrayName="creditSales" index={index}/>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name={`creditSales.${index}.cans`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Cans</FormLabel>
                          <FormControl>
                            <Input type="number" placeholder="Cans" {...field} className="w-full md:w-24"/>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button type="button" variant="ghost" size="icon" onClick={() => removeCredit(index)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-2"
                  onClick={() => appendCredit({ customerId: '', cans: 1 })}
                >
                  <PlusCircle className="mr-2 h-4 w-4" /> Add Credit Sale
                </Button>
              </div>
              <Separator />
              <div>
                <h3 className="text-lg font-medium">GPay Sales</h3>
                {gpayFields.map((field, index) => (
                  <div key={field.id} className="grid grid-cols-1 md:grid-cols-[1fr_auto_auto] gap-x-2 gap-y-4 md:items-end mt-2 p-3 border rounded-md">
                    <FormField
                      control={form.control}
                      name={`gpaySales.${index}.customerId`}
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel>Customer</FormLabel>
                          <CustomerCombobox field={field} form={form} fieldName={`gpaySales.${index}.customerId`} arrayName="gpaySales" index={index}/>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name={`gpaySales.${index}.cans`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Cans</FormLabel>
                          <FormControl>
                            <Input type="number" placeholder="Cans" {...field} className="w-full md:w-24"/>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button type="button" variant="ghost" size="icon" onClick={() => removeGpay(index)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-2"
                  onClick={() => appendGpay({ customerId: '', cans: 1 })}
                >
                  <PlusCircle className="mr-2 h-4 w-4" /> Add GPay Sale
                </Button>
              </div>
              <Separator />
              <div>
                <h3 className="text-lg font-medium">Credit Payments Received</h3>
                {creditPaymentFields.map((field, index) => (
                  <div key={field.id} className="grid grid-cols-1 md:grid-cols-[1fr_auto_auto] gap-x-2 gap-y-4 md:items-end mt-2 p-3 border rounded-md">
                    <FormField
                      control={form.control}
                      name={`creditPayments.${index}.customerId`}
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel>Customer</FormLabel>
                          <CustomerCombobox field={field} form={form} fieldName={`creditPayments.${index}.customerId`} arrayName="creditPayments" index={index}/>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name={`creditPayments.${index}.amount`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Amount Received (₹)</FormLabel>
                          <FormControl>
                            <Input type="number" placeholder="Amount" {...field} className="w-full md:w-24"/>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button type="button" variant="ghost" size="icon" onClick={() => removeCreditPayment(index)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-2"
                  onClick={() => appendCreditPayment({ customerId: '', amount: 0 })}
                >
                  <PlusCircle className="mr-2 h-4 w-4" /> Add Credit Payment
                </Button>
              </div>
              <Separator />
              <div>
                <h3 className="text-lg font-medium">New Connections</h3>
                {newConnectionFields.map((field, index) => (
                  <div key={field.id} className="grid grid-cols-1 md:grid-cols-[1fr_auto_auto] gap-x-2 gap-y-4 md:items-end mt-2 p-3 border rounded-md">
                    <FormField
                      control={form.control}
                      name={`newConnections.${index}.customerId`}
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel>Customer</FormLabel>
                          <CustomerCombobox field={field} form={form} fieldName={`newConnections.${index}.customerId`} arrayName="newConnections" index={index}/>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name={`newConnections.${index}.amount`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Amount Paid (₹)</FormLabel>
                          <FormControl>
                            <Input type="number" placeholder="Amount" {...field} className="w-full md:w-24"/>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button type="button" variant="ghost" size="icon" onClick={() => removeNewConnection(index)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-2"
                  onClick={() => appendNewConnection({ customerId: '', amount: 0 })}
                >
                  <PlusCircle className="mr-2 h-4 w-4" /> Add New Connection
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Expenses & Cash Return</CardTitle>
              <CardDescription>Enter all expenses and the final cash returned.</CardDescription>
            </CardHeader>
            <CardContent className="grid md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="foodExpense"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Food Expense (₹)</FormLabel>
                      <FormControl>
                        <Input type="number" placeholder="e.g., 150" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="dieselExpense"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Diesel Expense (₹)</FormLabel>
                      <FormControl>
                        <Input type="number" placeholder="e.g., 500" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="commissionPaid"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Commission Paid (₹)</FormLabel>
                      <FormControl>
                        <Input type="number" placeholder="e.g., 300" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="balanceCashReturned"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Balance Cash Returned (₹)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="e.g., 1200"
                          {...field}
                          onChange={(e) => {
                            field.onChange(e.target.value === '' ? '' : parseFloat(e.target.value));
                            setIsBalanceManuallySet(true);
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
            </CardContent>
          </Card>
          
          <Button type="submit" className="w-full md:w-auto" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? "Saving..." : (isEditMode ? "Save Changes" : "Submit Report")}
          </Button>
        </form>
      </Form>
      <Dialog open={isAddCustomerDialogOpen} onOpenChange={setIsAddCustomerDialogOpen}>
          <DialogContent className="sm:max-w-md">
              <DialogHeader>
                  <DialogTitle>Add New Customer</DialogTitle>
                  <DialogDescription>
                      Fill in the details below. Click save when you're done.
                  </DialogDescription>
              </DialogHeader>
              <CustomerForm 
                  onSave={handleSaveNewCustomer}
                  onCancel={() => setIsAddCustomerDialogOpen(false)}
              />
          </DialogContent>
      </Dialog>
    </>
  );
}
