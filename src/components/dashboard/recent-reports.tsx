
"use client"

import { useState, useEffect } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Report, reportSchema } from "@/components/reports/schema";
import { Customer, customerSchema } from "@/components/customers/schema";
import { customers as staticCustomers, dailyReports as staticReports } from "@/lib/data";
import { z } from "zod";

interface RecentReport {
    salesman: string;
    totalRevenue: string;
    netCash: string;
}

function getStoredReports(): Report[] {
    if (typeof window === "undefined") {
        return staticReports;
    }
    const storedData = localStorage.getItem("dailyReports");
    if (storedData) {
        try {
            const storedReports = z.array(reportSchema).parse(JSON.parse(storedData));
            const allReportIds = new Set(storedReports.map(r => r.id));
            const reportsToPrepend = staticReports.filter(r => !allReportIds.has(r.id));
            const allReports = [...reportsToPrepend, ...storedReports];
            return allReports;
        } catch (e) {
            console.error("Error parsing reports from localStorage, seeding with initial data.", e);
            localStorage.setItem("dailyReports", JSON.stringify(staticReports));
            return staticReports;
        }
    }
    localStorage.setItem("dailyReports", JSON.stringify(staticReports));
    return staticReports;
}


export function RecentReports() {
    const [recentReports, setRecentReports] = useState<RecentReport[]>([]);

    useEffect(() => {
        const allReports = getStoredReports();
        const customers = z.array(customerSchema).parse(staticCustomers);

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
            
            // Note: Total revenue calculation currently excludes cash sales 
            // as there's no per-can price available for them in the data.
            const totalRevenue = creditRevenue + gpayRevenue;

            return {
                date: new Date(report.date),
                salesman: report.salesmanName,
                totalRevenue: new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(totalRevenue),
                netCash: new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(report.balanceCashReturned),
            };
        });

        const sorted = processedReports.sort((a, b) => b.date.getTime() - a.date.getTime());
        setRecentReports(sorted.slice(0, 5));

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
