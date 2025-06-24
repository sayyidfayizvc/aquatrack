
"use client"

import { useMemo, useState, useEffect, useCallback } from "react"
import { Download, CalendarIcon } from "lucide-react"
import { format, startOfMonth, endOfMonth } from "date-fns"

import { getColumns } from "@/components/reports/columns"
import { DataTable } from "@/components/reports/data-table"
import { type Report } from "@/components/reports/schema"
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
import { getReports, deleteReport, getCustomers } from "@/lib/storage"
import { type Customer } from "@/components/customers/schema"
import { Loader } from "@/components/ui/loader"


export default function ReportsPage() {
  const [date, setDate] = useState<Date | undefined>(new Date())
  const [monthlyReports, setMonthlyReports] = useState<Report[]>([])
  const [allCustomers, setAllCustomers] = useState<Customer[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingReport, setEditingReport] = useState<Report | undefined>();

  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [reportToDelete, setReportToDelete] = useState<Report | undefined>();

  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [reportToView, setReportToView] = useState<Report | undefined>();

  const { toast } = useToast();

  const refreshData = useCallback(async () => {
    if (!date) return;
    setIsLoading(true);
    try {
        const startDate = startOfMonth(date);
        const endDate = endOfMonth(date);
        
        const [reports, customers] = await Promise.all([
            getReports({ startDate, endDate }), 
            getCustomers()
        ]);
        
        setMonthlyReports(reports);
        setAllCustomers(customers);
    } catch (error) {
        toast({
            title: "Error fetching data",
            description: "Could not load reports or customers. Please try again.",
            variant: "destructive",
        });
    } finally {
        setIsLoading(false);
    }
  }, [toast, date]);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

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
  
  const handleConfirmDelete = async () => {
    if (!reportToDelete) return;
    
    setIsDeleteDialogOpen(false);

    try {
        await deleteReport(reportToDelete.id);
        await refreshData();
        toast({
            title: "Report Deleted",
            description: `Report for ${reportToDelete.salesmanName} on ${format(new Date(reportToDelete.date), "PPP")} has been deleted.`
        });
    } catch (error) {
         toast({
            title: "Delete failed",
            description: "Could not delete the report. Please try again.",
            variant: "destructive"
        });
    } finally {
        setReportToDelete(undefined);
    }
  }
  
  const handleExport = () => {
        if (monthlyReports.length === 0) {
            toast({
                title: "No Data to Export",
                description: "There are no reports for the selected month to export.",
                variant: "destructive"
            });
            return;
        }

        const headers = [
            "ID", "Date", "Salesman", "Cans Loaded", "Empties Returned", "Balance Cash",
            "Food Expense", "Diesel Expense", "Commission", "Cash Sale Cans", 
            "Credit Sales (Customer;Cans)", "GPay Sales (Customer;Cans;Amount)", "Credit Returns (Customer;Cans)"
        ];
        
        const customerMap = new Map(allCustomers.map(c => [c.id, c.name]));
        
        const toCsvRow = (report: Report) => [
            report.id,
            format(new Date(report.date), "yyyy-MM-dd"),
            report.salesmanName,
            report.loadedCans,
            report.emptyCansReturned,
            report.balanceCashReturned,
            report.foodExpense,
            report.dieselExpense,
            report.commissionPaid,
            report.cashSaleCans,
            `"${report.creditSales.map(s => `${customerMap.get(s.customerId) || s.customerId};${s.cans}`).join('|')}"`,
            `"${report.gpaySales.map(s => `${customerMap.get(s.customerId) || s.customerId};${s.cans};${s.amount}`).join('|')}"`,
            `"${report.creditReturns.map(r => `${customerMap.get(r.customerId) || r.customerId};${r.cans}`).join('|')}"`,
        ].join(',');

        const csvContent = [
            headers.join(','),
            ...monthlyReports.map(toCsvRow)
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        const monthName = date ? format(date, "MMMM-yyyy") : "reports";
        link.href = url;
        link.setAttribute('download', `AquaTrack_Reports_${monthName}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        
        toast({
            title: "Export Successful",
            description: "Your monthly report has been downloaded.",
        });
    };

  const columns = useMemo(() => getColumns({ 
      onEdit: handleEdit, 
      onViewDetails: handleViewDetails, 
      onDelete: handleDelete 
    }), [handleEdit, handleViewDetails, handleDelete]);

  return (
    <div className="p-4 md:p-8">
       <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Daily Reports</h1>
                <p className="text-muted-foreground">View, edit, and manage all daily sales reports.</p>
            </div>
            <div className="flex flex-col sm:flex-row items-center gap-2 w-full md:w-auto">
                <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant={"outline"}
                        className={cn(
                          "w-full sm:w-[200px] justify-start text-left font-normal",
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
                <Button onClick={handleExport} className="w-full sm:w-auto">
                    <Download className="mr-2 h-4 w-4" />
                    Download Report
                </Button>
            </div>
        </div>
        {isLoading ? <Loader /> : <DataTable columns={columns} data={monthlyReports} />}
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
                        refreshData();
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
