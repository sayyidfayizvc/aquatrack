import { NextResponse } from 'next/server';
import { getKeyValuePairs, updateKeyValuePairs } from '@/lib/sheets';
import { inventoryStateSchema } from '@/lib/inventory';

const SHEET_NAME = 'InventoryState';

export async function GET() {
    try {
        const state = await getKeyValuePairs(SHEET_NAME, inventoryStateSchema);
        return NextResponse.json(state);
    } catch (error) {
        console.error("Failed to fetch inventory state:", error);
        const errorMessage = error instanceof Error ? error.message : "Unknown error";
        return NextResponse.json({ message: 'Failed to fetch inventory state', error: errorMessage }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const newState = inventoryStateSchema.parse(body);
        
        const data = Object.entries(newState).map(([key, value]) => ({ key, value }));

        await updateKeyValuePairs(SHEET_NAME, data);
        return NextResponse.json(newState, { status: 200 });
    } catch (error) {
        console.error("Failed to update inventory state:", error);
        return NextResponse.json({ message: 'Failed to update inventory state', error }, { status: 500 });
    }
}