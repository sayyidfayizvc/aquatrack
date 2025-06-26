import { JourneySummaryDashboard } from "@/components/journey-summary/journey-summary-dashboard";

export default function JourneySummaryPage() {
  return (
    <div className="p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Journey Summaries</h1>
            <p className="text-muted-foreground">Review details from each sales journey.</p>
          </div>
        </div>
        <JourneySummaryDashboard />
      </div>
    </div>
  );
}
