'use server';

/**
 * @fileOverview This file defines a Genkit flow for suggesting delivery routes to drivers.
 *
 * - suggestRoute - A function that generates route suggestions based on sales data and location data.
 * - SuggestRouteInput - The input type for the suggestRoute function.
 * - SuggestRouteOutput - The return type for the suggestRoute function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestRouteInputSchema = z.object({
  salesData: z.string().describe('Sales data, including customer names and order quantities.'),
  locationData: z.string().describe('Location data, including delivery addresses.'),
  currentConditions: z.string().describe('Current conditions such as weather and traffic.')
});
export type SuggestRouteInput = z.infer<typeof SuggestRouteInputSchema>;

const SuggestRouteOutputSchema = z.object({
  routeSuggestion: z.string().describe('A suggested route for the delivery driver.'),
  reasoning: z.string().describe('Reasoning for why the model suggested the route.')
});
export type SuggestRouteOutput = z.infer<typeof SuggestRouteOutputSchema>;

export async function suggestRoute(input: SuggestRouteInput): Promise<SuggestRouteOutput> {
  return suggestRouteFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestRoutePrompt',
  input: {schema: SuggestRouteInputSchema},
  output: {schema: SuggestRouteOutputSchema},
  prompt: `You are an expert route planner for delivery drivers.

Given the following sales data, location data, and current conditions, suggest an optimized delivery route for the driver.

Sales Data: {{{salesData}}}
Location Data: {{{locationData}}}
Current Conditions: {{{currentConditions}}}

Consider factors such as distance, traffic, and order priority to create the most efficient route.
Explain your reasoning for the route suggestion in the reasoning field.
`,
});

const suggestRouteFlow = ai.defineFlow(
  {
    name: 'suggestRouteFlow',
    inputSchema: SuggestRouteInputSchema,
    outputSchema: SuggestRouteOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
