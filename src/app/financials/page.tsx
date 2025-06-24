import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Landmark } from "lucide-react";

export default function FinancialsPage() {
  return (
    <div className="p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Financials</h1>
            <p className="text-muted-foreground">Track your income, expenses, assets, and liabilities.</p>
          </div>
        </div>
        <Card>
            <CardHeader>
                <CardTitle>Coming Soon!</CardTitle>
                <CardDescription>This section is under construction.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="flex flex-col items-center justify-center text-center p-8 border-2 border-dashed rounded-lg">
                    <Landmark className="w-16 h-16 text-muted-foreground mb-4" />
                    <p className="text-lg font-semibold">Full financial tracking is on its way.</p>
                    <p className="text-muted-foreground mt-2">
                        You'll soon be able to manage rents, vehicle loans, repairs, and get a complete overview of your business's financial health right here.
                    </p>
                </div>
            </CardContent>
        </Card>
      </div>
    </div>
  );
}
