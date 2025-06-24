import { promises as fs } from "fs"
import path from "path"
import { z } from "zod"

import { columns } from "@/components/customers/columns"
import { DataTable } from "@/components/customers/data-table"
import { customerSchema } from "@/components/customers/schema"
import { customers } from "@/lib/data"

async function getCustomers() {
  // In a real app, you'd fetch this from a database
  return z.array(customerSchema).parse(customers)
}

export default async function CustomersPage() {
  const customerData = await getCustomers()

  return (
    <div className="p-4 md:p-8">
       <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold tracking-tight mb-2">Customers</h1>
        <p className="text-muted-foreground mb-6">Manage your customer list and their pricing.</p>
        <DataTable columns={columns} data={customerData} />
      </div>
    </div>
  )
}
