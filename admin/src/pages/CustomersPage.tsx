import { Download, Eye, FileSpreadsheet, Search, Upload, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { ExcelImportModal } from '../components/excel/ExcelImportModal';
import { adminApi, type AdminCustomer } from '../services/api';
import { formatPKR } from '../utils/currency';
import { downloadExcelCsv } from '../utils/exportCsv';
import { downloadBackendXlsx, downloadXlsxWorkbook } from '../utils/exportXlsx';

function getCustomerAddressInfo(c: AdminCustomer) {
  const defaultAddr = c.addresses?.[0];
  const latestOrder = c.orders[0];
  const ship = latestOrder?.shippingAddressJson;

  const phone = c.phone || defaultAddr?.phone || ship?.phone || '';
  const address = defaultAddr
    ? [defaultAddr.line1, defaultAddr.line2].filter(Boolean).join(', ')
    : ship?.address || '';
  const city = defaultAddr?.city || ship?.city || '';
  const postalCode = defaultAddr?.postalCode || ship?.postalCode || '';

  return { phone, address, city, postalCode, latestOrder };
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeCustomer, setActiveCustomer] = useState<AdminCustomer | null>(null);
  const [editFirst, setEditFirst] = useState('');
  const [editLast, setEditLast] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      const res = await adminApi.getCustomers();
      setCustomers(res.customers);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load customers');
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const filtered = customers.filter((c) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    const { phone, address, city } = getCustomerAddressInfo(c);
    return (
      `${c.firstName} ${c.lastName}`.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      phone.toLowerCase().includes(q) ||
      address.toLowerCase().includes(q) ||
      city.toLowerCase().includes(q)
    );
  });

  const openProfile = (c: AdminCustomer) => {
    setActiveCustomer(c);
    setEditFirst(c.firstName);
    setEditLast(c.lastName);
    setEditPhone(c.phone || '');
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeCustomer) return;
    setSavingProfile(true);
    try {
      await adminApi.updateCustomer(activeCustomer.id, {
        firstName: editFirst.trim(),
        lastName: editLast.trim(),
        phone: editPhone.trim() || null,
      });
      await load();
      setActiveCustomer(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update customer');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleExportSelectedXlsx = () => {
    const list =
      selectedIds.length > 0 ? filtered.filter((c) => selectedIds.includes(c.id)) : filtered;
    downloadXlsxWorkbook(
      `aconflex-customers-${new Date().toISOString().slice(0, 10)}.xlsx`,
      'Customers',
      list.map((c) => {
        const { phone, address, city, postalCode, latestOrder } = getCustomerAddressInfo(c);
        const spendPkr = Math.round(c.orders.reduce((s, o) => s + o.totalCents, 0) / 100);
        return {
          'Customer ID': c.id,
          'Full Name': `${c.firstName} ${c.lastName}`.trim(),
          Email: c.email,
          Phone: phone,
          Address: address,
          City: city,
          'Postal Code': postalCode,
          'Total Orders': c.orders.length,
          'Lifetime Spend (PKR)': spendPkr,
          'Latest Order #': latestOrder?.orderNumber || '',
          'Registered Date': new Date(c.createdAt).toISOString().slice(0, 10),
        };
      })
    );
  };

  const handleExportCsv = () => {
    downloadExcelCsv(
      `aconflex-customers-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Customer Name', 'Email', 'Phone', 'Delivery Address', 'City', 'Total Orders', 'Spend (PKR)'],
      filtered.map((c) => {
        const { phone, address, city } = getCustomerAddressInfo(c);
        const spendPkr = Math.round(c.orders.reduce((s, o) => s + o.totalCents, 0) / 100);
        return [`${c.firstName} ${c.lastName}`.trim(), c.email, phone, address, city, c.orders.length, spendPkr];
      })
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-pearl">Clientele CRM</h1>
          <p className="mt-1 text-xs text-zinc-muted">
            Customer profiles, saved addresses, order history, and Excel XLSX import/export
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-zinc-muted" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, phone, city..."
              className="w-52 rounded border border-border-subtle bg-obsidian-surface py-1.5 pr-3 pl-8 text-xs text-pearl"
            />
          </div>
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="inline-flex items-center gap-1.5 rounded border border-border-subtle bg-obsidian-surface px-3 py-1.5 text-xs text-pearl hover:border-champagne"
          >
            <Upload className="h-3.5 w-3.5 text-champagne" />
            Import XLSX
          </button>
          <button
            type="button"
            onClick={() =>
              selectedIds.length > 0 ? handleExportSelectedXlsx() : void downloadBackendXlsx('customers')
            }
            className="inline-flex items-center gap-1.5 rounded border border-border-subtle bg-obsidian-surface px-3 py-1.5 text-xs text-pearl hover:border-champagne"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-champagne" />
            {selectedIds.length > 0 ? `Export Selected (${selectedIds.length})` : 'Export XLSX'}
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded border border-border-subtle bg-obsidian-surface px-3 py-1.5 text-xs text-pearl hover:border-champagne"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </button>
        </div>
      </div>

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
                <th className="px-3 py-3">
                  <input
                    type="checkbox"
                    checked={filtered.length > 0 && selectedIds.length === filtered.length}
                    onChange={(e) =>
                      setSelectedIds(e.target.checked ? filtered.map((c) => c.id) : [])
                    }
                  />
                </th>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Phone &amp; Email</th>
                <th className="px-4 py-3 font-medium">Saved Address &amp; City</th>
                <th className="px-4 py-3 font-medium">Orders</th>
                <th className="px-4 py-3 font-medium">Lifetime Spend</th>
                <th className="px-4 py-3 text-right font-medium">Profile</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-6 text-center text-zinc-muted">
                    No customers recorded yet.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => {
                  const spend = c.orders.reduce((s, o) => s + o.totalCents, 0);
                  const { phone, address, city } = getCustomerAddressInfo(c);
                  return (
                    <tr key={c.id} className="hover:bg-obsidian-elevated/40">
                      <td className="px-3 py-3.5">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(c.id)}
                          onChange={() =>
                            setSelectedIds((prev) =>
                              prev.includes(c.id) ? prev.filter((x) => x !== c.id) : [...prev, c.id]
                            )
                          }
                        />
                      </td>
                      <td className="px-4 py-3.5 font-medium text-pearl">
                        {c.firstName} {c.lastName}
                      </td>
                      <td className="px-4 py-3.5 text-zinc-muted">
                        <p className="text-pearl">{phone || '—'}</p>
                        <p className="text-[11px]">{c.email}</p>
                      </td>
                      <td className="max-w-xs px-4 py-3.5 text-zinc-muted">
                        <p className="truncate text-pearl">{address || 'No saved address'}</p>
                        <p className="text-[11px]">{city || '—'}</p>
                      </td>
                      <td className="px-4 py-3.5 text-pearl">{c.orders.length}</td>
                      <td className="px-4 py-3.5 text-champagne">{formatPKR(spend)}</td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => openProfile(c)}
                          className="inline-flex items-center gap-1 rounded border border-border-subtle px-2.5 py-1 text-[11px] text-pearl hover:border-champagne hover:text-champagne"
                        >
                          <Eye className="h-3 w-3" />
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer Profile Modal */}
      {activeCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-border-subtle bg-obsidian-surface p-6 text-xs text-pearl shadow-2xl">
            <div className="flex items-center justify-between border-b border-border-subtle pb-3">
              <div>
                <h2 className="text-base font-semibold">
                  {activeCustomer.firstName} {activeCustomer.lastName}
                </h2>
                <p className="text-[11px] text-zinc-muted">{activeCustomer.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveCustomer(null)}
                className="text-zinc-muted hover:text-pearl"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSaveProfile(e)} className="mt-4 grid gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-[10px] text-zinc-muted uppercase">First Name</label>
                <input
                  value={editFirst}
                  onChange={(e) => setEditFirst(e.target.value)}
                  className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-2.5 py-1.5 text-xs text-pearl"
                />
              </div>
              <div>
                <label className="block text-[10px] text-zinc-muted uppercase">Last Name</label>
                <input
                  value={editLast}
                  onChange={(e) => setEditLast(e.target.value)}
                  className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-2.5 py-1.5 text-xs text-pearl"
                />
              </div>
              <div>
                <label className="block text-[10px] text-zinc-muted uppercase">Phone</label>
                <input
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-2.5 py-1.5 text-xs text-pearl"
                />
              </div>
              <div className="sm:col-span-3 flex justify-end">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="rounded bg-champagne px-4 py-1.5 font-medium text-charcoal"
                >
                  {savingProfile ? 'Saving...' : 'Save Customer Details'}
                </button>
              </div>
            </form>

            <div className="mt-5 border-t border-border-subtle pt-4">
              <h3 className="text-[11px] font-semibold text-champagne uppercase">
                Order History ({activeCustomer.orders.length})
              </h3>
              {activeCustomer.orders.length === 0 ? (
                <p className="mt-2 text-zinc-muted">No orders yet.</p>
              ) : (
                <div className="mt-2 space-y-2">
                  {activeCustomer.orders.map((o) => (
                    <div
                      key={o.id}
                      className="flex items-center justify-between rounded border border-border-subtle bg-charcoal px-3 py-2"
                    >
                      <div>
                        <p className="font-medium text-pearl">{o.orderNumber}</p>
                        <p className="text-[10px] text-zinc-muted">{o.status}</p>
                      </div>
                      <span className="font-medium text-champagne">{formatPKR(o.totalCents)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {importOpen && (
        <ExcelImportModal
          entity="customers"
          onSuccess={() => void load()}
          onClose={() => setImportOpen(false)}
        />
      )}
    </div>
  );
}
