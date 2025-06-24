import { NextResponse } from 'next/server';
import { getRowsAsObjects, appendRow, updateRow, deleteRow, getSheetId } from '@/lib/sheets';
import { reportSchema, type Report } from '@/components/reports/schema';
import { z } from 'zod';

const SHEET_NAME = 'Reports';
const HEADERS = [
    'id', 'date', 'salesmanName', 'loadedCans', 'emptyCansReturned', 
    'cashSaleCans', 'creditSales', 'gpaySales', 'creditReturns', 
    'foodExpense', 'dieselExpense', 'commissionPaid', 'balanceCashReturned'
];
const ARRAY_FIELDS = ['creditSales', 'gpaySales', 'creditReturns'];

// Schema for data coming from the sheet, where arrays are stringified JSON
const sheetReportSchema = reportSchema.extend({
    creditSales: z.string().transform((str, ctx) => {
        try { return JSON.parse(str); } catch (e) { 
            ctx.addIssue({ code: 'custom', message: 'Invalid JSON'}); return z.NEVER;
        }
    }),
    gpaySales: z.string().transform((str, ctx) => {
        try { return JSON.parse(str); } catch (e) {
            ctx.addIssue({ code: 'custom', message: 'Invalid JSON'}); return z.NEVER;
        }
    }),
    creditReturns: z.string().transform((str, ctx) => {
        try { return JSON.parse(str); } catch (e) {
            ctx.addIssue({ code: 'custom', message: 'Invalid JSON'}); return z.NEVER;
        }
    }),
});

export async function GET() {
    try {
        const reports = await getRowsAsObjects(SHEET_NAME, sheetReportSchema.merge(reportSchema));
        return NextResponse.json(reports);
    } catch (error) {
        console.error(`Failed to fetch ${SHEET_NAME}:`, error);
        const errorMessage = error instanceof Error ? error.message : "Unknown error";
        return NextResponse.json({ message: `Failed to fetch ${SHEET_NAME}`, error: errorMessage }, { status: 500 });
    }
}

function prepareDataForSheet(data: Report): any[] {
    return HEADERS.map(header => {
        const key = header as keyof Report;
        if (ARRAY_FIELDS.includes(header)) {
            return JSON.stringify(data[key]);
        }
        return data[key] ?? '';
    });
}

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const newEntry = reportSchema.parse({ ...body, id: `REP${Date.now()}` });
        const newRow = prepareDataForSheet(newEntry);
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
        const data = reportSchema.parse(body);
        const updatedRow = prepareDataForSheet(data);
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
        if (!id) return NextResponse.json({ message: 'ID is required' }, { status: 400 });
        
        const sheetId = await getSheetId(SHEET_NAME);
        if (sheetId === null) return NextResponse.json({ message: `Sheet "${SHEET_NAME}" not found.`}, { status: 404 });

        await deleteRow(SHEET_NAME, id, sheetId, HEADERS.indexOf('id'));
        return NextResponse.json({ message: 'Entry deleted successfully' });
    } catch (error) {
        console.error(`Failed to delete ${SHEET_NAME}:`, error);
        return NextResponse.json({ message: `Failed to delete ${SHEET_NAME}`, error }, { status: 500 });
    }
}