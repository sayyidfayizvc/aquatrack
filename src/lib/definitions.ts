export type Customer = {
  id: string;
  name: string;
  phone?: string;
  area: string;
  pricePerCan: number;
  active: boolean;
};

export type CreditSale = {
  customerId: string;
  cans: number;
};

export type GPaySale = {
  customerId: string;
  cans: number;
};

export type DailyReport = {
  id: string;
  date: Date;
  salesmanName: string;
  cashSaleCans: number;
  loadedCans: number;
  emptyCansReturned: number;
  balanceCashReturned: number;
  foodExpense: number;
  dieselExpense: number;
  commissionPaid: number;
  creditSales: CreditSale[];
  gpaySales: GPaySale[];
  creditReturns: CreditSale[];
};
