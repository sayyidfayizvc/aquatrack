import { AuditDashboard } from "@/components/audit/audit-dashboard";

export default function AuditPage() {
  return (
    <div className="p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">AI Business Audit</h1>
            <p className="text-muted-foreground">Get AI-powered insights into your business operations.</p>
          </div>
        </div>
        <AuditDashboard />
      </div>
    </div>
  );
}
