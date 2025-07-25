
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Activity, Droplets, Users, IndianRupee, CircleDollarSign, CreditCard } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import StatCard from "@/components/dashboard/stat-card";
import { OverviewChart } from "@/components/dashboard/overview-chart";
import { RecentReports } from "@/components/dashboard/recent-reports";
import { getCustomers, getReports, getTransactions } from "@/lib/storage";
import { format, subMonths } from "date-fns";
import { useAuth } from "@/context/auth-context";
import { Loader } from "@/components/ui/loader";
import { type Customer } from "@/components/customers/schema";
import { type Report } from "@/components/reports/schema";
import { type Transaction } from "@/components/financials/schema";

const formatCurrency = (amount: number) => new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
}).format(amount);

interface DashboardData {
    activeCustomers: number;
    totalRevenue: number;
    totalExpenses: number;
    cansSold: number;
    monthlyCanData: { name: string; credit: number; cashAndGpay: number }[];
    totalCreditDue: number;
    totalGpayDue: number;
    recentReports: {
        date: Date;
        salesmanName: string;
        totalRevenue: string;
        netCash: string;
    }[];
}

export default function DashboardPage() {
    const { user } = useAuth();
    const [data, setData] = useState<DashboardData | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (!user) return;

        const fetchData = async () => {
            setIsLoading(true);
            try {
                const [customers, reports, transactions] = await Promise.all([
                    getCustomers(),
                    getReports(),
                    getTransactions(),
                ]);

                // --- Stat Card Calculations ---
                const activeCustomers = customers.filter(c => c.active).length;

                const totalRevenue = transactions
                    .filter(t => t.type === 'income')
                    .reduce((sum, t) => sum + t.amount, 0);

                const totalExpenses = transactions
                    .filter(t => t.type === 'expense')
                    .reduce((sum, t) => sum + t.amount, 0);
                
                const cansSold = reports.reduce((sum, report) => {
                    const creditCans = report.creditSales.reduce((acc, sale) => acc + sale.cans, 0);
                    const gpayCans = report.gpaySales.reduce((acc, sale) => acc + sale.cans, 0);
                    return sum + report.cashSaleCans + creditCans + gpayCans;
                }, 0);
                
                // --- Overview Chart Calculation (Last 12 Months) ---
                const monthlyCanData = Array.from({ length: 12 }, (_, i) => {
                    const d = subMonths(new Date(), i);
                    return { name: format(d, "MMM"), credit: 0, cashAndGpay: 0 };
                }).reverse();

                reports.forEach(report => {
                    const reportDate = new Date(report.date + 'T00:00:00');
                    if (reportDate >= subMonths(new Date(), 12)) {
                        const monthName = format(reportDate, "MMM");
                        const monthData = monthlyCanData.find(m => m.name === monthName);
                        if (monthData) {
                            monthData.credit += report.creditSales.reduce((sum, sale) => sum + sale.cans, 0);
                            const gpayCans = report.gpaySales.reduce((sum, sale) => sum + sale.cans, 0);
                            monthData.cashAndGpay += report.cashSaleCans + gpayCans;
                        }
                    }
                });

                // --- Dues Calculation (now simplified) ---
                const totalCreditDue = customers.reduce((sum, c) => sum + (c.creditBalance || 0), 0);
                const totalGpayDue = customers.reduce((sum, c) => sum + (c.gpayBalance || 0), 0);


                // --- Recent Reports Calculation ---
                const customerPriceMap = new Map(customers.map(c => [c.id, c.pricePerCan]));
                const avgPrice = customers.length > 0 ? customers.reduce((sum, c) => sum + c.pricePerCan, 0) / customers.length : 70;

                const processedReports = reports.map(report => {
                    const creditRevenue = report.creditSales.reduce((acc, sale) => {
                        const price = customerPriceMap.get(sale.customerId) || avgPrice;
                        return acc + (sale.cans * price);
                    }, 0);
                    const gpayRevenue = report.gpaySales.reduce((acc, sale) => {
                        const price = customerPriceMap.get(sale.customerId) || avgPrice;
                        return acc + (sale.cans * price);
                    }, 0);
                    const cashRevenue = report.cashSaleCans * avgPrice;
                    
                    const totalRevenue = creditRevenue + gpayRevenue + cashRevenue;

                    return {
                        date: new Date(report.date + 'T00:00:00'),
                        salesmanName: report.salesmanName,
                        totalRevenue: formatCurrency(totalRevenue),
                        netCash: formatCurrency(report.balanceCashReturned),
                    };
                });
                
                const recentReports = processedReports
                    .sort((a, b) => b.date.getTime() - a.date.getTime())
                    .slice(0, 5);

                setData({
                    activeCustomers,
                    totalRevenue,
                    totalExpenses,
                    cansSold,
                    monthlyCanData,
                    totalCreditDue,
                    totalGpayDue,
                    recentReports,
                });
            } catch (error) {
                console.error("Failed to fetch dashboard data:", error);
            } finally {
                setIsLoading(false);
            }
        };

        fetchData();
    }, [user]);

    if (isLoading || !data) {
        return <Loader />;
    }

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">Dashboard</h2>
      </div>
      <div className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <StatCard
            title="Total Revenue"
            value={formatCurrency(data.totalRevenue)}
            description="All-time income"
            icon={IndianRupee}
          />
          <StatCard
            title="Cans Sold"
            value={data.cansSold.toLocaleString()}
            description="All-time cans sold"
            icon={Droplets}
          />
          <StatCard
            title="Active Customers"
            value={data.activeCustomers.toString()}
            description="Currently active customers"
            icon={Users}
          />
           <Link href="/credit">
            <StatCard
              title="Total Credit Due"
              value={formatCurrency(data.totalCreditDue)}
              description="Outstanding customer credit"
              icon={CircleDollarSign}
            />
          </Link>
          <Link href="/gpay">
            <StatCard
              title="Total GPay Due"
              value={formatCurrency(data.totalGpayDue)}
              description="Outstanding GPay payments"
              icon={CreditCard}
            />
          </Link>
          <StatCard
            title="Total Expenses"
            value={formatCurrency(data.totalExpenses)}
            description="All-time expenses"
            icon={Activity}
          />
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
          <Card className="col-span-4">
            <CardHeader>
              <CardTitle>Monthly Sales (Cans)</CardTitle>
              <CardDescription>
                Cash/GPay vs. Credit sales over the last 12 months.
              </CardDescription>
            </CardHeader>
            <CardContent className="pl-2">
              <OverviewChart data={data.monthlyCanData} />
            </CardContent>
          </Card>
          <Card className="col-span-4 lg:col-span-3">
            <CardHeader>
              <CardTitle>Recent Reports</CardTitle>
            </CardHeader>
            <CardContent>
              <RecentReports data={data.recentReports} />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
