import { NextResponse } from 'next/server';
import { getRowsAsObjects, appendRow, updateRow, deleteRow, getSheetId } from '@/lib/sheets';
import { transactionSchema, type Transaction } from '@/components/financials/schema';

const SHEET_NAME = 'Transactions';
const HEADERS = ['id', 'date', 'description', 'type', 'category', 'amount', 'customerId'];

export async function GET() {
    try {
        const data = await getRowsAsObjects(SHEET_NAME, transactionSchema);
        return NextResponse.json(data);
    } catch (error) {
        console.error(`Failed to fetch ${SHEET_NAME}:`, error);
        const errorMessage = error instanceof Error ? error.message : "Unknown error";
        return NextResponse.json({ message: `Failed to fetch ${SHEET_NAME}`, error: errorMessage }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const newEntry = transactionSchema.parse({
            ...body,
            id: `TXN${Date.now()}`
        });
        
        const newRow = HEADERS.map(header => newEntry[header as keyof Transaction] ?? '');
        
        await appendRow(SHEET_NAME, newRow);
        return NextResponse.json(newEntry, { status: 201 });
    } catch (error) {
        console.error(`Failed to create ${SHEET_NAME}:`, error);
        return NextResponse.json({ message: `Failed to create ${SHEET_NAME}`, error }, { status: 500 });
    }
}

export async function PUT(request: Request) {
    try {
        const body = await request.json();
        const data = transactionSchema.parse(body);
        
        const updatedRow = HEADERS.map(header => data[header as keyof Transaction] ?? '');
        
        await updateRow(SHEET_NAME, data.id, updatedRow, HEADERS.indexOf('id'));
        return NextResponse.json(data);
    } catch (error) {
        console.error(`Failed to update ${SHEET_NAME}:`, error);
        return NextResponse.json({ message: `Failed to update ${SHEET_NAME}`, error }, { status: 500 });
    }
}

export async function DELETE(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const id = searchParams.get('id');
        if (!id) {
            return NextResponse.json({ message: 'ID is required' }, { status: 400 });
        }
        
        const sheetId = await getSheetId(SHEET_NAME);
        if (sheetId === null) {
            return NextResponse.json({ message: `Sheet "${SHEET_NAME}" not found.`}, { status: 404 });
        }

        await deleteRow(SHEET_NAME, id, sheetId, HEADERS.indexOf('id'));
        return NextResponse.json({ message: 'Entry deleted successfully' });
    } catch (error) {
        console.error(`Failed to delete ${SHEET_NAME}:`, error);
        return NextResponse.json({ message: `Failed to delete ${SHEET_NAME}`, error }, { status: 500 });
    }
}
