
"use client";

import { Report } from "@/components/reports/schema";
import { Customer } from "@/components/customers/schema";
import { Droplets } from "lucide-react";
import { Separator } from "@/components/ui/separator";

interface ReportInvoiceProps {
    report: Report;
    customers: Customer[];
}

const formatCurrency = (amount: number) => new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
}).format(amount);

export function ReportInvoice({ report, customers }: ReportInvoiceProps) {
    const getCustomerName = (id: string) => {
        return customers.find(c => c.id === id)?.name || "Unknown Customer";
    }
    const customerPriceMap = new Map(customers.map(c => [c.id, c.pricePerCan]));
    const avgPrice = customers.length > 0 ? customers.reduce((sum, c) => sum + c.pricePerCan, 0) / customers.length : 70;

    const totalCreditCans = report.creditSales.reduce((sum, sale) => sum + sale.cans, 0);
    const totalGpayCans = report.gpaySales.reduce((sum, sale) => sum + sale.cans, 0);
    const totalCansSold = report.cashSaleCans + totalCreditCans + totalGpayCans;

    const cashSaleRevenue = report.cashSaleCans * avgPrice;
    const creditSaleRevenue = report.creditSales.reduce((acc, sale) => acc + (sale.cans * (customerPriceMap.get(sale.customerId) || avgPrice)), 0);
    const gpaySaleRevenue = report.gpaySales.reduce((acc, sale) => acc + (sale.cans * (customerPriceMap.get(sale.customerId) || avgPrice)), 0);
    const totalRevenue = cashSaleRevenue + creditSaleRevenue + gpaySaleRevenue;

    const totalCreditPayments = (report.creditPayments || []).reduce((sum, p) => sum + p.amount, 0);
    const totalNewConnectionFees = (report.newConnections || []).reduce((sum, p) => sum + p.amount, 0);
    const totalExpenses = report.foodExpense + report.dieselExpense + report.commissionPaid;
    const totalDepositReturned = (report.disconnections || []).reduce((sum, d) => sum + d.depositReturned, 0);


    return (
        <div className="bg-white text-gray-800 p-10 font-sans" style={{ width: '210mm', minHeight: '297mm', color: '#000' }}>
            <header className="flex justify-between items-center pb-6 border-b-2 border-gray-200">
                <div className="flex items-center gap-3">
                    <Droplets className="h-12 w-12 text-blue-600" />
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900">AquaTrack</h1>
                        <p className="text-sm text-gray-500">VCBC Agua Services</p>
                    </div>
                </div>
                <div className="text-right">
                    <h2 className="text-xl font-semibold">Daily Report</h2>
                    <p className="text-sm">Date: {new Date(report.date + 'T00:00:00').toLocaleDateString('en-GB')}</p>
                </div>
            </header>

            <section className="grid grid-cols-2 gap-8 mt-8">
                <div>
                    <h3 className="text-lg font-semibold border-b pb-2 mb-2">Report Info</h3>
                    <p><strong>Salesman:</strong> {report.salesmanName}</p>
                    {report.submittedBy && <p><strong>Submitted By:</strong> {report.submittedBy}</p>}
                    <p><strong>Report ID:</strong> {report.id}</p>
                </div>
                 <div className="text-right bg-gray-100 p-4 rounded-lg">
                    <p className="text-md text-gray-600">Total Revenue</p>
                    <p className="text-3xl font-bold">{formatCurrency(totalRevenue)}</p>
                </div>
            </section>
            
            <section className="mt-8">
                <h3 className="text-lg font-semibold border-b pb-2 mb-4">Sales Breakdown</h3>
                <table className="w-full text-left">
                    <thead>
                        <tr className="bg-gray-100">
                            <th className="p-2 rounded-l-md">Sale Type</th>
                            <th className="p-2">Details</th>
                            <th className="p-2 text-right rounded-r-md">Amount</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr className="border-b"><td className="p-2">Cash Sales</td><td className="p-2">{report.cashSaleCans} cans</td><td className="p-2 text-right">{formatCurrency(cashSaleRevenue)}</td></tr>
                        <tr className="border-b"><td className="p-2">Credit Sales</td><td className="p-2">{totalCreditCans} cans</td><td className="p-2 text-right">{formatCurrency(creditSaleRevenue)}</td></tr>
                        <tr><td className="p-2">GPay Sales</td><td className="p-2">{totalGpayCans} cans</td><td className="p-2 text-right">{formatCurrency(gpaySaleRevenue)}</td></tr>
                    </tbody>
                </table>
            </section>
            
            <section className="grid grid-cols-2 gap-8 mt-8">
                <div>
                    <h3 className="text-lg font-semibold border-b pb-2 mb-2">Detailed Sales & Returns</h3>
                     {report.creditSales.length > 0 && <h4 className="font-semibold mt-2">Credit Sales:</h4>}
                     {report.creditSales.map((s,i) => <p key={i} className="text-xs pl-2">{getCustomerName(s.customerId)}: {s.cans} cans</p>)}
                     {report.gpaySales.length > 0 && <h4 className="font-semibold mt-2">GPay Sales:</h4>}
                     {report.gpaySales.map((s,i) => <p key={i} className="text-xs pl-2">{getCustomerName(s.customerId)}: {s.cans} cans</p>)}
                     {report.disconnections && report.disconnections.length > 0 && <h4 className="font-semibold mt-2">Disconnections:</h4>}
                     {report.disconnections?.map((d,i) => <p key={i} className="text-xs pl-2">{getCustomerName(d.customerId)}: {d.cansReturned} cans returned</p>)}
                </div>
                <div>
                     <h3 className="text-lg font-semibold border-b pb-2 mb-2">Payments & Expenses</h3>
                     <div className="space-y-1">
                        <div className="flex justify-between"><span>Credit Payments Rcvd:</span><span>{formatCurrency(totalCreditPayments)}</span></div>
                        <div className="flex justify-between"><span>New Connection Fees:</span><span>{formatCurrency(totalNewConnectionFees)}</span></div>
                        <div className="flex justify-between text-red-600"><span>Food Expense:</span><span>-{formatCurrency(report.foodExpense)}</span></div>
                        <div className="flex justify-between text-red-600"><span>Diesel Expense:</span><span>-{formatCurrency(report.dieselExpense)}</span></div>
                        <div className="flex justify-between text-red-600"><span>Commission:</span><span>-{formatCurrency(report.commissionPaid)}</span></div>
                        <div className="flex justify-between text-red-600"><span>Deposits Returned:</span><span>-{formatCurrency(totalDepositReturned)}</span></div>
                     </div>
                </div>
            </section>


            <section className="mt-10 pt-4 border-t-2">
                 <div className="grid grid-cols-2 gap-8">
                     <div>
                        <h3 className="text-lg font-semibold border-b pb-2 mb-2">Can Reconciliation</h3>
                        <div className="flex justify-between"><span>Cans Loaded:</span><span>{report.loadedCans}</span></div>
                        <div className="flex justify-between"><span>Empties Returned:</span><span>{report.emptyCansReturned}</span></div>
                        <div className="flex justify-between"><span>Total Cans Sold:</span><span>{totalCansSold}</span></div>
                        <div className="flex justify-between font-bold pt-1 border-t mt-1"><span>Expected Empties:</span><span>{report.loadedCans - totalCansSold}</span></div>
                    </div>
                    <div className="bg-gray-100 p-4 rounded-lg self-start">
                        <div className="flex justify-between">
                            <span className="font-semibold">Net Cash Returned:</span>
                            <span className="font-bold">{formatCurrency(report.balanceCashReturned)}</span>
                        </div>
                    </div>
                </div>
            </section>
            

            <footer className="absolute bottom-10 left-10 right-10 mt-16 pt-4 border-t-2 text-center text-xs text-gray-500">
                <p>This is a system-generated daily sales report.</p>
                <p>AquaTrack - Simplifying Water Distribution Management</p>
            </footer>
        </div>
    );
}
