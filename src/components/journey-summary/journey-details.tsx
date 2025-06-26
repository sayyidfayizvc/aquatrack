"use client";

import { type JourneySummary } from "./schema";
import { type Report } from "@/components/reports/schema";
import { type Customer } from "@/components/customers/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { format } from "date-fns";

interface JourneyDetailsProps {
    summary: JourneySummary | null;
    report: Report | null;
    customers: Customer[];
}

const formatCurrency = (amount: number) => new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
}).format(amount);

const getCustomerName = (id: string, customers: Customer[]) => {
    return customers.find(c => c.id === id)?.name || "Unknown Customer";
}

export function JourneyDetails({ summary, report, customers }: JourneyDetailsProps) {
    if (!summary) {
        return <p className="text-muted-foreground p-4">No summary data available.</p>;
    }
    
    const customerPriceMap = new Map(customers.map(c => [c.id, c.pricePerCan]));
    const avgPrice = customers.length > 0 ? customers.reduce((sum, c) => sum + c.pricePerCan, 0) / customers.length : 70;

    const renderReportDetails = () => {
        if (!report) {
            return (
                <Card>
                    <CardHeader><CardTitle>Order Details</CardTitle></CardHeader>
                    <CardContent><p className="text-muted-foreground">No linked report found for this journey.</p></CardContent>
                </Card>
            );
        }

        const totalCreditCans = report.creditSales.reduce((sum, sale) => sum + sale.cans, 0);
        const totalGpayCans = report.gpaySales.reduce((sum, sale) => sum + sale.cans, 0);
        const totalGpayAmount = report.gpaySales.reduce((acc, sale) => {
            const price = customerPriceMap.get(sale.customerId) || avgPrice;
            return acc + (sale.cans * price);
        }, 0);
        const totalCreditPayments = (report.creditPayments || []).reduce((sum, p) => sum + p.amount, 0);

        return (
            <Card>
                <CardHeader><CardTitle>Order & Payment Details</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                    <div>
                        <h4 className="font-semibold pt-2">Credit Sales ({totalCreditCans} cans)</h4>
                        {report.creditSales.length > 0 ? (
                            report.creditSales.map((sale, i) => (
                                <div key={i} className="flex justify-between"><span>{getCustomerName(sale.customerId, customers)}:</span> <span>{sale.cans} cans</span></div>
                            ))
                        ) : <p className="text-muted-foreground text-sm">No credit sales.</p>}
                    </div>
                    <Separator />
                    <div>
                        <h4 className="font-semibold pt-2">GPay Sales ({totalGpayCans} cans - {formatCurrency(totalGpayAmount)})</h4>
                        {report.gpaySales.length > 0 ? (
                            report.gpaySales.map((sale, i) => (
                                <div key={i} className="flex justify-between">
                                    <span>{getCustomerName(sale.customerId, customers)} ({sale.cans} cans)</span>
                                    <span>{formatCurrency((customerPriceMap.get(sale.customerId) || avgPrice) * sale.cans)}</span>
                                </div>
                            ))
                        ) : <p className="text-muted-foreground text-sm">No GPay sales.</p>}
                    </div>
                    <Separator />
                    <div>
                         <h4 className="font-semibold pt-2">Credit Payments Received ({formatCurrency(totalCreditPayments)})</h4>
                        {report.creditPayments && report.creditPayments.length > 0 ? (
                            report.creditPayments.map((p, i) => (
                                <div key={i} className="flex justify-between">
                                    <span>{getCustomerName(p.customerId, customers)}:</span> 
                                    <span>{formatCurrency(p.amount)}</span>
                                </div>
                            ))
                        ) : <p className="text-muted-foreground text-sm">No credit payments recorded.</p>}
                    </div>
                </CardContent>
            </Card>
        );
    }
    
    return (
        <div className="space-y-4 text-sm">
             <Card>
                <CardHeader><CardTitle>Journey Overview</CardTitle></CardHeader>
                <CardContent className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    <div><span className="font-semibold">Date:</span> {format(new Date(summary.journeyDate + 'T00:00:00'), "PPP")}</div>
                    <div><span className="font-semibold">Salesman:</span> {summary.salesmanName}</div>
                    <div><span className="font-semibold">Journey End:</span> {summary.endedAt ? format(new Date(summary.endedAt), "p") : 'N/A'}</div>
                    <div className="md:col-span-3"><Separator/></div>
                    <div><span className="font-semibold">Cans Loaded:</span> {summary.loadedCans}</div>
                    <div><span className="font-semibold">Empties Collected:</span> {summary.emptyCansCollected}</div>
                    <div><span className="font-semibold">Total Cans Sold:</span> {summary.cansSold}</div>
                    <div className="md:col-span-3"><Separator/></div>
                    <div><span className="font-semibold">Food Expense:</span> {formatCurrency(summary.foodExpense)}</div>
                    <div><span className="font-semibold">Diesel Expense:</span> {formatCurrency(summary.dieselExpense)}</div>
                    <div><span className="font-semibold">Commission:</span> {formatCurrency(summary.commissionPaid)}</div>
                    <div className="md:col-span-3"><Separator/></div>
                    <div className="font-bold"><span className="font-semibold">Cash Collection:</span> {formatCurrency(summary.totalCollection.Cash)}</div>
                    <div className="font-bold"><span className="font-semibold">Balance Returned:</span> {formatCurrency(summary.balanceCashReturned)}</div>
                </CardContent>
            </Card>

            {renderReportDetails()}
        </div>
    );
}
