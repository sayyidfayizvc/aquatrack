
"use client"

import { useMemo, useState, useEffect, useCallback } from "react"
import { Download, CalendarIcon } from "lucide-react"
import { format, startOfMonth, endOfMonth } from "date-fns"
import { jsPDF } from "jspdf"
import html2canvas from "html2canvas"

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
import { ReportInvoice } from "@/components/reports/report-invoice"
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
  
  const [rowSelection, setRowSelection] = useState({});
  const [reportsToPrint, setReportsToPrint] = useState<Report[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);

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

  useEffect(() => {
    if (reportsToPrint.length === 0 || !isGenerating) return;

    const generatePdf = async () => {
        const invoiceContainer = document.getElementById('invoice-container');
        if (!invoiceContainer || invoiceContainer.children.length === 0) {
            toast({ title: "Generation Error", description: "Could not find invoice content to generate PDF.", variant: "destructive" });
            setIsGenerating(false);
            setReportsToPrint([]);
            return;
        };

        const pdf = new jsPDF('p', 'mm', 'a4');
        const canvasElements = Array.from(invoiceContainer.children);
        
        for (let i = 0; i < canvasElements.length; i++) {
            const canvas = await html2canvas(canvasElements[i] as HTMLElement, { scale: 2 });
            const imgData = canvas.toDataURL('image/png');
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = pdf.internal.pageSize.getHeight();
            const imgProps = pdf.getImageProperties(imgData);
            const ratio = Math.min(pdfWidth / imgProps.width, pdfHeight / imgProps.height);
            const imgWidth = imgProps.width * ratio;
            const imgHeight = imgProps.height * ratio;
            const x = (pdfWidth - imgWidth) / 2;
            const y = 0;
            
            if (i > 0) {
                pdf.addPage();
            }
            pdf.addImage(imgData, 'PNG', x, y, imgWidth, imgHeight);
        }
        
        pdf.save(`AquaTrack_Invoices_${format(new Date(), "yyyy-MM-dd")}.pdf`);
        setReportsToPrint([]);
        setIsGenerating(false);
        setRowSelection({});
         toast({ title: "Download Complete", description: "Your PDF invoice has been downloaded." });
    };

    const timer = setTimeout(generatePdf, 500);
    return () => clearTimeout(timer);

  }, [reportsToPrint, isGenerating, toast]);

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
            description: `Report for ${reportToDelete.salesmanName} on ${format(new Date(reportToDelete.date + 'T00:00:00'), "PPP")} has been deleted.`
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
  
  const handleDownloadInvoices = () => {
    const selectedIndices = Object.keys(rowSelection).map(Number);
    if (selectedIndices.length === 0) {
      toast({ title: "No Reports Selected", description: "Please select one or more reports to download as invoices.", variant: "destructive" });
      return;
    }
    const selected = selectedIndices.map(index => monthlyReports[index]).filter(Boolean);
    setReportsToPrint(selected);
    setIsGenerating(true);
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
                <Button onClick={handleDownloadInvoices} disabled={isGenerating} className="w-full sm:w-auto">
                    {isGenerating ? "Generating..." : <><Download className="mr-2 h-4 w-4" /> Download Invoice(s)</>}
                </Button>
            </div>
        </div>
        {isLoading ? <Loader /> : <DataTable columns={columns} data={monthlyReports} rowSelection={rowSelection} onRowSelectionChange={setRowSelection} />}
      </div>
      
       {reportsToPrint.length > 0 && (
        <div id="invoice-container" className="absolute -left-[9999px] top-0 z-0 opacity-0">
          {reportsToPrint.map(report => (
            <ReportInvoice key={report.id} report={report} customers={allCustomers} />
          ))}
        </div>
      )}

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
