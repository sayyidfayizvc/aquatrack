import { z } from "zod"
import { Download } from "lucide-react"

import { columns } from "@/components/reports/columns"
import { DataTable } from "@/components/reports/data-table"
import { reportSchema } from "@/components/reports/schema"
import { dailyReports } from "@/lib/data"
import { Button } from "@/components/ui/button"

async function getReports() {
  // In a real app, you'd fetch this from a database
  return z.array(reportSchema).parse(dailyReports)
}

export default async function ReportsPage() {
  const reportData = await getReports()

  return (
    <div className="p-4 md:p-8">
       <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Daily Reports</h1>
                <p className="text-muted-foreground">View, edit, and manage all daily sales reports.</p>
            </div>
            <Button>
                <Download className="mr-2 h-4 w-4" />
                Download Monthly Report
            </Button>
        </div>
        <DataTable columns={columns} data={reportData} />
      </div>
    </div>
  )
}
