import { google } from 'googleapis';
import { z } from 'zod';
import { inventoryStateSchema } from './inventory';

const sheets = google.sheets('v4');

const getAuth = () => {
    const privateKey = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n');
    if (!privateKey) throw new Error("GOOGLE_PRIVATE_KEY is not set in .env.local");
    if (!process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL) throw new Error("GOOGLE_SERVICE_ACCOUNT_EMAIL is not set in .env.local");

    return new google.auth.GoogleAuth({
        credentials: {
            client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
            private_key: privateKey,
        },
        scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    });
};

const getSheetData = async (sheetName: string, range?: string) => {
    const auth = getAuth();
    const spreadsheetId = process.env.GOOGLE_SHEET_ID;
    if (!spreadsheetId) throw new Error("GOOGLE_SHEET_ID is not set in .env.local");

    const res = await sheets.spreadsheets.values.get({
        auth,
        spreadsheetId,
        range: range ? `${sheetName}!${range}` : sheetName,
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
            // Ensure we don't try to access an index that doesn't exist
            if (i < row.length) {
                obj[header] = row[i];
            } else {
                obj[header] = undefined; // Or a default value
            }
        });
        return obj;
    });

    const validationResult = z.array(schema).safeParse(objects);
    if (!validationResult.success) {
        console.error("Zod validation failed for sheet:", sheetName, validationResult.error.issues);
        // Filter out invalid rows and log them
        const validObjects: z.infer<T>[] = [];
        objects.forEach((obj, index) => {
            const singleParse = schema.safeParse(obj);
            if(singleParse.success) {
                validObjects.push(singleParse.data);
            } else {
                console.warn(`Row ${index + 2} in sheet "${sheetName}" is invalid and was skipped.`, singleParse.error.flatten());
            }
        });
        return validObjects;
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

async function findRowById(sheetName: string, id: string, idColumnIndex: number): Promise<number | null> {
    const rows = await getSheetData(sheetName);
    if (rows.length < 1) return null;

    for (let i = 1; i < rows.length; i++) {
        if (rows[i][idColumnIndex] === id) {
            return i + 1; // Return 1-based row index
        }
    }
    return null;
}

export async function updateRow(sheetName: string, id: string, data: any[], idColumnIndex: number = 0) {
    const auth = getAuth();
    const spreadsheetId = process.env.GOOGLE_SHEET_ID;

    const rowNumber = await findRowById(sheetName, id, idColumnIndex);
    if (rowNumber === null) throw new Error(`Row with id ${id} not found in sheet ${sheetName}.`);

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

export async function deleteRow(sheetName: string, id: string, sheetId: number, idColumnIndex: number = 0) {
    const auth = getAuth();
    const spreadsheetId = process.env.GOOGLE_SHEET_ID;

    const rowNumber = await findRowById(sheetName, id, idColumnIndex);
    if (rowNumber === null) {
        console.warn(`Row with id ${id} not found for deletion. It might have been already deleted.`);
        return;
    }

    await sheets.spreadsheets.batchUpdate({
        auth,
        spreadsheetId,
        requestBody: {
            requests: [{
                deleteDimension: {
                    range: {
                        sheetId: sheetId,
                        dimension: 'ROWS',
                        startIndex: rowNumber - 1,
                        endIndex: rowNumber,
                    },
                },
            }],
        },
    });
}

export async function getSheetId(sheetName: string): Promise<number | null> {
    const auth = getAuth();
    const spreadsheetId = process.env.GOOGLE_SHEET_ID;
    
    const res = await sheets.spreadsheets.get({ auth, spreadsheetId });
    const sheet = res.data.sheets?.find(s => s.properties?.title === sheetName);
    
    if (!sheet || typeof sheet.properties?.sheetId !== 'number') {
        console.error(`Sheet with name "${sheetName}" not found or has no ID.`);
        return null;
    }
    return sheet.properties.sheetId;
}


// Functions for simple Key-Value pair sheets
export async function getKeyValuePairs<T extends z.ZodTypeAny>(sheetName: string, schema: T): Promise<z.infer<T>> {
    const rows = await getSheetData(sheetName);
    const obj: { [key: string]: any } = {};
    rows.forEach(row => {
        if (row.length >= 2) {
            obj[row[0]] = row[1];
        }
    });
    return schema.parse(obj);
}

export async function updateKeyValuePairs(sheetName: string, data: {key: string, value: any}[]) {
     const auth = getAuth();
    const spreadsheetId = process.env.GOOGLE_SHEET_ID;

    // First, read the existing keys to find their row numbers
    const rows = await getSheetData(sheetName, `A:A`);
    const keyToRowNumberMap = new Map<string, number>();
    rows.forEach((row, index) => {
        if (row.length > 0) {
            keyToRowNumberMap.set(row[0], index + 1);
        }
    });

    const dataForUpdate = data.map(item => {
        const rowNumber = keyToRowNumberMap.get(item.key);
        if (!rowNumber) {
            // This key doesn't exist, we could append it, but for now we'll just update existing ones.
            // Or throw an error, which is probably safer.
            throw new Error(`Key "${item.key}" not found in sheet "${sheetName}". Cannot update.`);
        }
        return {
            range: `${sheetName}!B${rowNumber}`, // Update only the value in column B
            values: [[item.value]],
        };
    });

    await sheets.spreadsheets.values.batchUpdate({
        auth,
        spreadsheetId,
        requestBody: {
            valueInputOption: 'USER_ENTERED',
            data: dataForUpdate,
        },
    });
}