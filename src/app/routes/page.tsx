import { RouteSuggestionForm } from "@/components/routes/route-suggestion-form";

export default function RouteSuggestionPage() {
  return (
    <div className="p-4 md:p-8">
       <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold tracking-tight mb-2">Smart Route Suggestion</h1>
        <p className="text-muted-foreground mb-6">Use AI to generate an optimized delivery route based on sales and location data.</p>
        <RouteSuggestionForm />
      </div>
    </div>
  );
}
