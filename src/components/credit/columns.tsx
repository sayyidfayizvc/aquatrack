"use client";

import { ColumnDef } from "@tanstack/react-table";
import { type Customer } from "@/components/customers/schema";
import { Button } from "@/components/ui/button";
import { CircleDollarSign } from "lucide-react";

export interface CreditData {
    customer: Customer;
    balance: number;
}

type GetColumnsProps = {
  onAddPayment: (customer: Customer) => void;
};

const formatCurrency = (amount: number) => new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
}).format(amount);


export const getColumns = ({ onAddPayment }: GetColumnsProps): ColumnDef<CreditData>[] => [
  {
    id: "customerName",
    accessorKey: "customer.name",
    header: "Customer Name",
  },
  {
    id: "customerArea",
    accessorKey: "customer.area",
    header: "Area",
  },
  {
    accessorKey: "balance",
    header: "Outstanding Balance",
    cell: ({ row }) => {
      const balance = parseFloat(row.getValue("balance"));
      return <div className="font-medium text-destructive">{formatCurrency(balance)}</div>
    },
  },
  {
    id: "actions",
    cell: ({ row }) => {
      const { customer } = row.original;
      return (
        <Button variant="outline" size="sm" onClick={() => onAddPayment(customer)}>
            <CircleDollarSign className="mr-2 h-4 w-4" />
            Record Payment
        </Button>
      )
    },
  },
];
