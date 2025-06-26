"use client";

import { ColumnDef } from "@tanstack/react-table";
import { ArrowUpDown } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { type JourneySummary } from "./schema";

const calculateTotalKm = (row: JourneySummary) => {
    const opening = row.openingKm || 0;
    const closing = row.closingKm || 0;
    return closing > opening ? closing - opening : 0;
};

const calculateDuration = (row: JourneySummary) => {
    try {
        const [startH, startM] = row.startTime.split(':').map(Number);
        const [endH, endM] = row.endTime.split(':').map(Number);

        if (isNaN(startH) || isNaN(startM) || isNaN(endH) || isNaN(endM)) {
            return "Invalid time";
        }
        
        const startDate = new Date(0,0,0, startH, startM);
        let endDate = new Date(0,0,0, endH, endM);

        if (endDate < startDate) {
            endDate.setDate(endDate.getDate() + 1); // Next day
        }

        const diffMs = endDate.getTime() - startDate.getTime();
        const hours = Math.floor(diffMs / (1000 * 60 * 60));
        const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
        
        return `${hours}h ${minutes}m`;
    } catch {
        return "N/A";
    }
};

export const getColumns = (): ColumnDef<JourneySummary>[] => [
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
            );
        },
        cell: ({ row }) => {
            const date = new Date(row.getValue("date") + 'T00:00:00');
            return <div>{format(date, "PPP")}</div>;
        },
    },
    {
        accessorKey: "salesmanName",
        header: "Salesman",
    },
    {
        accessorKey: "vehicleNumber",
        header: "Vehicle No.",
    },
    {
        id: "totalKm",
        header: "Total KM",
        cell: ({ row }) => {
            const totalKm = calculateTotalKm(row.original);
            return <div>{totalKm > 0 ? `${totalKm} km` : "N/A"}</div>;
        },
    },
    {
        id: "duration",
        header: "Duration",
        cell: ({ row }) => {
            return <div>{calculateDuration(row.original)}</div>;
        },
    },
    {
        accessorKey: "openingKm",
        header: "Opening KM",
    },
    {
        accessorKey: "closingKm",
        header: "Closing KM",
    },
];
