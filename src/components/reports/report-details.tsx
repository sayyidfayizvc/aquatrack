
"use client";

import { Report } from "@/components/reports/schema";
import { Customer } from "@/components/customers/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

interface ReportDetailsProps {
    report: Report;
    customers: Customer[];
}

const formatCurrency = (amount: number) => new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
}).format(amount);

export function ReportDetails({ report, customers }: ReportDetailsProps) {
    const getCustomerName = (id: string) => {
        return customers.find(c => c.id === id)?.name || "Unknown Customer";
    }
    const customerPriceMap = new Map(customers.map(c => [c.id, c.pricePerCan]));
    const avgPrice = customers.length > 0 ? customers.reduce((sum, c) => sum + c.pricePerCan, 0) / customers.length : 70;

    const totalCreditCans = report.creditSales.reduce((sum, sale) => sum + sale.cans, 0);
    const totalGpayCans = report.gpaySales.reduce((sum, sale) => sum + sale.cans, 0);
    const totalCansSold = report.cashSaleCans + totalCreditCans + totalGpayCans;

    const totalGpayAmount = report.gpaySales.reduce((acc, sale) => {
        const price = customerPriceMap.get(sale.customerId) || avgPrice;
        return acc + (sale.cans * price);
    }, 0);

    const totalCreditPayments = (report.creditPayments || []).reduce((sum, p) => sum + p.amount, 0);
    const totalNewConnectionFees = (report.newConnections || []).reduce((sum, p) => sum + p.amount, 0);


    return (
        <div className="space-y-4 text-sm">
             <Card>
                <CardHeader>
                    <CardTitle>Summary</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    <div><span className="font-semibold">Date:</span> {new Date(report.date + 'T00:00:00').toLocaleDateString()}</div>
                    <div><span className="font-semibold">Salesman:</span> {report.salesmanName}</div>
                    <div><span className="font-semibold">Submitted By:</span> {report.submittedBy || 'N/A'}</div>
                    <div><span className="font-semibold">Cans Loaded:</span> {report.loadedCans}</div>
                    <div><span className="font-semibold">Empties Returned:</span> {report.emptyCansReturned}</div>
                    <div><span className="font-semibold">Total Cans Sold:</span> {totalCansSold}</div>
                    <div className="md:col-span-3"><span className="font-semibold">Balance Returned:</span> {formatCurrency(report.balanceCashReturned)}</div>
                </CardContent>
            </Card>

            <div className="grid md:grid-cols-2 gap-4">
                <Card>
                    <CardHeader>
                        <CardTitle>Sales Breakdown</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                        <div className="flex justify-between"><span>Cash Sale Cans:</span> <span>{report.cashSaleCans}</span></div>
                        <Separator />
                        <h4 className="font-semibold pt-2">Credit Sales ({totalCreditCans} cans)</h4>
                        {report.creditSales.length > 0 ? (
                            report.creditSales.map((sale, i) => (
                                <div key={i} className="flex justify-between"><span>{getCustomerName(sale.customerId)}:</span> <span>{sale.cans} cans</span></div>
                            ))
                        ) : <p className="text-muted-foreground">No credit sales.</p>}
                        <Separator />
                        <h4 className="font-semibold pt-2">GPay Sales ({totalGpayCans} cans - {formatCurrency(totalGpayAmount)})</h4>
                        {report.gpaySales.length > 0 ? (
                            report.gpaySales.map((sale, i) => (
                                <div key={i} className="flex justify-between">
                                    <span>{getCustomerName(sale.customerId)} ({sale.cans} cans)</span>
                                    <span>{formatCurrency((customerPriceMap.get(sale.customerId) || avgPrice) * sale.cans)}</span>
                                </div>
                            ))
                        ) : <p className="text-muted-foreground">No GPay sales.</p>}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Expenses & Payments</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                        <div className="flex justify-between"><span>Food Expense:</span> <span>{formatCurrency(report.foodExpense)}</span></div>
                         <div className="flex justify-between"><span>Diesel Expense:</span> <span>{formatCurrency(report.dieselExpense)}</span></div>
                        <div className="flex justify-between"><span>Commission Paid:</span> <span>{formatCurrency(report.commissionPaid)}</span></div>
                        <Separator />
                         <h4 className="font-semibold pt-2">Credit Payments Received ({formatCurrency(totalCreditPayments)})</h4>
                        {report.creditPayments && report.creditPayments.length > 0 ? (
                            report.creditPayments.map((p, i) => (
                                <div key={i} className="flex justify-between">
                                    <span>{getCustomerName(p.customerId)}:</span> 
                                    <span>{formatCurrency(p.amount)}</span>
                                </div>
                            ))
                        ) : <p className="text-muted-foreground">No credit payments recorded.</p>}
                        <Separator />
                        <h4 className="font-semibold pt-2">New Connection Fees ({formatCurrency(totalNewConnectionFees)})</h4>
                        {report.newConnections && report.newConnections.length > 0 ? (
                            report.newConnections.map((p, i) => (
                                <div key={i} className="flex justify-between">
                                    <span>{getCustomerName(p.customerId)}:</span> 
                                    <span>{formatCurrency(p.amount)}</span>
                                </div>
                            ))
                        ) : <p className="text-muted-foreground">No new connections recorded.</p>}
                        <Separator />
                        <h4 className="font-semibold pt-2">Disconnections</h4>
                        {report.disconnections && report.disconnections.length > 0 ? (
                            report.disconnections.map((d, i) => (
                                <div key={i} className="flex justify-between">
                                    <span>{getCustomerName(d.customerId)}:</span> 
                                    <span>{d.cansReturned} cans, {formatCurrency(d.depositReturned)} paid</span>
                                </div>
                            ))
                        ) : <p className="text-muted-foreground">No disconnections recorded.</p>}
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
