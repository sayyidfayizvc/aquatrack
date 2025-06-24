import { DailyReportForm } from "@/components/entry/daily-report-form";

export default function DailyEntryPage() {
  return (
    <div className="p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold tracking-tight mb-2">Daily Sales Report</h1>
        <p className="text-muted-foreground mb-6">Fill out the form to log daily sales, returns, and expenses.</p>
        <DailyReportForm />
      </div>
    </div>
  );
}
