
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
  prompt: `You are an expert business analyst auditing a small water distribution company.
Analyze the provided JSON data which includes customers, daily sales reports, financial transactions, and inventory state.

Your task is to provide a comprehensive audit.

**Executive Summary:**
Write a concise, high-level summary (2-3 sentences) of the business's overall health, mentioning one key strength and one major area for improvement.

**Detailed Analysis:**
Provide a detailed report in markdown format. Structure your analysis with the following sections using '###' for headings:

### Financial Analysis
- Calculate and comment on total revenue, total expenses, and net profit from the transactions.
- Compare the calculated net profit with the sum of 'balanceCashReturned' from all reports. Are there significant discrepancies?
- Identify the top 3 expense categories.

### Data Consistency Check
- Cross-reference sales reports with transactions. Are all credit payments, new connection fees, and report balances accounted for in the transactions list?
- Check for reports with unusually high expenses or low cash returns compared to cans sold.
- Point out any potential data entry errors, like a negative balance cash returned or missing customer information in sales.

### Customer & Sales Insights
- Identify the top 3 customers by the number of cans purchased on credit or GPay.
- Analyze the ratio of cash/GPay sales vs. credit sales. Is the business heavily reliant on credit?
- Comment on customer churn based on the number of new connections vs. disconnections.

### Inventory Analysis
- Calculate the total number of cans sold from reports and compare it to the change in inventory if possible. Is there a major discrepancy that might suggest lost or unaccounted-for cans?
- Based on the number of damaged cans vs. total stock, comment on the health of the physical inventory.

### Actionable Recommendations
- Provide at least 3 clear, actionable recommendations for the business owner. These should be based directly on your findings above. For example, suggest focusing on collecting outstanding credit, reviewing specific expense categories, or improving inventory tracking.

Here is the data:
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
    // Stringify the arrays to pass them into the prompt
    const { output } = await auditPrompt(input);
    return output!;
  }
);
