import { AlertCircle, CheckCircle2, Download, FileSpreadsheet, Upload, X } from 'lucide-react';
import { useState } from 'react';
import { adminApi } from '../../services/api';
import { downloadXlsxWorkbook } from '../../utils/exportXlsx';

export type ImportEntityType = 'customers' | 'inventory' | 'products';

interface FieldDef {
  key: string;
  label: string;
  required?: boolean;
}

const ENTITY_FIELDS: Record<ImportEntityType, FieldDef[]> = {
  customers: [
    { key: 'fullName', label: 'Full Name', required: true },
    { key: 'email', label: 'Email', required: true },
    { key: 'phone', label: 'Phone' },
    { key: 'address', label: 'Address' },
    { key: 'city', label: 'City' },
  ],
  inventory: [
    { key: 'sku', label: 'Variant SKU', required: true },
    { key: 'stockQuantity', label: 'New Stock Quantity', required: true },
    { key: 'note', label: 'Adjustment Note' },
  ],
  products: [
    { key: 'name', label: 'Product Name', required: true },
    { key: 'sku', label: 'SKU Prefix', required: true },
    { key: 'categoryName', label: 'Category', required: true },
    { key: 'gender', label: 'Gender (MEN/WOMEN/UNISEX)' },
    { key: 'pricePkr', label: 'Price (PKR)', required: true },
    { key: 'salePricePkr', label: 'Sale Price (PKR)' },
    { key: 'size', label: 'Size' },
    { key: 'colorName', label: 'Color' },
    { key: 'stockQuantity', label: 'Initial Stock' },
  ],
};

const SAMPLE_TEMPLATES: Record<ImportEntityType, Record<string, string | number>[]> = {
  customers: [
    {
      'Full Name': 'Ayesha Khan',
      Email: 'ayesha.khan@example.com',
      Phone: '+923001234567',
      Address: 'House 14, Street 6, DHA Phase 5',
      City: 'Lahore',
    },
  ],
  inventory: [
    {
      'Variant SKU': 'MV-M-OUT-001-48',
      'New Stock Quantity': 15,
      'Adjustment Note': 'Monthly restock',
    },
  ],
  products: [
    {
      'Product Name': 'Merino Wool Turtleneck',
      'SKU Prefix': 'ACX-M-KNT-010',
      Category: 'Knitwear',
      Gender: 'MEN',
      'Price (PKR)': 24500,
      'Sale Price (PKR)': '',
      Size: 'M',
      Color: 'Obsidian',
      'Initial Stock': 12,
    },
  ],
};

interface ExcelImportModalProps {
  entity: ImportEntityType;
  onSuccess: () => void;
  onClose: () => void;
}

export function ExcelImportModal({ entity, onSuccess, onClose }: ExcelImportModalProps) {
  const fields = ENTITY_FIELDS[entity];
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5 | 6 | 7>(1);
  const [headers, setHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<Record<string, unknown>[]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [validRows, setValidRows] = useState<Record<string, unknown>[]>([]);
  const [invalidRows, setInvalidRows] = useState<{ rowNum: number; reason: string; raw: Record<string, unknown> }[]>([]);
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<{
    created?: number;
    updated?: number;
    skipped?: number;
    errors: { reason: string }[];
  } | null>(null);

  const handleUpload = async (file: File) => {
    setBusy(true);
    setError(null);
    try {
      const parsed = await adminApi.parseExcelFile(file);
      setHeaders(parsed.headers);
      setRawRows(parsed.rows);

      // Auto-map matching column headers
      const auto: Record<string, string> = {};
      for (const f of fields) {
        const match = parsed.headers.find(
          (h) =>
            h.toLowerCase().replace(/[^a-z0-9]/g, '') ===
              f.label.toLowerCase().replace(/[^a-z0-9]/g, '') ||
            h.toLowerCase().includes(f.key.toLowerCase())
        );
        if (match) auto[f.key] = match;
      }
      setMapping(auto);
      setStep(2);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to parse spreadsheet');
    } finally {
      setBusy(false);
    }
  };

  const runValidation = () => {
    const valid: Record<string, unknown>[] = [];
    const invalid: { rowNum: number; reason: string; raw: Record<string, unknown> }[] = [];

    rawRows.forEach((raw, idx) => {
      const mapped: Record<string, unknown> = {};
      for (const f of fields) {
        const col = mapping[f.key];
        mapped[f.key] = col ? raw[col] : '';
      }

      const missing = fields.filter((f) => f.required && !String(mapped[f.key] ?? '').trim());
      if (missing.length > 0) {
        invalid.push({
          rowNum: idx + 2,
          reason: `Missing required: ${missing.map((m) => m.label).join(', ')}`,
          raw,
        });
        return;
      }

      if (entity === 'customers') {
        const email = String(mapped.email ?? '').trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          invalid.push({ rowNum: idx + 2, reason: `Invalid email: ${email}`, raw });
          return;
        }
        valid.push({
          fullName: String(mapped.fullName).trim(),
          email,
          phone: String(mapped.phone ?? '').trim() || undefined,
          address: String(mapped.address ?? '').trim() || undefined,
          city: String(mapped.city ?? '').trim() || undefined,
        });
      } else if (entity === 'inventory') {
        const qty = Number(mapped.stockQuantity);
        if (!Number.isInteger(qty) || qty < 0) {
          invalid.push({ rowNum: idx + 2, reason: 'Stock quantity must be >= 0 integer', raw });
          return;
        }
        valid.push({
          sku: String(mapped.sku).trim(),
          stockQuantity: qty,
          note: String(mapped.note ?? '').trim() || undefined,
        });
      } else {
        const price = Number(mapped.pricePkr);
        if (!Number.isFinite(price) || price <= 0) {
          invalid.push({ rowNum: idx + 2, reason: 'Price (PKR) must be positive', raw });
          return;
        }
        const sale = Number(mapped.salePricePkr);
        const gRaw = String(mapped.gender ?? 'MEN').trim().toUpperCase();
        const gender = gRaw === 'WOMEN' || gRaw === 'UNISEX' ? gRaw : 'MEN';
        valid.push({
          name: String(mapped.name).trim(),
          sku: String(mapped.sku).trim(),
          categoryName: String(mapped.categoryName).trim(),
          gender,
          pricePkr: price,
          salePricePkr: Number.isFinite(sale) && sale > 0 ? sale : null,
          size: String(mapped.size ?? 'M').trim() || 'M',
          colorName: String(mapped.colorName ?? 'Obsidian').trim() || 'Obsidian',
          stockQuantity: Math.max(0, Number.parseInt(String(mapped.stockQuantity ?? 10), 10) || 10),
        });
      }
    });

    setValidRows(valid);
    setInvalidRows(invalid);
    setStep(4);
  };

  const commitImport = async () => {
    setBusy(true);
    setError(null);
    try {
      if (entity === 'customers') {
        const res = await adminApi.importCustomersExcel(validRows, skipDuplicates);
        setSummary(res);
      } else if (entity === 'inventory') {
        const res = await adminApi.importInventoryExcel(validRows);
        setSummary(res);
      } else {
        const res = await adminApi.importProductsExcel(validRows);
        setSummary(res);
      }
      setStep(7);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col rounded-lg border border-border-subtle bg-obsidian-surface text-pearl shadow-2xl">
        <div className="flex items-center justify-between border-b border-border-subtle px-5 py-3.5">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4 text-champagne" />
            <h3 className="text-sm font-semibold capitalize">
              Excel Import Wizard — {entity} (Step {step} of 7)
            </h3>
          </div>
          <button type="button" onClick={onClose} className="text-zinc-muted hover:text-pearl">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {error && (
            <div className="rounded border border-red-900/50 bg-red-950/30 p-3 text-red-300">
              {error}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <p className="text-zinc-muted">
                Upload an <strong className="text-pearl">.xlsx</strong> or{' '}
                <strong className="text-pearl">.csv</strong> spreadsheet. You can download our sample
                template first:
              </p>
              <button
                type="button"
                onClick={() =>
                  downloadXlsxWorkbook(
                    `aconflex-${entity}-template.xlsx`,
                    'Template',
                    SAMPLE_TEMPLATES[entity]
                  )
                }
                className="inline-flex items-center gap-2 rounded border border-champagne/50 bg-charcoal px-3 py-2 text-champagne hover:bg-champagne hover:text-charcoal"
              >
                <Download className="h-3.5 w-3.5" />
                Download Sample {entity} Template (.xlsx)
              </button>

              <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-border-subtle bg-charcoal p-8 text-center hover:border-champagne">
                <Upload className="mb-2 h-6 w-6 text-champagne" />
                <span className="font-medium text-pearl">
                  {busy ? 'Reading spreadsheet...' : 'Click to select XLSX / CSV file'}
                </span>
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleUpload(file);
                  }}
                />
              </label>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              <p className="text-zinc-muted">
                Previewing first {Math.min(5, rawRows.length)} of{' '}
                <strong className="text-pearl">{rawRows.length}</strong> rows:
              </p>
              <div className="overflow-x-auto rounded border border-border-subtle">
                <table className="w-full text-left text-[11px]">
                  <thead className="bg-obsidian-elevated text-zinc-muted">
                    <tr>
                      {headers.map((h) => (
                        <th key={h} className="px-3 py-2">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {rawRows.slice(0, 5).map((r, i) => (
                      <tr key={i}>
                        {headers.map((h) => (
                          <td key={h} className="px-3 py-2 text-pearl">
                            {String(r[h] ?? '')}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="rounded bg-champagne px-4 py-2 font-medium text-charcoal"
                >
                  Next: Map Columns →
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3">
              <p className="text-zinc-muted">Match your spreadsheet columns to ACONFLEX fields:</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {fields.map((f) => (
                  <div key={f.key}>
                    <label className="block text-[11px] text-zinc-muted">
                      {f.label} {f.required && <span className="text-champagne">*</span>}
                    </label>
                    <select
                      value={mapping[f.key] ?? ''}
                      onChange={(e) => setMapping({ ...mapping, [f.key]: e.target.value })}
                      className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-2.5 py-1.5 text-xs text-pearl"
                    >
                      <option value="">-- Ignore --</option>
                      {headers.map((h) => (
                        <option key={h} value={h}>{h}</option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
              <div className="flex justify-between pt-2">
                <button type="button" onClick={() => setStep(2)} className="text-zinc-muted">
                  ← Back
                </button>
                <button
                  type="button"
                  onClick={runValidation}
                  className="rounded bg-champagne px-4 py-2 font-medium text-charcoal"
                >
                  Validate Data →
                </button>
              </div>
            </div>
          )}

          {(step === 4 || step === 5 || step === 6) && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded border border-emerald-800/60 bg-emerald-950/30 p-4">
                  <p className="text-[11px] text-emerald-300 uppercase">Valid Rows Ready</p>
                  <p className="mt-1 text-2xl font-semibold text-pearl">{validRows.length}</p>
                </div>
                <div className="rounded border border-amber-800/60 bg-amber-950/30 p-4">
                  <p className="text-[11px] text-amber-300 uppercase">Invalid / Skipped Rows</p>
                  <p className="mt-1 text-2xl font-semibold text-pearl">{invalidRows.length}</p>
                </div>
              </div>

              {invalidRows.length > 0 && (
                <div className="space-y-2 rounded border border-border-subtle bg-charcoal p-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-medium text-amber-300">
                      <AlertCircle className="h-3.5 w-3.5" />
                      Validation Errors ({invalidRows.length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        downloadXlsxWorkbook(
                          `aconflex-${entity}-errors.xlsx`,
                          'Errors',
                          invalidRows.map((e) => ({ Row: e.rowNum, Reason: e.reason }))
                        )
                      }
                      className="text-[11px] text-champagne underline"
                    >
                      Download Error Report
                    </button>
                  </div>
                  <ul className="max-h-32 space-y-1 overflow-y-auto text-[11px] text-zinc-muted">
                    {invalidRows.map((err, i) => (
                      <li key={i}>
                        Row {err.rowNum}: {err.reason}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {entity === 'customers' && (
                <label className="flex items-center gap-2 text-xs text-pearl">
                  <input
                    type="checkbox"
                    checked={skipDuplicates}
                    onChange={(e) => setSkipDuplicates(e.target.checked)}
                  />
                  Safely skip duplicate emails instead of overwriting existing customers
                </label>
              )}

              <div className="flex justify-between pt-2">
                <button type="button" onClick={() => setStep(3)} className="text-zinc-muted">
                  ← Adjust Mapping
                </button>
                <button
                  type="button"
                  disabled={busy || validRows.length === 0}
                  onClick={() => void commitImport()}
                  className="rounded bg-champagne px-5 py-2 font-semibold text-charcoal disabled:opacity-40"
                >
                  {busy ? 'Importing into Database...' : `Confirm & Import ${validRows.length} Rows`}
                </button>
              </div>
            </div>
          )}

          {step === 7 && summary && (
            <div className="space-y-4 py-4 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
              <h4 className="text-base font-semibold text-pearl">Import Complete</h4>
              <p className="text-zinc-muted">
                {summary.created !== undefined && `Created: ${summary.created} · `}
                {summary.updated !== undefined && `Updated: ${summary.updated} · `}
                {summary.skipped !== undefined && `Skipped duplicates: ${summary.skipped}`}
              </p>
              {summary.errors.length > 0 && (
                <div className="rounded border border-amber-800/50 bg-amber-950/20 p-3 text-left text-[11px] text-amber-300">
                  {summary.errors.map((e, i) => (
                    <p key={i}>• {e.reason}</p>
                  ))}
                </div>
              )}
              <button
                type="button"
                onClick={onClose}
                className="rounded bg-champagne px-5 py-2 font-medium text-charcoal"
              >
                Done
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
