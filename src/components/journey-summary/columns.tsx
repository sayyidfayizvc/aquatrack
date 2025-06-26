"use client";

import { ColumnDef } from "@tanstack/react-table";
import { ArrowUpDown, MoreHorizontal } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { type JourneySummary } from "./schema";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const formatCurrency = (amount: number) => new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
}).format(amount);

const calculateTotalExpenses = (row: JourneySummary) => {
    const food = row.foodExpense || 0;
    const diesel = row.dieselExpense || 0;
    const commission = row.commissionPaid || 0;
    return food + diesel + commission;
};

type GetColumnsProps = {
  onViewDetails: (summary: JourneySummary) => void;
};

export const getColumns = ({ onViewDetails }: GetColumnsProps): ColumnDef<JourneySummary>[] => [
    {
        accessorKey: "journeyDate",
        header: ({ column }) => {
            return (
                <Button
                    variant="ghost"
                    onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
                >
                    Date
                    <ArrowUpDown className="ml-2 h-4 w-4" />
                </Button>
            );
        },
        cell: ({ row }) => {
            try {
                const date = new Date(row.getValue("journeyDate") + 'T00:00:00');
                return <div>{format(date, "PPP")}</div>;
            } catch (e) {
                return <div>Invalid Date</div>
            }
        },
    },
    {
        accessorKey: "salesmanName",
        header: "Salesman",
    },
    {
        accessorKey: "cansSold",
        header: "Cans Sold",
    },
    {
        accessorKey: "emptyCansCollected",
        header: "Empties Collected",
    },
    {
        id: "totalExpenses",
        header: "Expenses",
        cell: ({ row }) => {
            const totalExpenses = calculateTotalExpenses(row.original);
            return <div>{formatCurrency(totalExpenses)}</div>;
        },
    },
    {
        accessorKey: "totalCollection.Cash",
        header: "Total Collection",
        cell: ({ row }) => {
            const collection = row.original.totalCollection?.Cash || 0;
            return <div>{formatCurrency(collection)}</div>
        }
    },
    {
        accessorKey: "balanceCashReturned",
        header: "Balance Cash",
        cell: ({ row }) => {
            const balance = row.original.balanceCashReturned || 0;
            return <div className="font-medium">{formatCurrency(balance)}</div>
        }
    },
    {
        id: "actions",
        cell: ({ row }) => {
            const summary = row.original;
            return (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                            <span className="sr-only">Open menu</span>
                            <MoreHorizontal className="h-4 w-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                        <DropdownMenuItem onClick={() => onViewDetails(summary)}>
                            View Details
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            );
        },
    },
];
