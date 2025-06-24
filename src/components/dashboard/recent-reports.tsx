
"use client"

import { useState, useEffect } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Report } from "@/components/reports/schema";
import { Customer } from "@/components/customers/schema";
import { getCustomers, getReports } from "@/lib/storage";

interface RecentReport {
    salesman: string;
    totalRevenue: string;
    netCash: string;
}

export function RecentReports() {
    const [recentReports, setRecentReports] = useState<RecentReport[]>([]);

    useEffect(() => {
        async function fetchData() {
            try {
                const [allReports, customers] = await Promise.all([getReports(), getCustomers()]);
                const customerPriceMap = new Map(customers.map(c => [c.id, c.pricePerCan]));
                
                const processedReports = allReports.map(report => {
                    const creditRevenue = report.creditSales.reduce((acc, sale) => {
                        const price = customerPriceMap.get(sale.customerId) || 0;
                        return acc + (sale.cans * price);
                    }, 0);
                    const gpayRevenue = report.gpaySales.reduce((acc, sale) => {
                        const price = customerPriceMap.get(sale.customerId) || 0;
                        return acc + (sale.cans * price);
                    }, 0);
                    
                    // This is an estimate, as cash sale prices aren't stored per transaction
                    const avgPrice = customers.length > 0 ? customers.reduce((sum, c) => sum + c.pricePerCan, 0) / customers.length : 30;
                    const cashRevenue = report.cashSaleCans * avgPrice;
                    
                    const totalRevenue = creditRevenue + gpayRevenue + cashRevenue;

                    return {
                        date: new Date(report.date),
                        salesman: report.salesmanName,
                        totalRevenue: new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(totalRevenue),
                        netCash: new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(report.balanceCashReturned),
                    };
                });

                const sorted = processedReports.sort((a, b) => b.date.getTime() - a.date.getTime());
                setRecentReports(sorted.slice(0, 5));
            } catch(error) {
                console.error("Failed to fetch data for recent reports", error);
            }
        }
        
        fetchData();

    }, []);

    if (recentReports.length === 0) {
        return <p className="text-sm text-muted-foreground">No recent reports available.</p>
    }

  return (
    <div className="space-y-8">
      {recentReports.map((report, index) => (
        <div key={index} className="flex items-center">
          <Avatar className="h-9 w-9">
            <AvatarImage src={`https://placehold.co/36x36.png`} alt="Avatar" data-ai-hint="person portrait" />
            <AvatarFallback>{report.salesman.substring(0,2).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div className="ml-4 space-y-1">
            <p className="text-sm font-medium leading-none">{report.salesman}</p>
            <p className="text-sm text-muted-foreground">
              {`Net Cash: ${report.netCash}`}
            </p>
          </div>
          <div className="ml-auto font-medium">{report.totalRevenue}</div>
        </div>
      ))}
    </div>
  );
}
