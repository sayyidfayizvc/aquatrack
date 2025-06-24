"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { suggestRoute, type SuggestRouteOutput } from "@/ai/flows/suggest-route";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Bot, Loader2, Route } from "lucide-react";

const routeSuggestionFormSchema = z.object({
  salesData: z.string().min(10, {
    message: "Sales data must be at least 10 characters.",
  }),
  locationData: z.string().min(10, {
    message: "Location data must be at least 10 characters.",
  }),
  currentConditions: z.string().min(10, {
    message: "Current conditions must be at least 10 characters.",
  }),
});

type RouteSuggestionFormValues = z.infer<typeof routeSuggestionFormSchema>;

export function RouteSuggestionForm() {
  const { toast } = useToast();
  const [suggestion, setSuggestion] = useState<SuggestRouteOutput | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<RouteSuggestionFormValues>({
    resolver: zodResolver(routeSuggestionFormSchema),
    defaultValues: {
      salesData: "Customer A: 10 cans, Customer B: 5 cans, Customer C: 15 cans",
      locationData: "Customer A: 123 Main St, Customer B: 456 Oak Ave, Customer C: 789 Pine Ln",
      currentConditions: "Light traffic, clear weather",
    },
  });

  async function onSubmit(data: RouteSuggestionFormValues) {
    setIsLoading(true);
    setSuggestion(null);
    try {
      const result = await suggestRoute(data);
      setSuggestion(result);
    } catch (error) {
      console.error(error);
      toast({
        variant: "destructive",
        title: "An error occurred",
        description: "Failed to get route suggestion. Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="space-y-8">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Bot className="w-6 h-6" /> Route Planner Input</CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              <FormField
                control={form.control}
                name="salesData"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Sales Data</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Enter sales data, including customer names and order quantities."
                        className="resize-none"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      List of customers and the number of cans they ordered.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="locationData"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Location Data</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Enter location data, including delivery addresses."
                        className="resize-none"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      The delivery addresses for the customers listed above.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="currentConditions"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Current Conditions</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Describe current conditions like weather and traffic."
                        className="resize-none"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Any relevant real-time information.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Generating...
                  </>
                ) : (
                  "Suggest Route"
                )}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
      
      {isLoading && (
        <div className="flex items-center justify-center rounded-lg border p-8">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      )}

      {suggestion && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Route className="w-6 h-6 text-primary" /> AI Generated Route</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <h3 className="font-semibold text-lg mb-2">Suggested Route</h3>
              <p className="prose prose-sm dark:prose-invert bg-secondary/50 p-4 rounded-md">{suggestion.routeSuggestion}</p>
            </div>
            <div>
              <h3 className="font-semibold text-lg mb-2">Reasoning</h3>
              <p className="prose prose-sm dark:prose-invert bg-secondary/50 p-4 rounded-md">{suggestion.reasoning}</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
