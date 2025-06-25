
"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useFieldArray, useForm } from "react-hook-form";
import * as z from "zod";
import {
  CalendarIcon,
  PlusCircle,
  Trash2,
  Check,
  ChevronsUpDown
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
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Calendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { type Report } from "@/components/reports/schema";
import { type Customer } from "@/components/customers/schema";
import { getCustomers, saveCustomer, saveReport } from "@/lib/storage";
import { CustomerForm } from "@/components/customers/customer-form";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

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
  disconnections: z.array(z.object({
      customerId: z.string().min(1, "Customer is required"),
      cansReturned: z.coerce.number().min(0, "Cans returned cannot be negative"),
      depositReturned: z.coerce.number().min(0, "Deposit returned cannot be negative"),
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

type ArrayName = 'creditSales' | 'gpaySales' | 'creditPayments' | 'newConnections' | 'disconnections';

const CustomerSelector = ({
  form,
  arrayName,
  index,
  customers,
  onAddNewCustomer,
}: {
  form: any;
  arrayName: ArrayName;
  index: number;
  customers: Customer[];
  onAddNewCustomer: () => void;
}) => {
  const [open, setOpen] = useState(false);

  return (
    <FormField
      control={form.control}
      name={`${arrayName}.${index}.customerId`}
      render={({ field }) => (
        <FormItem className="flex flex-col">
          <FormLabel>Customer</FormLabel>
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
              <FormControl>
                <Button
                  variant="outline"
                  role="combobox"
                  aria-expanded={open}
                  className={cn(
                    "w-full justify-between",
                    !field.value && "text-muted-foreground"
                  )}
                >
                  {field.value
                    ? customers.find((customer) => customer.id === field.value)?.name
                    : "Select customer..."}
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </FormControl>
            </PopoverTrigger>
            <PopoverContent className="w-full p-0">
              <Command
                filter={(value, search) => {
                  const customerName = customers.find((c) => c.id.toLowerCase() === value.toLowerCase())?.name || '';
                  if (customerName.toLowerCase().includes(search.toLowerCase())) return 1;
                  return 0;
                }}
              >
                <CommandInput placeholder="Search customer..." />
                <CommandList>
                  <CommandEmpty>
                    <Button
                      variant="outline"
                      className="w-full"
                      onClick={() => {
                        onAddNewCustomer();
                        setOpen(false);
                      }}
                    >
                      <PlusCircle className="mr-2 h-4 w-4" /> Add New Customer
                    </Button>
                  </CommandEmpty>
                  <CommandGroup>
                    {customers.map((customer) => (
                      <CommandItem
                        value={customer.id}
                        key={customer.id}
                        onSelect={(currentValue) => {
                          form.setValue(`${arrayName}.${index}.customerId`, currentValue === field.value ? "" : currentValue, { shouldValidate: true });
                          setOpen(false);
                        }}
                      >
                        <Check
                          className={cn(
                            "mr-2 h-4 w-4",
                            field.value === customer.id ? "opacity-100" : "opacity-0"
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
          <FormMessage />
        </FormItem>
      )}
    />
  );
};


export function DailyReportForm({ initialData, onSuccess }: DailyReportFormProps) {
  const { toast } = useToast();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const isEditMode = !!initialData;
  const [isBalanceManuallySet, setIsBalanceManuallySet] = useState(isEditMode);
  
  const [isAddCustomerOpen, setIsAddCustomerOpen] = useState(false);
  const [newCustomerArrayTarget, setNewCustomerArrayTarget] = useState<{ arrayName: string; index: number } | null>(null);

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


  const defaultValues = useMemo(() => (isEditMode && initialData ? {
    ...initialData,
    date: new Date(initialData.date + 'T00:00:00'),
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
      disconnections: [],
      foodExpense: 0,
      dieselExpense: 0,
      commissionPaid: 0,
      balanceCashReturned: 0,
  }), [initialData, isEditMode]);

  const form = useForm<ReportFormValues>({
    resolver: zodResolver(reportFormSchema),
    defaultValues,
  });
  
  const cashSaleCans = form.watch("cashSaleCans");
  const gpaySales = form.watch("gpaySales");
  const foodExpense = form.watch("foodExpense");
  const dieselExpense = form.watch("dieselExpense");
  const commissionPaid = form.watch("commissionPaid");
  const creditPayments = form.watch("creditPayments");
  const newConnections = form.watch("newConnections");
  const disconnections = form.watch("disconnections");

  useEffect(() => {
    if (isBalanceManuallySet || form.formState.isSubmitting) return;
    
    const customerPriceMap = new Map(customers.map(c => [c.id, c.pricePerCan]));

    const cashFromSales = (cashSaleCans || 0) * avgPrice;
    
    const gpayRevenue = (gpaySales || []).reduce((sum, sale) => {
        const price = customerPriceMap.get(sale.customerId) || avgPrice;
        return sum + ((sale.cans || 0) * price);
    }, 0);

    const cashFromPaymentsValue = (creditPayments || []).reduce((sum, p) => sum + (p.amount || 0), 0);
    const cashFromNewConnections = (newConnections || []).reduce((sum, p) => sum + (p.amount || 0), 0);
    
    const totalCashIn = cashFromSales + gpayRevenue + cashFromPaymentsValue + cashFromNewConnections;

    const cashForDisconnections = (disconnections || []).reduce((sum, d) => sum + (d.depositReturned || 0), 0);
    const totalExpenses = (foodExpense || 0) + (dieselExpense || 0) + (commissionPaid || 0) + cashForDisconnections;

    const calculatedBalance = totalCashIn - totalExpenses;
    const newBalance = parseFloat(calculatedBalance.toFixed(2));
    
    if (!isNaN(newBalance)) {
        const currentBalance = form.getValues("balanceCashReturned");
        if (newBalance !== currentBalance) {
            form.setValue("balanceCashReturned", newBalance, { shouldValidate: true });
        }
    }
  }, [
      cashSaleCans, gpaySales, foodExpense, dieselExpense, commissionPaid, creditPayments, newConnections, disconnections,
      avgPrice, 
      customers,
      form, 
      isBalanceManuallySet
  ]);


  useEffect(() => {
    if (initialData) {
        form.reset({
            ...initialData,
            date: new Date(initialData.date + 'T00:00:00'),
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

  const { fields: disconnectionFields, append: appendDisconnection, remove: removeDisconnection } = useFieldArray({
    control: form.control,
    name: "disconnections",
  });

  async function onSubmit(data: ReportFormValues) {
    const reportToSave: Report = {
        ...data,
        id: initialData?.id || `REP_NEW_${Date.now()}`,
        date: format(data.date, "yyyy-MM-dd"),
    };

    try {
        await saveReport(reportToSave);
        toast({
          title: isEditMode ? "Report Updated!" : "Report Submitted!",
          description: `Successfully ${isEditMode ? 'updated' : 'submitted'} report for ${data.salesmanName} on ${format(data.date, "PPP")}.`,
        });
        
        if (!isEditMode) {
            form.reset(defaultValues);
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
        
        setCustomers(prev => [...prev, savedCustomer]);

        if (newCustomerArrayTarget) {
            const { arrayName, index } = newCustomerArrayTarget;
            form.setValue(`${arrayName}.${index}.customerId` as any, savedCustomer.id, { shouldValidate: true });
        }

        setIsAddCustomerOpen(false);
        setNewCustomerArrayTarget(null);

    } catch (error) {
        toast({
            title: "Save failed",
            description: "Could not save the new customer.",
            variant: "destructive",
        });
    }
  };

  const handleAddNewCustomer = (arrayName: string, index: number) => {
    setNewCustomerArrayTarget({ arrayName, index });
    setIsAddCustomerOpen(true);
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
              <CardTitle>Sales &amp; Payments</CardTitle>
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
                    <CustomerSelector
                      form={form}
                      arrayName="creditSales"
                      index={index}
                      customers={customers}
                      onAddNewCustomer={() => handleAddNewCustomer("creditSales", index)}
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
                    <CustomerSelector
                      form={form}
                      arrayName="gpaySales"
                      index={index}
                      customers={customers}
                      onAddNewCustomer={() => handleAddNewCustomer("gpaySales", index)}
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
                    <CustomerSelector
                      form={form}
                      arrayName="creditPayments"
                      index={index}
                      customers={customers}
                      onAddNewCustomer={() => handleAddNewCustomer("creditPayments", index)}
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
                    <CustomerSelector
                      form={form}
                      arrayName="newConnections"
                      index={index}
                      customers={customers}
                      onAddNewCustomer={() => handleAddNewCustomer("newConnections", index)}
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
              <Separator />
              <div>
                <h3 className="text-lg font-medium">Disconnections</h3>
                {disconnectionFields.map((field, index) => (
                   <div key={field.id} className="grid grid-cols-1 md:grid-cols-[1fr_auto_auto_auto] gap-x-2 gap-y-4 md:items-end mt-2 p-3 border rounded-md">
                    <CustomerSelector
                      form={form}
                      arrayName="disconnections"
                      index={index}
                      customers={customers}
                      onAddNewCustomer={() => handleAddNewCustomer("disconnections", index)}
                    />
                    <FormField
                      control={form.control}
                      name={`disconnections.${index}.cansReturned`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Cans Returned</FormLabel>
                          <FormControl>
                            <Input type="number" placeholder="Cans" {...field} className="w-full md:w-24"/>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                     <FormField
                      control={form.control}
                      name={`disconnections.${index}.depositReturned`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Deposit Paid (₹)</FormLabel>
                          <FormControl>
                            <Input type="number" placeholder="Amount" {...field} className="w-full md:w-24"/>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button type="button" variant="ghost" size="icon" onClick={() => removeDisconnection(index)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-2"
                  onClick={() => appendDisconnection({ customerId: '', cansReturned: 0, depositReturned: 0 })}
                >
                  <PlusCircle className="mr-2 h-4 w-4" /> Add Disconnection
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Expenses &amp; Cash Return</CardTitle>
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
                            const value = e.target.value;
                            field.onChange(value === '' ? '' : parseFloat(value));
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
