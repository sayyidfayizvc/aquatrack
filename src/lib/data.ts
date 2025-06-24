import type { Customer } from "@/components/customers/schema";
import type { Report } from "@/components/reports/schema";
import type { Transaction } from "@/components/financials/schema";

export const financialTransactions: Transaction[] = [];

export const customers: Customer[] = [
  { id: "CUST001", name: "Modern Apartments", area: "Koramangala", pricePerCan: 30, active: true },
  { id: "CUST002", name: "Prestige Heights", area: "Indiranagar", pricePerCan: 35, active: true },
  { id: "CUST003", name: "Sunshine Villas", area: "HSR Layout", pricePerCan: 30, active: false },
  { id: "CUST004", name: "Golden Enclave", area: "Marathahalli", pricePerCan: 28, active: true },
  { id: "CUST005", name: "Greenwood Residency", area: "Whitefield", pricePerCan: 32, active: true },
];

export const dailyReports: Report[] = [
    {
        id: "REP001",
        date: new Date("2024-07-23T00:00:00Z"),
        salesmanName: "Ramesh",
        cashSaleCans: 50,
        loadedCans: 100,
        emptyCansReturned: 95,
        balanceCashReturned: 1200,
        foodExpense: 150,
        dieselExpense: 500,
        commissionPaid: 300,
        creditSales: [{ customerId: "CUST001", cans: 20 }],
        gpaySales: [{ customerId: "CUST002", cans: 25 }],
        creditReturns: [],
    },
    {
        id: "REP002",
        date: new Date("2024-07-23T00:00:00Z"),
        salesmanName: "Suresh",
        cashSaleCans: 40,
        loadedCans: 80,
        emptyCansReturned: 70,
        balanceCashReturned: 800,
        foodExpense: 100,
        dieselExpense: 400,
        commissionPaid: 250,
        creditSales: [{ customerId: "CUST004", cans: 10 }],
        gpaySales: [{ customerId: "CUST005", cans: 20 }],
        creditReturns: [{ customerId: "CUST003", cans: 5 }],
    },
    {
        id: "REP003",
        date: new Date("2024-07-22T00:00:00Z"),
        salesmanName: "Ramesh",
        cashSaleCans: 60,
        loadedCans: 110,
        emptyCansReturned: 100,
        balanceCashReturned: 1500,
        foodExpense: 160,
        dieselExpense: 550,
        commissionPaid: 320,
        creditSales: [{ customerId: "CUST003", cans: 25 }],
        gpaySales: [{ customerId: "CUST001", cans: 15 }],
        creditReturns: [],
    }
];

export const recentReportsData = [
  {
    salesman: "Ramesh Kumar",
    totalRevenue: "₹2,550.00",
    netCash: "₹1,500.00"
  },
  {
    salesman: "Suresh Singh",
    totalRevenue: "₹2,180.00",
    netCash: "₹1,200.00"
  },
  {
    salesman: "Anil Yadav",
    totalRevenue: "₹1,800.00",
    netCash: "₹950.00"
  },
  {
    salesman: "Vikas Sharma",
    totalRevenue: "₹3,200.00",
    netCash: "₹2,100.00"
  },
];
