import { google } from 'googleapis';
import { z } from 'zod';

const sheets = google.sheets('v4');

const getAuth = () => {
    const privateKey = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n');
    if (!privateKey) throw new Error("GOOGLE_PRIVATE_KEY is not set.");
    if (!process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL) throw new Error("GOOGLE_SERVICE_ACCOUNT_EMAIL is not set.");

    return new google.auth.GoogleAuth({
        credentials: {
            client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
            private_key: privateKey,
        },
        scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    });
};

const getSheetData = async (sheetName: string) => {
    const auth = getAuth();
    const spreadsheetId = process.env.GOOGLE_SHEET_ID;
    if (!spreadsheetId) throw new Error("GOOGLE_SHEET_ID is not set.");

    const res = await sheets.spreadsheets.values.get({
        auth,
        spreadsheetId,
        range: sheetName,
    });
    return res.data.values || [];
};

export async function getRowsAsObjects<T extends z.ZodTypeAny>(sheetName: string, schema: T): Promise<z.infer<T>[]> {
    const rows = await getSheetData(sheetName);
    if (rows.length < 1) return [];

    const headers = rows[0].map(h => h.trim());
    const dataRows = rows.slice(1);

    const objects = dataRows.map(row => {
        const obj: { [key: string]: any } = {};
        headers.forEach((header, i) => {
            obj[header] = row[i];
        });
        return obj;
    });

    const validationResult = z.array(schema).safeParse(objects);
    if (!validationResult.success) {
        console.error("Zod validation failed for sheet:", sheetName, validationResult.error.issues);
        // Filter out invalid rows
        return objects.filter((_, index) => 
            !validationResult.error.issues.some(issue => issue.path[0] === index)
        ).map(obj => schema.parse(obj));
    }

    return validationResult.data;
}


export async function appendRow(sheetName: string, row: any[]) {
    const auth = getAuth();
    const spreadsheetId = process.env.GOOGLE_SHEET_ID;

    await sheets.spreadsheets.values.append({
        auth,
        spreadsheetId,
        range: sheetName,
        valueInputOption: 'USER_ENTERED',
        requestBody: {
            values: [row],
        },
    });
}

async function findRowById(sheetName: string, id: string): Promise<number | null> {
    const rows = await getSheetData(sheetName);
    if (rows.length < 1) return null;

    const idColumnIndex = rows[0].indexOf('id');
    if (idColumnIndex === -1) throw new Error('No "id" column found in sheet.');

    for (let i = 1; i < rows.length; i++) {
        if (rows[i][idColumnIndex] === id) {
            return i + 1; // Return 1-based row index
        }
    }
    return null;
}

export async function updateRow(sheetName: string, id: string, data: any[]) {
    const auth = getAuth();
    const spreadsheetId = process.env.GOOGLE_SHEET_ID;

    const rowNumber = await findRowById(sheetName, id);
    if (rowNumber === null) throw new Error(`Row with id ${id} not found.`);

    await sheets.spreadsheets.values.update({
        auth,
        spreadsheetId,
        range: `${sheetName}!A${rowNumber}`,
        valueInputOption: 'USER_ENTERED',
        requestBody: {
            values: [data],
        },
    });
}

export async function deleteRow(sheetName: string, id: string) {
    const auth = getAuth();
    const spreadsheetId = process.env.GOOGLE_SHEET_ID;

    const rowNumber = await findRowById(sheetName, id);
    if (rowNumber === null) throw new Error(`Row with id ${id} not found.`);

    await sheets.spreadsheets.batchUpdate({
        auth,
        spreadsheetId,
        requestBody: {
            requests: [{
                deleteDimension: {
                    range: {
                        sheetId: await getSheetId(sheetName),
                        dimension: 'ROWS',
                        startIndex: rowNumber - 1,
                        endIndex: rowNumber,
                    },
                },
            }],
        },
    });
}

async function getSheetId(sheetName: string): Promise<number> {
    const auth = getAuth();
    const spreadsheetId = process.env.GOOGLE_SHEET_ID;
    
    const res = await sheets.spreadsheets.get({ auth, spreadsheetId });
    const sheet = res.data.sheets?.find(s => s.properties?.title === sheetName);
    
    if (!sheet || typeof sheet.properties?.sheetId !== 'number') {
        throw new Error(`Sheet with name "${sheetName}" not found or has no ID.`);
    }
    return sheet.properties.sheetId;
}
