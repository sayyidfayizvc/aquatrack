"use client"

import { useMemo, useState } from "react"
import { z } from "zod"
import { Download, CalendarIcon } from "lucide-react"
import { format } from "date-fns"

import { columns } from "@/components/reports/columns"
import { DataTable } from "@/components/reports/data-table"
import { reportSchema } from "@/components/reports/schema"
import { dailyReports } from "@/lib/data"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { cn } from "@/lib/utils"

// Since this is now a client component, we parse data here.
// In a real app, this would be an effect or a query.
const allReports = z.array(reportSchema).parse(dailyReports)

export default function ReportsPage() {
  const [date, setDate] = useState<Date | undefined>(new Date())

  const filteredReports = useMemo(() => {
    if (!date) {
      return allReports
    }
    return allReports.filter(report => {
        const reportDate = report.date;
        return reportDate.getMonth() === date.getMonth() && reportDate.getFullYear() === date.getFullYear();
    });
  }, [date]);

  return (
    <div className="p-4 md:p-8">
       <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Daily Reports</h1>
                <p className="text-muted-foreground">View, edit, and manage all daily sales reports.</p>
            </div>
            <div className="flex items-center gap-2">
                <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant={"outline"}
                        className={cn(
                          "w-[200px] justify-start text-left font-normal",
                          !date && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {date ? format(date, "MMMM yyyy") : <span>Pick a month</span>}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="end">
                      <Calendar
                        mode="single"
                        selected={date}
                        onSelect={setDate}
                        initialFocus
                      />
                    </PopoverContent>
                </Popover>
                <Button>
                    <Download className="mr-2 h-4 w-4" />
                    Download Monthly Report
                </Button>
            </div>
        </div>
        <DataTable columns={columns} data={filteredReports} />
      </div>
    </div>
  )
}
