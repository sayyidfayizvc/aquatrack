"use client";

import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip, Legend } from "recharts";

type OverviewChartProps = {
    data: { name: string; credit: number; cashAndGpay: number }[];
}

export function OverviewChart({ data }: OverviewChartProps) {
  if (!data || data.length === 0 || data.every(d => d.credit === 0 && d.cashAndGpay === 0)) {
    return (
        <div className="flex h-[350px] w-full items-center justify-center">
            <p className="text-muted-foreground">No sales data for this period.</p>
        </div>
    );
  }

  const chartData = data.map(item => ({
      name: item.name,
      'Cash & GPay': item.cashAndGpay,
      'Credit': item.credit
  }));

  return (
    <ResponsiveContainer width="100%" height={350}>
      <BarChart data={chartData}>
        <XAxis
          dataKey="name"
          stroke="hsl(var(--muted-foreground))"
          fontSize={12}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          stroke="hsl(var(--muted-foreground))"
          fontSize={12}
          tickLine={false}
          axisLine={false}
          tickFormatter={(value) => `${value}`}
        />
        <Tooltip
            cursor={{fill: 'hsl(var(--muted))'}}
            contentStyle={{
                backgroundColor: 'hsl(var(--background))',
                borderColor: 'hsl(var(--border))',
                borderRadius: 'var(--radius)',
            }}
        />
        <Legend
            iconType="circle"
            wrapperStyle={{
                paddingTop: '20px',
                fontSize: '12px'
            }}
        />
        <Bar dataKey="Cash & GPay" stackId="a" fill="hsl(var(--primary))" />
        <Bar dataKey="Credit" stackId="a" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
