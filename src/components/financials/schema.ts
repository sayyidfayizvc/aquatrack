
import { z } from "zod";

const firestoreDatePreprocessor = (arg: any) => {
    if (arg && typeof arg.toDate === 'function') {
        return arg.toDate();
    }
    if (typeof arg === 'string' || arg instanceof Date) {
        const d = new Date(arg);
        if (!isNaN(d.getTime())) {
            return d;
        }
    }
    // Let zod handle the error/catch for other invalid types
    return arg;
};

export const transactionCategories = [
  'Sales Revenue', 
  'Rent', 
  'New Can Purchase', 
  'New Connection Fee',
  'Refill Cost', 
  'Vehicle Loan Payment', 
  'Vehicle Repair', 
  'Tire Change', 
  'Food Expense', 
  'Diesel Expense', 
  'Commission',
  'Credit Payment',
  'GPay Payment',
  'Manual Credit',
  'Other Loan Payment', 
  'Other'
] as const;

export const transactionCategoryEnum = z.enum(transactionCategories);

export const transactionSchema = z.object({
  id: z.string(),
  date: z.preprocess(firestoreDatePreprocessor, z.date()).catch(new Date()),
  description: z.string().min(1, 'Description is required').catch("Unknown Transaction"),
  type: z.enum(['income', 'expense']).catch('expense'),
  category: transactionCategoryEnum.catch('Other'),
  amount: z.coerce.number().positive("Amount must be positive").catch(0),
  customerId: z.string().optional().nullable(),
  reportId: z.string().optional().nullable(),
});

export type Transaction = z.infer<typeof transactionSchema>;
export type TransactionCategory = z.infer<typeof transactionCategoryEnum>;
