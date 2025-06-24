
"use client"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface RecentReport {
    salesmanName: string;
    totalRevenue: string;
    netCash: string;
}

interface RecentReportsProps {
    data: RecentReport[];
}

export function RecentReports({ data }: RecentReportsProps) {
    if (!data || data.length === 0) {
        return <p className="text-sm text-muted-foreground">No recent reports available.</p>
    }

  return (
    <div className="space-y-8">
      {data.map((report, index) => (
        <div key={index} className="flex items-center">
          <Avatar className="h-9 w-9">
            <AvatarImage src={`https://placehold.co/36x36.png`} alt="Avatar" data-ai-hint="person portrait" />
            <AvatarFallback>{report.salesmanName.substring(0,2).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div className="ml-4 space-y-1">
            <p className="text-sm font-medium leading-none">{report.salesmanName}</p>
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
