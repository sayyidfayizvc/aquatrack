
"use client"

import { useMemo, useState, useEffect, useCallback } from "react"
import { z } from "zod"
import { Download, CalendarIcon } from "lucide-react"
import { format } from "date-fns"

import { getColumns } from "@/components/reports/columns"
import { DataTable } from "@/components/reports/data-table"
import { reportSchema, type Report } from "@/components/reports/schema"
import { dailyReports, customers as allCustomers } from "@/lib/data"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { cn } from "@/lib/utils"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DailyReportForm } from "@/components/entry/daily-report-form"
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
import { ReportDetails } from "@/components/reports/report-details"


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

  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [reportToDelete, setReportToDelete] = useState<Report | undefined>();

  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [reportToView, setReportToView] = useState<Report | undefined>();

  const { toast } = useToast();

  const refreshReports = () => {
    setAllReports(getStoredReports());
  }

  useEffect(() => {
    refreshReports();
  }, []);

  const handleEdit = useCallback((report: Report) => {
    setEditingReport(report);
    setIsEditDialogOpen(true);
  }, []);

  const handleViewDetails = useCallback((report: Report) => {
    setReportToView(report);
    setIsViewDialogOpen(true);
  }, []);

  const handleDelete = useCallback((report: Report) => {
    setReportToDelete(report);
    setIsDeleteDialogOpen(true);
  }, []);
  
  const handleConfirmDelete = () => {
    if (!reportToDelete) return;
    
    const storedData = localStorage.getItem("dailyReports");
    if (storedData) {
        let reports = z.array(reportSchema).parse(JSON.parse(storedData));
        reports = reports.filter(r => r.id !== reportToDelete.id);
        localStorage.setItem("dailyReports", JSON.stringify(reports));
        refreshReports();
        toast({
            title: "Report Deleted",
            description: `Report for ${reportToDelete.salesmanName} on ${format(new Date(reportToDelete.date), "PPP")} has been deleted.`
        });
    }
    setIsDeleteDialogOpen(false);
    setReportToDelete(undefined);
  }

  const columns = useMemo(() => getColumns({ 
      onEdit: handleEdit, 
      onViewDetails: handleViewDetails, 
      onDelete: handleDelete 
    }), [handleEdit, handleViewDetails, handleDelete]);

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
      
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
                <DialogTitle>Report Details</DialogTitle>
            </DialogHeader>
            {reportToView && (
                 <ReportDetails report={reportToView} customers={allCustomers} />
            )}
        </DialogContent>
      </Dialog>
      
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                <AlertDialogDescription>
                    This action cannot be undone. This will permanently delete the report.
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
