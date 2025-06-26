"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { Loader } from "@/components/ui/loader";
import { useToast } from "@/hooks/use-toast";
import { getJourneySummaries } from "@/lib/storage";
import { type JourneySummary } from "./schema";
import { DataTable } from "./data-table";
import { getColumns } from "./columns";

export function JourneySummaryDashboard() {
    const [summaries, setSummaries] = useState<JourneySummary[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const { toast } = useToast();

    const refreshData = useCallback(async () => {
        setIsLoading(true);
        try {
            const data = await getJourneySummaries();
            setSummaries(data);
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

    const columns = useMemo(() => getColumns(), []);

    if (isLoading) {
        return <Loader />;
    }

    return (
        <div>
            <DataTable columns={columns} data={summaries} />
        </div>
    );
}
