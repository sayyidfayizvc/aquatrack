"use client"

import { useMemo, useState, useEffect } from "react"
import { z } from "zod"
import { Download, CalendarIcon } from "lucide-react"
import { format } from "date-fns"

import { getColumns } from "@/components/reports/columns"
import { DataTable } from "@/components/reports/data-table"
import { reportSchema, type Report } from "@/components/reports/schema"
import { dailyReports } from "@/lib/data"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { cn } from "@/lib/utils"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DailyReportForm } from "@/components/entry/daily-report-form"

function getStoredReports(): Report[] {
    if (typeof window === "undefined") {
        return dailyReports;
    }
    const storedData = localStorage.getItem("dailyReports");
    if (storedData) {
        try {
            // Prepend initial data if it's not already in storage to ensure examples are always there.
            const storedReports = z.array(reportSchema).parse(JSON.parse(storedData));
            const allReportIds = new Set(storedReports.map(r => r.id));
            const reportsToPrepend = dailyReports.filter(r => !allReportIds.has(r.id));
            const allReports = [...reportsToPrepend, ...storedReports];
            return allReports;
        } catch (e) {
            console.error("Error parsing reports from localStorage, seeding with initial data.", e);
            localStorage.setItem("dailyReports", JSON.stringify(dailyReports));
            return dailyReports;
        }
    }
    localStorage.setItem("dailyReports", JSON.stringify(dailyReports));
    return dailyReports;
}


export default function ReportsPage() {
  const [date, setDate] = useState<Date | undefined>(new Date())
  const [allReports, setAllReports] = useState<Report[]>([])
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingReport, setEditingReport] = useState<Report | undefined>();

  const refreshReports = () => {
    setAllReports(getStoredReports());
  }

  useEffect(() => {
    refreshReports();
  }, []);

  const handleEdit = (report: Report) => {
    setEditingReport(report);
    setIsEditDialogOpen(true);
  }

  const columns = useMemo(() => getColumns({ onEdit: handleEdit }), []);

  const filteredReports = useMemo(() => {
    if (!date) {
      return allReports
    }
    return allReports.filter(report => {
        const reportDate = new Date(report.date);
        return reportDate.getUTCMonth() === date.getUTCMonth() && reportDate.getUTCFullYear() === date.getUTCFullYear();
    });
  }, [date, allReports]);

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

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
                <DialogTitle>Edit Report</DialogTitle>
            </DialogHeader>
            {editingReport && (
                 <DailyReportForm
                    initialData={editingReport}
                    onSuccess={() => {
                        setIsEditDialogOpen(false);
                        refreshReports();
                    }}
                />
            )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
