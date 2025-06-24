import { NextResponse } from 'next/server';
import { getRowsAsObjects, appendRow, updateRow, deleteRow } from '@/lib/sheets';
import { customerSchema, type Customer } from '@/components/customers/schema';

const SHEET_NAME = 'Customers';

export async function GET() {
    try {
        const customers = await getRowsAsObjects(SHEET_NAME, customerSchema);
        return NextResponse.json(customers);
    } catch (error) {
        console.error("Failed to fetch customers:", error);
        const errorMessage = error instanceof Error ? error.message : "Unknown error";
        return NextResponse.json({ message: 'Failed to fetch customers', error: errorMessage }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const newCustomerData = customerSchema.parse({
            ...body,
            id: `CUST${Date.now()}` // Generate new ID on the server
        });
        
        const newRow = [
            newCustomerData.id,
            newCustomerData.name,
            newCustomerData.area,
            newCustomerData.phone || '',
            newCustomerData.pricePerCan,
            newCustomerData.active,
        ];
        
        await appendRow(SHEET_NAME, newRow);
        return NextResponse.json(newCustomerData, { status: 201 });
    } catch (error) {
        console.error("Failed to create customer:", error);
        return NextResponse.json({ message: 'Failed to create customer', error }, { status: 500 });
    }
}

export async function PUT(request: Request) {
    try {
        const body = await request.json();
        const customerData = customerSchema.parse(body);

        const updatedRow = [
            customerData.id,
            customerData.name,
            customerData.area,
            customerData.phone || '',
            customerData.pricePerCan,
            customerData.active,
        ];
        
        await updateRow(SHEET_NAME, customerData.id, updatedRow);
        return NextResponse.json(customerData);
    } catch (error) {
        console.error("Failed to update customer:", error);
        return NextResponse.json({ message: 'Failed to update customer', error }, { status: 500 });
    }
}

export async function DELETE(request: Request) {
    try {
        const body = await request.json();
        const { id } = body;
        if (!id) {
            return NextResponse.json({ message: 'Customer ID is required' }, { status: 400 });
        }
        await deleteRow(SHEET_NAME, id);
        return NextResponse.json({ message: 'Customer deleted successfully' });
    } catch (error) {
        console.error("Failed to delete customer:", error);
        return NextResponse.json({ message: 'Failed to delete customer', error }, { status: 500 });
    }
}
