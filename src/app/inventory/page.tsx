import { InventoryDashboard } from "@/components/inventory/inventory-dashboard";

export default function InventoryPage() {
  return (
    <div className="p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Inventory Management</h1>
            <p className="text-muted-foreground">Track your stock of cans, refills, and other items.</p>
          </div>
        </div>
        <InventoryDashboard />
      </div>
    </div>
  );
}
