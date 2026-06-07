import * as XLSX from 'xlsx';
import * as fs from 'fs';
import * as path from 'path';

export interface SheetData {
  headers: string[];
  rows: Record<string, any>[];
}

export function readExcelFile(filePath: string, sheetName?: string): SheetData {
  const absolutePath = path.resolve(filePath);

  if (!fs.existsSync(absolutePath)) {
    throw new Error(`文件不存在: ${absolutePath}`);
  }

  const workbook = XLSX.readFile(absolutePath);
  const targetSheetName = sheetName || workbook.SheetNames[0];
  const worksheet = workbook.Sheets[targetSheetName];

  if (!worksheet) {
    throw new Error(`工作表不存在: ${targetSheetName}`);
  }

  const jsonData = XLSX.utils.sheet_to_json<any>(worksheet, {
    header: 1,
    defval: null,
  }) as any[][];

  if (jsonData.length === 0) {
    return { headers: [], rows: [] };
  }

  const headers = (jsonData[0] as string[]).map((h) =>
    h ? String(h).trim() : ''
  );

  const rows: Record<string, any>[] = [];
  for (let i = 1; i < jsonData.length; i++) {
    const row: Record<string, any> = {};
    const rawRow = jsonData[i];
    let hasData = false;

    for (let j = 0; j < headers.length; j++) {
      const header = headers[j];
      if (header) {
        const value = rawRow[j];
        row[header] = value;
        if (value !== null && value !== undefined && value !== '') {
          hasData = true;
        }
      }
    }

    if (hasData) {
      rows.push(row);
    }
  }

  return { headers, rows };
}

export function findColumnIndex(headers: string[], candidates: string[]): number {
  for (const candidate of candidates) {
    const lowerCandidate = candidate.toLowerCase();
    const index = headers.findIndex(
      (h) => h.toLowerCase() === lowerCandidate || h.includes(candidate)
    );
    if (index !== -1) {
      return index;
    }
  }
  return -1;
}

export function findColumnName(headers: string[], candidates: string[]): string | null {
  const idx = findColumnIndex(headers, candidates);
  return idx !== -1 ? headers[idx] : null;
}
