import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Ban } from "lucide-react";

export default function RouteSuggestionPage() {
  return (
    <div className="p-4 md:p-8">
       <div className="max-w-4xl mx-auto">
        <Card>
            <CardHeader>
                <CardTitle>Feature Removed</CardTitle>
            </CardHeader>
            <CardContent>
                <div className="flex flex-col items-center justify-center text-center p-8 border-2 border-dashed rounded-lg">
                    <Ban className="w-16 h-16 text-muted-foreground mb-4" />
                    <p className="text-lg font-semibold">The Route AI feature has been removed.</p>
                </div>
            </CardContent>
        </Card>
      </div>
    </div>
  );
}
