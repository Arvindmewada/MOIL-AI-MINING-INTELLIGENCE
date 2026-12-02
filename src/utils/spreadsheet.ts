export async function parseSpreadsheetFile(
  file: File
): Promise<{ columns: string[]; rows: Array<Record<string, string | number | null>> }> {
  const buf = await file.arrayBuffer();
  const bytes = new Uint8Array(buf);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  const base64Data = btoa(binary);

  const res = await fetch('/api/spreadsheet/parse', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ filename: file.name, base64Data }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'Failed to parse spreadsheet');
  }
  return data;
}

export async function exportToExcelFile(payload: {
  filename: string;
  sheetName: string;
  metaLines?: string[];
  headers: string[];
  rows: Array<Array<string | number>>;
}) {
  const res = await fetch('/api/spreadsheet/export', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error('Failed to generate Excel workbook');
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = payload.filename.endsWith('.xlsx') ? payload.filename : `${payload.filename}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}
