import { CreditDashboard } from "@/components/credit/credit-dashboard";

export default function CreditPage() {
  return (
    <div className="p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Credit Management</h1>
            <p className="text-muted-foreground">View customer balances and record payments.</p>
          </div>
        </div>
        <CreditDashboard />
      </div>
    </div>
  );
}
