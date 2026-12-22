import { Download, Eye, FileSpreadsheet, Printer, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  generateParcelPdf,
  ParcelSlipModal,
  type ParcelSlipData,
} from '../components/orders/ParcelSlipModal';
import { adminApi, type AdminOrder } from '../services/api';
import { formatPKR } from '../utils/currency';
import { downloadExcelCsv } from '../utils/exportCsv';
import { downloadBackendXlsx } from '../utils/exportXlsx';

const ORDER_STATUSES = [
  'ALL',
  'PENDING',
  'CONFIRMED',
  'PROCESSING',
  'PACKED',
  'READY_TO_SHIP',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
  'RETURNED',
];

function orderToSlip(o: AdminOrder): ParcelSlipData {
  return {
    orderNumber: o.orderNumber,
    barcode: (o as AdminOrder & { parcelBarcode?: string | null }).parcelBarcode || o.orderNumber,
    dateLabel: new Date(o.placedAt).toLocaleDateString(),
    customerName: o.shippingAddressJson?.fullName || o.customerEmail,
    email: o.customerEmail,
    phone: o.shippingAddressJson?.phone || '',
    address: o.shippingAddressJson?.address || '',
    city: o.shippingAddressJson?.city || '',
    paymentMethod: 'CASH ON DELIVERY (COD)',
    codAmountPkr: Math.round(o.totalCents / 100),
    itemsSummary: o.items
      .map((it) => `${it.productNameSnapshot} (${it.sizeSnapshot}/${it.colorSnapshot}) × ${it.quantity}`)
      .join(', '),
    items: o.items.map((it) => ({
      name: it.productNameSnapshot,
      sku: it.sizeSnapshot,
      size: it.sizeSnapshot,
      color: it.colorSnapshot,
      quantity: it.quantity,
    })),
  };
}

export default function OrdersPage() {
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [trackingDraft, setTrackingDraft] = useState<Record<string, string>>({});
  const [activeSlips, setActiveSlips] = useState<ParcelSlipData[] | null>(null);
  const [detailOrder, setDetailOrder] = useState<AdminOrder | null>(null);

  const load = async () => {
    try {
      const res = await adminApi.getOrders({ status: statusFilter, search });
      setOrders(res.orders);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load orders');
    }
  };

  useEffect(() => {
    void load();
  }, [statusFilter, search]);

  const updateStatus = async (id: string, status: string) => {
    await adminApi.updateOrder(id, { status });
    await load();
  };

  const saveTracking = async (id: string) => {
    const trackingNumber = trackingDraft[id];
    if (!trackingNumber) return;
    await adminApi.updateOrder(id, { trackingNumber, status: 'SHIPPED' });
    await load();
  };

  const exportCsv = () => {
    downloadExcelCsv(
      `aconflex-orders-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Order #', 'Customer Name', 'Email', 'Phone', 'Address', 'City', 'Items', 'Total PKR', 'Status', 'Tracking #'],
      orders.map((o) => [
        o.orderNumber,
        o.shippingAddressJson?.fullName || '',
        o.customerEmail,
        o.shippingAddressJson?.phone || '',
        o.shippingAddressJson?.address || '',
        o.shippingAddressJson?.city || '',
        o.items.map((it) => `${it.productNameSnapshot} (${it.sizeSnapshot}/${it.colorSnapshot}) x${it.quantity}`).join('; '),
        Math.round(o.totalCents / 100),
        o.status,
        o.shipment?.trackingNumber || '',
      ])
    );
  };

  const selectedOrders = orders.filter((o) => selectedIds.includes(o.id));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-xl font-semibold text-pearl">Order Management</h1>
          <p className="mt-1 text-xs text-zinc-muted">
            Full order lifecycle, bulk parcel slips &amp; PDFs, tracking numbers, and XLSX reports
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {selectedOrders.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => setActiveSlips(selectedOrders.map(orderToSlip))}
                className="inline-flex items-center gap-1.5 rounded bg-champagne px-3 py-1.5 text-xs font-medium text-charcoal"
              >
                <Printer className="h-3.5 w-3.5" />
                Bulk Slips ({selectedOrders.length})
              </button>
              <button
                type="button"
                onClick={() => generateParcelPdf(selectedOrders.map(orderToSlip), 'A4')}
                className="inline-flex items-center gap-1.5 rounded border border-champagne px-3 py-1.5 text-xs text-champagne"
              >
                <Download className="h-3.5 w-3.5" />
                Bulk PDF
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => void downloadBackendXlsx('orders')}
            className="inline-flex items-center gap-1.5 rounded border border-border-subtle bg-obsidian-surface px-3 py-1.5 text-xs text-pearl hover:border-champagne"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-champagne" />
            Export XLSX
          </button>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded border border-border-subtle bg-obsidian-surface px-3 py-1.5 text-xs text-pearl hover:border-champagne"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex flex-wrap gap-1.5">
          {ORDER_STATUSES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`rounded border px-2.5 py-1 text-[11px] ${
                statusFilter === s
                  ? 'border-champagne bg-champagne/15 text-champagne'
                  : 'border-border-subtle text-zinc-muted'
              }`}
            >
              {s.replace(/_/g, ' ')}
            </button>
          ))}
        </div>

        <input
          placeholder="Search order # or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded border border-border-subtle bg-obsidian-surface px-3 py-1.5 text-xs text-pearl sm:w-64"
        />
      </div>

      {error && (
        <div className="rounded border border-red-900/50 bg-red-950/30 p-3 text-xs text-red-300 print:hidden">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-lg border border-border-subtle bg-obsidian-surface print:hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border-subtle bg-obsidian-elevated text-zinc-muted uppercase">
              <tr>
                <th className="px-3 py-3">
                  <input
                    type="checkbox"
                    checked={orders.length > 0 && selectedIds.length === orders.length}
                    onChange={(e) =>
                      setSelectedIds(e.target.checked ? orders.map((o) => o.id) : [])
                    }
                  />
                </th>
                <th className="px-4 py-3 font-medium">Order #</th>
                <th className="px-4 py-3 font-medium">Client</th>
                <th className="px-4 py-3 font-medium">Total</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Tracking</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {orders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-6 text-center text-zinc-muted">
                    No orders found.
                  </td>
                </tr>
              ) : (
                orders.map((order) => (
                  <tr key={order.id} className="hover:bg-obsidian-elevated/40">
                    <td className="px-3 py-3.5">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(order.id)}
                        onChange={() =>
                          setSelectedIds((prev) =>
                            prev.includes(order.id)
                              ? prev.filter((x) => x !== order.id)
                              : [...prev, order.id]
                          )
                        }
                      />
                    </td>
                    <td className="px-4 py-3.5 font-medium text-pearl">{order.orderNumber}</td>
                    <td className="px-4 py-3.5 text-zinc-muted">
                      <p className="text-pearl">{order.shippingAddressJson?.fullName || order.customerEmail}</p>
                      <p className="text-[11px]">{order.shippingAddressJson?.city}</p>
                    </td>
                    <td className="px-4 py-3.5 text-pearl">{formatPKR(order.totalCents)}</td>
                    <td className="px-4 py-3.5">
                      <select
                        value={order.status}
                        onChange={(e) => void updateStatus(order.id, e.target.value)}
                        className="rounded border border-border-subtle bg-charcoal px-2.5 py-1 text-xs text-pearl"
                      >
                        {ORDER_STATUSES.filter((s) => s !== 'ALL').map((s) => (
                          <option key={s} value={s}>
                            {s.replace(/_/g, ' ')}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex gap-1.5">
                        <input
                          placeholder={order.shipment?.trackingNumber || 'Tracking #'}
                          value={trackingDraft[order.id] ?? ''}
                          onChange={(e) =>
                            setTrackingDraft((prev) => ({ ...prev, [order.id]: e.target.value }))
                          }
                          className="w-28 rounded border border-border-subtle bg-charcoal px-2 py-1 text-xs text-pearl"
                        />
                        <button
                          type="button"
                          onClick={() => void saveTracking(order.id)}
                          className="rounded border border-border-subtle bg-obsidian-elevated px-2.5 py-1 text-[11px] text-champagne hover:border-champagne"
                        >
                          Save
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDetailOrder(order)}
                          className="inline-flex items-center gap-1 rounded border border-border-subtle px-2 py-1 text-[11px] text-pearl hover:border-champagne"
                        >
                          <Eye className="h-3 w-3" />
                          Details
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveSlips([orderToSlip(order)])}
                          className="inline-flex items-center gap-1 rounded border border-border-subtle px-2.5 py-1 text-[11px] text-champagne hover:border-champagne"
                        >
                          <Printer className="h-3 w-3" />
                          Parcel Slip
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

      {/* Order Detail Modal */}
      {detailOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 print:hidden">
          <div className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-border-subtle bg-obsidian-surface p-6 text-xs text-pearl shadow-2xl">
            <div className="flex items-center justify-between border-b border-border-subtle pb-3">
              <div>
                <h2 className="text-base font-semibold">Order {detailOrder.orderNumber}</h2>
                <p className="text-[11px] text-zinc-muted">
                  Placed {new Date(detailOrder.placedAt).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailOrder(null)}
                className="text-zinc-muted hover:text-pearl"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="rounded border border-border-subtle bg-charcoal p-3">
                <p className="text-[10px] text-champagne uppercase">Customer &amp; Shipping</p>
                <p className="mt-1 font-medium">{detailOrder.shippingAddressJson?.fullName}</p>
                <p className="text-zinc-muted">{detailOrder.customerEmail}</p>
                <p className="text-zinc-muted">{detailOrder.shippingAddressJson?.phone}</p>
                <p className="mt-1 text-zinc-muted">
                  {detailOrder.shippingAddressJson?.address}, {detailOrder.shippingAddressJson?.city}
                </p>
              </div>
              <div className="rounded border border-border-subtle bg-charcoal p-3">
                <p className="text-[10px] text-champagne uppercase">Financial Summary</p>
                <p className="mt-1 text-lg font-bold text-pearl">
                  {formatPKR(detailOrder.totalCents)}
                </p>
                <p className="text-zinc-muted">Status: {detailOrder.status}</p>
                {detailOrder.shipment?.trackingNumber && (
                  <p className="text-zinc-muted">
                    Tracking: {detailOrder.shipment.trackingNumber}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-4">
              <p className="mb-2 text-[10px] text-champagne uppercase">Ordered Items</p>
              <div className="space-y-2">
                {detailOrder.items.map((it) => (
                  <div
                    key={it.id}
                    className="flex items-center justify-between rounded border border-border-subtle bg-charcoal px-3 py-2"
                  >
                    <div>
                      <p className="font-medium text-pearl">{it.productNameSnapshot}</p>
                      <p className="text-[10px] text-zinc-muted">
                        Size: {it.sizeSnapshot} · Color: {it.colorSnapshot} · Qty: {it.quantity}
                      </p>
                    </div>
                    <span className="text-champagne">{formatPKR(it.totalPriceCents)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setActiveSlips([orderToSlip(detailOrder)]);
                  setDetailOrder(null);
                }}
                className="inline-flex items-center gap-1.5 rounded bg-champagne px-4 py-2 font-semibold text-charcoal"
              >
                <Printer className="h-3.5 w-3.5" />
                Generate Parcel Slip
              </button>
            </div>
          </div>
        </div>
      )}

      {activeSlips && (
        <ParcelSlipModal slips={activeSlips} onClose={() => setActiveSlips(null)} />
      )}
    </div>
  );
}
