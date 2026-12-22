import * as XLSX from 'xlsx';

export function downloadXlsxWorkbook(
  filename: string,
  sheetName: string,
  rows: Record<string, string | number | boolean | null | undefined>[],
  colWidths?: number[]
) {
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows);
  if (colWidths && colWidths.length > 0) {
    ws['!cols'] = colWidths.map((wch) => ({ wch }));
  }
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  XLSX.writeFile(wb, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
}

export async function downloadBackendXlsx(entity: 'customers' | 'orders' | 'products' | 'inventory') {
  const res = await fetch(`/api/v1/admin/excel/export/${entity}`, {
    credentials: 'include',
  });
  if (!res.ok) {
    throw new Error(`Failed to export ${entity} spreadsheet.`);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `aconflex-${entity}-${new Date().toISOString().slice(0, 10)}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}
