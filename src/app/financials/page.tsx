import { FinancialsDashboard } from "@/components/financials/financials-dashboard";

export default function FinancialsPage() {
  return (
    <div className="p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Financials</h1>
            <p className="text-muted-foreground">Track your income, expenses, assets, and liabilities.</p>
          </div>
        </div>
        <FinancialsDashboard />
      </div>
    </div>
  );
}
