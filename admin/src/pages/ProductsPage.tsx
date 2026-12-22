import { Copy, Download, FileSpreadsheet, Pencil, Plus, Trash2, Upload, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { ExcelImportModal } from '../components/excel/ExcelImportModal';
import { ProductBuilderModal } from '../components/products/ProductBuilderModal';
import {
  adminApi,
  type AdminCategory,
  type AdminCollection,
  type AdminProduct,
} from '../services/api';
import { formatPKR } from '../utils/currency';
import { downloadExcelCsv } from '../utils/exportCsv';
import { downloadBackendXlsx } from '../utils/exportXlsx';

const GENDER_TABS = ['ALL', 'MEN', 'WOMEN', 'UNISEX'] as const;

export default function ProductsPage() {
  const [genderFilter, setGenderFilter] = useState<(typeof GENDER_TABS)[number]>('ALL');
  const [search, setSearch] = useState('');
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [collections, setCollections] = useState<AdminCollection[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [builderOpen, setBuilderOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editing, setEditing] = useState<AdminProduct | null>(null);

  const [editPricePkr, setEditPricePkr] = useState('');
  const [editStatus, setEditStatus] = useState<'DRAFT' | 'ACTIVE' | 'ARCHIVED'>('ACTIVE');
  const [editGender, setEditGender] = useState<'MEN' | 'WOMEN' | 'UNISEX'>('MEN');

  const loadData = async (g = genderFilter) => {
    setLoading(true);
    try {
      const [pRes, catRes, colRes] = await Promise.all([
        adminApi.getProducts(g),
        adminApi.getCategories(),
        adminApi.getCollections(),
      ]);
      setProducts(pRes.products);
      setCategories(catRes.categories);
      setCollections(colRes.collections);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData(genderFilter);
  }, [genderFilter]);

  const filtered = products.filter((p) =>
    search.trim() ? p.name.toLowerCase().includes(search.toLowerCase()) : true
  );

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleBulk = async (action: 'PUBLISH' | 'DRAFT' | 'ARCHIVE' | 'DELETE') => {
    if (selectedIds.length === 0) return;
    if (action === 'DELETE' && !window.confirm(`Archive ${selectedIds.length} products?`)) return;
    await adminApi.bulkProducts(selectedIds, action);
    setSelectedIds([]);
    await loadData();
  };

  const handleDuplicate = async (id: string) => {
    await adminApi.duplicateProduct(id);
    await loadData();
  };

  const exportCsv = () => {
    downloadExcelCsv(
      `aconflex-products-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Name', 'Slug', 'Gender', 'Category', 'Price (PKR)', 'Sale Price (PKR)', 'Variants', 'Total Stock', 'Status'],
      filtered.map((p) => [
        p.name,
        p.slug,
        p.gender,
        p.category.name,
        Math.round(p.priceCents / 100),
        p.compareAtPriceCents ? Math.round(p.compareAtPriceCents / 100) : '',
        p.variants.length,
        p.variants.reduce((s, v) => s + (v.inventory?.quantityOnHand ?? 0), 0),
        p.status,
      ])
    );
  };

  const openEdit = (p: AdminProduct) => {
    setEditing(p);
    setEditPricePkr(String(Math.round(p.priceCents / 100)));
    setEditStatus(p.status);
    setEditGender(p.gender);
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    await adminApi.updateProduct(editing.id, {
      priceCents: Math.round(Number(editPricePkr) * 100),
      status: editStatus,
      gender: editGender,
    });
    setEditing(null);
    await loadData();
  };

  const updateVariantStock = async (productId: string, variantId: string, qty: number) => {
    await adminApi.updateProduct(productId, {
      stockUpdate: { variantId, quantityOnHand: Math.max(0, qty) },
    });
    await loadData();
  };

  const handleDelete = async (p: AdminProduct) => {
    if (!window.confirm(`Archive "${p.name}"?`)) return;
    await adminApi.deleteProduct(p.id);
    await loadData();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-pearl">Product Management</h1>
          <p className="mt-1 text-xs text-zinc-muted">
            Men, Women &amp; Unisex catalog · Bulk actions, multi-colour variants, and CSV export
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md border border-border-subtle bg-obsidian-surface px-3 py-2 text-xs text-pearl hover:border-champagne"
          >
            <Upload className="h-3.5 w-3.5 text-champagne" />
            Import Excel
          </button>
          <button
            type="button"
            onClick={() => void downloadBackendXlsx('products')}
            className="inline-flex items-center gap-1.5 rounded-md border border-border-subtle bg-obsidian-surface px-3 py-2 text-xs text-pearl hover:border-champagne"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-champagne" />
            Export XLSX
          </button>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-md border border-border-subtle bg-obsidian-surface px-3 py-2 text-xs text-pearl hover:border-champagne"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </button>
          <button
            type="button"
            onClick={() => setBuilderOpen(true)}
            className="inline-flex items-center gap-2 rounded-md bg-champagne px-4 py-2 text-xs font-semibold text-charcoal hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            Add Product
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {GENDER_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setGenderFilter(tab)}
              className={`rounded border px-3.5 py-1.5 text-xs font-medium ${
                genderFilter === tab
                  ? 'border-champagne bg-champagne/15 text-champagne'
                  : 'border-border-subtle text-zinc-muted hover:text-pearl'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <input
          placeholder="Search products..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded border border-border-subtle bg-obsidian-surface px-3 py-1.5 text-xs text-pearl sm:w-64"
        />
      </div>

      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded border border-champagne/40 bg-obsidian-surface px-4 py-2.5 text-xs">
          <span className="text-champagne">{selectedIds.length} selected</span>
          <button type="button" onClick={() => void handleBulk('PUBLISH')} className="rounded border border-border-subtle px-2.5 py-1 text-pearl">
            Publish
          </button>
          <button type="button" onClick={() => void handleBulk('DRAFT')} className="rounded border border-border-subtle px-2.5 py-1 text-pearl">
            Set Draft
          </button>
          <button type="button" onClick={() => void handleBulk('DELETE')} className="rounded border border-red-900/50 px-2.5 py-1 text-red-300">
            Archive
          </button>
        </div>
      )}

      {error && (
        <div className="rounded-md border border-red-900/50 bg-red-950/30 p-3 text-xs text-red-300">
          {error}
        </div>
      )}

      {editing && (
        <form
          onSubmit={(e) => void handleSaveEdit(e)}
          className="space-y-4 rounded-lg border border-champagne/40 bg-obsidian-surface p-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-pearl">Edit: {editing.name}</h2>
            <button type="button" onClick={() => setEditing(null)} className="text-zinc-muted">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs text-zinc-muted">Price (PKR)</label>
              <input
                type="number"
                value={editPricePkr}
                onChange={(e) => setEditPricePkr(e.target.value)}
                className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-xs text-pearl"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-muted">Department</label>
              <select
                value={editGender}
                onChange={(e) => setEditGender(e.target.value as 'MEN' | 'WOMEN' | 'UNISEX')}
                className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-xs text-pearl"
              >
                <option value="MEN">MEN</option>
                <option value="WOMEN">WOMEN</option>
                <option value="UNISEX">UNISEX</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-zinc-muted">Status</label>
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value as 'DRAFT' | 'ACTIVE' | 'ARCHIVED')}
                className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-xs text-pearl"
              >
                <option value="ACTIVE">ACTIVE</option>
                <option value="DRAFT">DRAFT</option>
                <option value="ARCHIVED">ARCHIVED</option>
              </select>
            </div>
          </div>

          <div className="space-y-2 border-t border-border-subtle pt-3">
            <p className="text-xs text-zinc-muted">Variant Stock</p>
            {editing.variants.map((v) => (
              <div key={v.id} className="flex items-center justify-between text-xs">
                <span className="text-pearl">
                  {v.sku} · {v.colorName} / {v.size}
                </span>
                <input
                  type="number"
                  min="0"
                  defaultValue={v.inventory?.quantityOnHand ?? 0}
                  onBlur={(e) =>
                    void updateVariantStock(editing.id, v.id, Number(e.target.value))
                  }
                  className="w-20 rounded border border-border-subtle bg-charcoal px-2 py-1 text-xs text-pearl"
                />
              </div>
            ))}
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="rounded bg-champagne px-5 py-2 text-xs font-semibold text-charcoal"
            >
              Update Product
            </button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-lg border border-border-subtle bg-obsidian-surface">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border-subtle bg-obsidian-elevated text-zinc-muted uppercase">
              <tr>
                <th className="px-4 py-3">Select</th>
                <th className="px-4 py-3 font-medium">Product</th>
                <th className="px-4 py-3 font-medium">Gender</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Price</th>
                <th className="px-4 py-3 font-medium">Variants / Stock</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-6 text-center text-zinc-muted">
                    Loading products...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-6 text-center text-zinc-muted">
                    No products found.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => {
                  const totalStock = p.variants.reduce(
                    (sum, v) => sum + (v.inventory?.quantityOnHand ?? 0),
                    0
                  );
                  return (
                    <tr key={p.id} className="hover:bg-obsidian-elevated/40">
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(p.id)}
                          onChange={() => toggleSelect(p.id)}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {p.images[0] ? (
                            <img
                              src={p.images[0].url}
                              alt={p.name}
                              className="h-10 w-8 rounded object-cover"
                            />
                          ) : (
                            <div className="h-10 w-8 rounded bg-obsidian-elevated" />
                          )}
                          <span className="font-medium text-pearl">{p.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded border border-border-subtle px-2 py-0.5 text-[10px] text-champagne">
                          {p.gender}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-zinc-muted">{p.category.name}</td>
                      <td className="px-4 py-3 text-pearl">{formatPKR(p.priceCents)}</td>
                      <td className="px-4 py-3 text-zinc-muted">
                        {p.variants.length} variants · {totalStock} stock
                      </td>
                      <td className="px-4 py-3 text-champagne">{p.status}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => openEdit(p)}
                            title="Edit"
                            className="text-zinc-muted hover:text-champagne"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDuplicate(p.id)}
                            title="Duplicate"
                            className="text-zinc-muted hover:text-pearl"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(p)}
                            title="Archive"
                            className="text-zinc-muted hover:text-red-400"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {builderOpen && (
        <ProductBuilderModal
          categories={categories}
          collections={collections}
          onClose={() => setBuilderOpen(false)}
          onSaved={() => loadData()}
        />
      )}

      {importOpen && (
        <ExcelImportModal
          entity="products"
          onSuccess={() => void loadData()}
          onClose={() => setImportOpen(false)}
        />
      )}
    </div>
  );
}
