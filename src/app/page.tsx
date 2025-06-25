
import Link from "next/link";
import { Activity, Droplets, Users, IndianRupee, CircleDollarSign, CreditCard } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import StatCard from "@/components/dashboard/stat-card";
import { OverviewChart } from "@/components/dashboard/overview-chart";
import { RecentReports } from "@/components/dashboard/recent-reports";
import { getCustomers, getReports, getTransactions } from "@/lib/storage";
import { format, subMonths, getMonth } from "date-fns";

const formatCurrency = (amount: number) => new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
}).format(amount);

export default async function DashboardPage() {
    const [customers, reports, transactions] = await Promise.all([
        getCustomers(),
        getReports(),
        getTransactions()
    ]);

    // --- Stat Card Calculations ---
    const activeCustomers = customers.filter(c => c.active).length;

    const manualIncome = transactions
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0);
    
    const reportIncome = reports.reduce((sum, r) => sum + r.balanceCashReturned, 0);

    const totalRevenue = manualIncome + reportIncome;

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

    // --- Recent Reports & Dues Calculation ---
    const customerPriceMap = new Map(customers.map(c => [c.id, c.pricePerCan]));
    const avgPrice = customers.length > 0 ? customers.reduce((sum, c) => sum + c.pricePerCan, 0) / customers.length : 70;

    let totalCreditDue = 0;
    let totalGpayDue = 0;

    reports.forEach(report => {
        report.creditSales.forEach(sale => {
            const price = customerPriceMap.get(sale.customerId) || avgPrice;
            totalCreditDue += sale.cans * price;
        });
        report.gpaySales.forEach(sale => {
            const price = customerPriceMap.get(sale.customerId) || avgPrice;
            totalGpayDue += sale.cans * price;
        });
    });

    transactions.forEach(t => {
        if (t.type === 'income' && t.customerId) {
            if (t.category === 'Credit Payment') {
                totalCreditDue -= t.amount;
            } else if (t.category === 'GPay Payment') {
                totalGpayDue -= t.amount;
            }
        }
    });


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


  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">Dashboard</h2>
      </div>
      <div className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <StatCard
            title="Total Revenue"
            value={formatCurrency(totalRevenue)}
            description="All-time income"
            icon={IndianRupee}
          />
          <StatCard
            title="Cans Sold"
            value={cansSold.toLocaleString()}
            description="All-time cans sold"
            icon={Droplets}
          />
          <StatCard
            title="Active Customers"
            value={activeCustomers.toString()}
            description="Currently active customers"
            icon={Users}
          />
           <Link href="/credit">
            <StatCard
              title="Total Credit Due"
              value={formatCurrency(totalCreditDue)}
              description="Outstanding customer credit"
              icon={CircleDollarSign}
            />
          </Link>
          <Link href="/gpay">
            <StatCard
              title="Total GPay Due"
              value={formatCurrency(totalGpayDue)}
              description="Outstanding GPay payments"
              icon={CreditCard}
            />
          </Link>
          <StatCard
            title="Total Expenses"
            value={formatCurrency(totalExpenses)}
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
              <OverviewChart data={monthlyCanData} />
            </CardContent>
          </Card>
          <Card className="col-span-4 lg:col-span-3">
            <CardHeader>
              <CardTitle>Recent Reports</CardTitle>
            </CardHeader>
            <CardContent>
              <RecentReports data={recentReports} />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
