
"use client";

import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader } from "@/components/ui/loader";
import { useToast } from "@/hooks/use-toast";
import { getCustomers, getReports, getTransactions, getInventoryState } from "@/lib/storage";
import { runBusinessAudit, type AuditResponse } from "@/ai/flows/audit-flow";

export function AuditDashboard() {
    const [isLoading, setIsLoading] = useState(false);
    const [auditResult, setAuditResult] = useState<AuditResponse | null>(null);
    const { toast } = useToast();

    const handleRunAudit = async () => {
        setIsLoading(true);
        setAuditResult(null);
        try {
            const [customers, reports, transactions, inventory] = await Promise.all([
                getCustomers(),
                getReports(),
                getTransactions(),
                getInventoryState()
            ]);
            
            const result = await runBusinessAudit({ customers, reports, transactions, inventory });
            setAuditResult(result);
        } catch (error) {
            console.error("Audit Error:", error);
            toast({
                title: "Audit Failed",
                description: "The AI audit could not be completed. Please try again.",
                variant: "destructive"
            });
        } finally {
            setIsLoading(false);
        }
    };
    
    // Helper to render markdown-like text
    const renderFormattedText = (text: string) => {
        return text.split('\n').map((line, index) => {
            if (line.startsWith('### ')) {
                return <h3 key={index} className="text-lg font-semibold mt-4 mb-2">{line.substring(4)}</h3>;
            }
            if (line.startsWith('- ')) {
                return <li key={index} className="ml-5 list-disc">{line.substring(2)}</li>;
            }
            return <p key={index} className="mb-2">{line}</p>;
        });
    };

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>Start New Audit</CardTitle>
                    <CardDescription>
                        Click the button below to have an AI analyze your latest business data. 
                        It will provide a summary of your financial health, check for inconsistencies, and suggest improvements.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Button onClick={handleRunAudit} disabled={isLoading} size="lg">
                        {isLoading ? (
                            <>
                                <Loader className="mr-2 h-4 w-4" />
                                Analyzing Data...
                            </>
                        ) : (
                            <>
                                <ShieldCheck className="mr-2 h-4 w-4" />
                                Run AI Audit
                            </>
                        )}
                    </Button>
                </CardContent>
            </Card>

            {auditResult && (
                <Card>
                    <CardHeader>
                        <CardTitle>Audit Results</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div>
                            <h2 className="text-xl font-bold mb-2">Executive Summary</h2>
                            <p className="text-muted-foreground">{auditResult.executiveSummary}</p>
                        </div>

                        <div className="prose prose-sm max-w-none">
                            {renderFormattedText(auditResult.detailedAnalysis)}
                        </div>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
