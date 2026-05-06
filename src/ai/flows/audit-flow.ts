
'use server';

/**
 * @fileOverview An AI flow for auditing business data.
 * - runBusinessAudit: A function that analyzes financial and inventory data.
 * - AuditInput: The input type for the audit flow.
 * - AuditResponse: The return type for the audit flow.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { customerSchema } from '@/components/customers/schema';
import { reportSchema } from '@/components/reports/schema';
import { transactionSchema } from '@/components/financials/schema';
import { inventoryStateSchema } from '@/lib/inventory';


const AuditInputSchema = z.object({
  customers: z.array(customerSchema),
  reports: z.array(reportSchema),
  transactions: z.array(transactionSchema),
  inventory: inventoryStateSchema,
});
export type AuditInput = z.infer<typeof AuditInputSchema>;

const AuditResponseSchema = z.object({
    executiveSummary: z.string().describe("A brief, high-level summary of the business's overall health and key findings."),
    detailedAnalysis: z.string().describe("A detailed, markdown-formatted report covering financial analysis, data consistency checks, customer insights, and actionable recommendations."),
});
export type AuditResponse = z.infer<typeof AuditResponseSchema>;


export async function runBusinessAudit(input: AuditInput): Promise<AuditResponse> {
  return auditFlow(input);
}

const auditPrompt = ai.definePrompt({
  name: 'businessAuditPrompt',
  input: { schema: AuditInputSchema },
  output: { schema: AuditResponseSchema },
  prompt: `You are an expert business analyst auditing a medium-sized water distribution company called "AquaTrack".
Analyze the provided JSON data which includes customers (with balances), daily sales reports, financial transactions, and inventory state.

Your goal is to detect fraud, identify waste, and find opportunities for growth.

**Executive Summary:**
Write a concise, high-level summary (2-3 sentences) of the business's overall health. Focus on the most critical KPI or risk discovered.

**Detailed Analysis:**
Provide a detailed report in markdown format. Structure your analysis with the following sections using '###' for headings:

### Financial Performance & Risk
- Total Revenue vs. Total Expenses.
- Detailed analysis of Net Profit.
- Analyze Customer Credit Risk: Who owes the most? Is the total debt manageable compared to monthly revenue?
- Identify outliers in expenses (e.g., unusually high diesel or food costs in specific reports).

### Data Integrity & Fraud Detection
- Cross-reference reports with transactions.
- Look for discrepancies between "Cans Sold" and "Gross Revenue".
- Identify if there are many "Manual Credit" entries which could signal informal adjustments.
- Check for missing data or unusual patterns in salesman submissions.

### Customer Insights
- Categorize customers by their payment reliability (Credit vs GPay vs Cash).
- Identify the most profitable areas based on customer concentration and pricing.
- Suggest pricing adjustments if inflation is impacting margins.

### Inventory & Asset Health
- Calculate the "Missing Can" metric: (Starting Stock + Purchases) - (Damaged + With Customers + Currently in Warehouse).
- Comment on the rate of damaged cans. Is the replacement cost sustainable?

### Actionable Growth Recommendations
- Provide exactly 3 clear, actionable recommendations.
- Ensure one recommendation is for Debt Collection, one for Expense Reduction, and one for Operational Efficiency.

Here is the raw data:
Customers: {{{json customers}}}
Reports: {{{json reports}}}
Transactions: {{{json transactions}}}
Inventory: {{{json inventory}}}
`,
});

const auditFlow = ai.defineFlow(
  {
    name: 'auditFlow',
    inputSchema: AuditInputSchema,
    outputSchema: AuditResponseSchema,
  },
  async (input) => {
    const { output } = await auditPrompt(input);
    return output!;
  }
);
