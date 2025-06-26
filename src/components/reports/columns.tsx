
"use client"

import { ColumnDef } from "@tanstack/react-table"
import { MoreHorizontal, ArrowUpDown } from "lucide-react"
import { format } from "date-fns"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Checkbox } from "@/components/ui/checkbox"

import type { Report } from "@/components/reports/schema"

const getTotalCansSold = (row: Report) => {
    const creditCans = row.creditSales.reduce((acc, sale) => acc + sale.cans, 0)
    const gpayCans = row.gpaySales.reduce((acc, sale) => acc + sale.cans, 0)
    return row.cashSaleCans + creditCans + gpayCans
}

type GetColumnsProps = {
  onEdit: (report: Report) => void;
  onDelete: (report: Report) => void;
  onViewDetails: (report: Report) => void;
}

export const getColumns = ({ onEdit, onDelete, onViewDetails }: GetColumnsProps): ColumnDef<Report>[] => [
  {
    id: "select",
    header: ({ table }) => (
      <Checkbox
        checked={
          table.getIsAllPageRowsSelected() ||
          (table.getIsSomePageRowsSelected() && "indeterminate")
        }
        onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
        aria-label="Select all"
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
        aria-label="Select row"
      />
    ),
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: "date",
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Date
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      )
    },
    cell: ({ row }) => {
        const date = new Date(row.getValue("date") + 'T00:00:00');
        return <div>{format(date, "PPP")}</div>
    }
  },
  {
    accessorKey: "salesmanName",
    header: "Salesman",
  },
  {
    accessorKey: "submittedBy",
    header: "Submitted By",
    cell: ({ row }) => row.getValue("submittedBy") || "N/A",
  },
  {
    id: "cansSold",
    header: "Total Cans Sold",
    cell: ({ row }) => getTotalCansSold(row.original)
  },
  {
    accessorKey: "balanceCashReturned",
    header: "Balance Cash (₹)",
    cell: ({ row }) => {
      const amount = parseFloat(row.getValue("balanceCashReturned"))
      const formatted = new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
      }).format(amount)

      return <div className="font-medium">{formatted}</div>
    },
  },
  {
    id: "actions",
    cell: ({ row }) => {
      const report = row.original
 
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
            <DropdownMenuItem onClick={() => onViewDetails(report)}>View Details</DropdownMenuItem>
            <DropdownMenuItem onClick={() => onEdit(report)}>Edit Report</DropdownMenuItem>
            <DropdownMenuItem className="text-destructive" onClick={() => onDelete(report)}>Delete Report</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )
    },
  },
]
