import { NextResponse } from 'next/server';
import { getRowsAsObjects, appendRow } from '@/lib/sheets';
import { z } from 'zod';

const SHEET_NAME = 'Areas';

const areaSchema = z.object({
    name: z.string().min(1, 'Area name is required'),
});

export async function GET() {
    try {
        const areas = await getRowsAsObjects(SHEET_NAME, areaSchema);
        return NextResponse.json(areas);
    } catch (error) {
        console.error("Failed to fetch areas:", error);
        const errorMessage = error instanceof Error ? error.message : "Unknown error";
        return NextResponse.json({ message: 'Failed to fetch areas', error: errorMessage }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const newAreaData = areaSchema.parse(body);
        
        await appendRow(SHEET_NAME, [newAreaData.name]);
        return NextResponse.json(newAreaData, { status: 201 });
    } catch (error) {
        console.error("Failed to create area:", error);
        return NextResponse.json({ message: 'Failed to create area', error }, { status: 500 });
    }
}
