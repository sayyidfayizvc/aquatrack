"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { Loader } from "@/components/ui/loader";
import { useToast } from "@/hooks/use-toast";
import { getJourneySummaries, getCustomers } from "@/lib/storage";
import { type JourneySummary } from "./schema";
import { type Report, reportSchema } from "@/components/reports/schema";
import { type Customer } from "@/components/customers/schema";
import { DataTable } from "./data-table";
import { getColumns } from "./columns";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { JourneyDetails } from "./journey-details";
import { db } from "@/lib/firebase";
import { doc, getDoc } from "firebase/firestore";

export function JourneySummaryDashboard() {
    const [summaries, setSummaries] = useState<JourneySummary[]>([]);
    const [customers, setCustomers] = useState<Customer[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const { toast } = useToast();

    const [isDetailsOpen, setIsDetailsOpen] = useState(false);
    const [selectedSummary, setSelectedSummary] = useState<JourneySummary | null>(null);
    const [detailedReport, setDetailedReport] = useState<Report | null>(null);
    const [isFetchingDetails, setIsFetchingDetails] = useState(false);

    const refreshData = useCallback(async () => {
        setIsLoading(true);
        try {
            const [summaryData, customerData] = await Promise.all([
                getJourneySummaries(),
                getCustomers()
            ]);
            setSummaries(summaryData);
            setCustomers(customerData);
        } catch (error) {
            toast({
                title: "Error fetching summaries",
                description: "Could not load journey summary data. Please try again.",
                variant: "destructive",
            });
        } finally {
            setIsLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        refreshData();
    }, [refreshData]);

    const handleViewDetails = useCallback(async (summary: JourneySummary) => {
        setSelectedSummary(summary);
        setIsDetailsOpen(true);
        setDetailedReport(null);

        if (summary.reportId) {
            setIsFetchingDetails(true);
            try {
                const reportRef = doc(db, 'reports', summary.reportId);
                const reportDoc = await getDoc(reportRef);

                if (reportDoc.exists()) {
                    const reportParseResult = reportSchema.safeParse({ ...reportDoc.data(), id: reportDoc.id });
                    if (reportParseResult.success) {
                        setDetailedReport(reportParseResult.data);
                    } else {
                        toast({ title: "Error", description: "Could not parse the linked report data.", variant: "destructive" });
                    }
                }
            } catch (error) {
                toast({ title: "Error", description: "Failed to fetch linked report details.", variant: "destructive" });
            } finally {
                setIsFetchingDetails(false);
            }
        }
    }, [toast]);


    const columns = useMemo(() => getColumns({ onViewDetails: handleViewDetails }), [handleViewDetails]);

    if (isLoading) {
        return <Loader />;
    }

    return (
        <>
            <DataTable columns={columns} data={summaries} />
            <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
                <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Journey Details</DialogTitle>
                        <DialogDescription>A detailed breakdown of the selected journey and its linked report.</DialogDescription>
                    </DialogHeader>
                    {isFetchingDetails ? <Loader /> : (<JourneyDetails summary={selectedSummary} report={detailedReport} customers={customers} />)}
                </DialogContent>
            </Dialog>
        </>
    );
}
