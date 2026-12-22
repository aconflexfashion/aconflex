import { FileSpreadsheet, Upload } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ExcelImportModal } from '../components/excel/ExcelImportModal';
import {
  adminApi,
  type AdminInventoryItem,
  type AdminInventoryMovement,
} from '../services/api';
import { downloadBackendXlsx } from '../utils/exportXlsx';

export default function InventoryPage() {
  const [filter, setFilter] = useState<'ALL' | 'LOW' | 'OUT'>('ALL');
  const [search, setSearch] = useState('');
  const [items, setItems] = useState<AdminInventoryItem[]>([]);
  const [movements, setMovements] = useState<AdminInventoryMovement[]>([]);
  const [deltaDraft, setDeltaDraft] = useState<Record<string, string>>({});
  const [noteDraft, setNoteDraft] = useState<Record<string, string>>({});
  const [importOpen, setImportOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async (f = filter) => {
    try {
      const res = await adminApi.getInventory(f);
      setItems(res.items);
      setMovements(res.movements);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load inventory');
    }
  };

  useEffect(() => {
    void load(filter);
  }, [filter]);

  const handleAdjust = async (item: AdminInventoryItem) => {
    const rawDelta = Number(deltaDraft[item.id] ?? 0);
    if (!rawDelta) return;
    try {
      await adminApi.adjustInventory({
        inventoryItemId: item.id,
        quantityDelta: rawDelta,
        type: rawDelta > 0 ? 'RESTOCK' : 'MANUAL_ADJUSTMENT',
        note: noteDraft[item.id] || undefined,
      });
      setDeltaDraft((p) => ({ ...p, [item.id]: '' }));
      setNoteDraft((p) => ({ ...p, [item.id]: '' }));
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Adjustment failed');
    }
  };

  const filteredItems = items.filter((i) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      i.variant.product.name.toLowerCase().includes(q) ||
      i.variant.sku.toLowerCase().includes(q) ||
      i.variant.colorName.toLowerCase().includes(q) ||
      i.variant.size.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-pearl">Inventory Management</h1>
          <p className="mt-1 text-xs text-zinc-muted">
            Variant-level stock control, restock adjustments, and movement history
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="inline-flex items-center gap-1.5 rounded border border-border-subtle bg-obsidian-surface px-3 py-1.5 text-xs text-pearl hover:border-champagne"
          >
            <Upload className="h-3.5 w-3.5 text-champagne" />
            Import Stock (.xlsx)
          </button>
          <button
            type="button"
            onClick={() => void downloadBackendXlsx('inventory')}
            className="inline-flex items-center gap-1.5 rounded border border-border-subtle bg-obsidian-surface px-3 py-1.5 text-xs text-pearl hover:border-champagne"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-champagne" />
            Export XLSX
          </button>
          {(['ALL', 'LOW', 'OUT'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`rounded border px-3 py-1.5 text-xs ${
                filter === f
                  ? 'border-champagne bg-champagne/15 text-champagne'
                  : 'border-border-subtle text-zinc-muted'
              }`}
            >
              {f === 'ALL' ? 'All Stock' : f === 'LOW' ? 'Low Stock (≤5)' : 'Out of Stock'}
            </button>
          ))}
        </div>
      </div>

      <input
        placeholder="Search by product, SKU, colour, or size..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full rounded border border-border-subtle bg-obsidian-surface px-3.5 py-2 text-xs text-pearl sm:w-80"
      />

      {error && (
        <div className="rounded border border-red-900/50 bg-red-950/30 p-3 text-xs text-red-300">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-lg border border-border-subtle bg-obsidian-surface">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border-subtle bg-obsidian-elevated text-zinc-muted uppercase">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3">Variant</th>
                <th className="px-4 py-3">On Hand</th>
                <th className="px-4 py-3">Adjust (+/-)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-zinc-muted">
                    No inventory records match this filter.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => (
                  <tr key={item.id}>
                    <td className="px-4 py-3 font-medium text-pearl">
                      [{item.variant.product.gender}] {item.variant.product.name}
                    </td>
                    <td className="px-4 py-3 text-zinc-muted">{item.variant.sku}</td>
                    <td className="px-4 py-3 text-pearl">
                      {item.variant.colorName} / {item.variant.size}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`font-medium ${
                          item.quantityOnHand <= 0
                            ? 'text-red-400'
                            : item.quantityOnHand <= 5
                              ? 'text-amber-400'
                              : 'text-emerald-400'
                        }`}
                      >
                        {item.quantityOnHand}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        <input
                          type="number"
                          placeholder="+10 / -2"
                          value={deltaDraft[item.id] ?? ''}
                          onChange={(e) =>
                            setDeltaDraft((p) => ({ ...p, [item.id]: e.target.value }))
                          }
                          className="w-20 rounded border border-border-subtle bg-charcoal px-2 py-1 text-pearl"
                        />
                        <input
                          placeholder="Reason"
                          value={noteDraft[item.id] ?? ''}
                          onChange={(e) =>
                            setNoteDraft((p) => ({ ...p, [item.id]: e.target.value }))
                          }
                          className="w-28 rounded border border-border-subtle bg-charcoal px-2 py-1 text-pearl"
                        />
                        <button
                          type="button"
                          onClick={() => void handleAdjust(item)}
                          className="rounded bg-champagne px-2.5 py-1 text-[11px] font-semibold text-charcoal"
                        >
                          Apply
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Movement History */}
      <div className="rounded-lg border border-border-subtle bg-obsidian-surface p-5">
        <h2 className="text-sm font-medium text-pearl">Recent Inventory Movements</h2>
        <div className="mt-4 space-y-2 text-xs">
          {movements.length === 0 ? (
            <p className="text-zinc-muted">No stock movements recorded yet.</p>
          ) : (
            movements.map((m) => (
              <div
                key={m.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded border border-border-subtle bg-obsidian-elevated px-3 py-2"
              >
                <span className="text-pearl">
                  {m.inventoryItem.variant.product.name} ({m.inventoryItem.variant.sku})
                </span>
                <span className="text-zinc-muted">
                  {m.type} · {m.quantityDelta > 0 ? `+${m.quantityDelta}` : m.quantityDelta}
                  {m.note ? ` · ${m.note}` : ''}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
      {importOpen && (
        <ExcelImportModal
          entity="inventory"
          onSuccess={() => void load()}
          onClose={() => setImportOpen(false)}
        />
      )}
    </div>
  );
}
