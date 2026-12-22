import { Barcode, Download, PackageCheck, Printer, QrCode, Search } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  generateParcelPdf,
  ParcelSlipModal,
  type ParcelSlipData,
} from '../components/orders/ParcelSlipModal';
import { adminApi, type AdminParcelOrder } from '../services/api';
import { formatPKR } from '../utils/currency';

const PARCEL_FILTERS = [
  'ALL',
  'AWAITING_PACKING',
  'PACKED',
  'READY_TO_SHIP',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
  'RETURNED',
];

function toSlipData(o: AdminParcelOrder): ParcelSlipData {
  const payment = o.payments[0];
  const isPaid = payment?.status === 'CAPTURED';
  return {
    orderNumber: o.orderNumber,
    barcode: o.parcelBarcode || o.shipment?.parcelCode || o.orderNumber,
    dateLabel: new Date(o.placedAt).toLocaleDateString(),
    customerName: o.shippingAddressJson?.fullName || o.customerEmail,
    email: o.customerEmail,
    phone: o.shippingAddressJson?.phone || '',
    address: o.shippingAddressJson?.address || '',
    city: o.shippingAddressJson?.city || '',
    postalCode: o.shippingAddressJson?.postalCode || '',
    paymentMethod: isPaid ? 'PAID / PREPAID' : 'CASH ON DELIVERY (COD)',
    paymentStatus: payment?.status || 'PENDING',
    codAmountPkr: Math.round(o.totalCents / 100),
    itemsSummary: o.items
      .map((it) => `${it.productNameSnapshot} (${it.sizeSnapshot}/${it.colorSnapshot}) × ${it.quantity}`)
      .join(', '),
    items: o.items.map((it) => ({
      name: it.productNameSnapshot,
      sku: it.skuSnapshot,
      size: it.sizeSnapshot,
      color: it.colorSnapshot,
      quantity: it.quantity,
    })),
    notes: o.customerNotes || undefined,
  };
}

export default function ParcelsPage() {
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [scanInput, setScanInput] = useState('');
  const [parcels, setParcels] = useState<AdminParcelOrder[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [scannedParcel, setScannedParcel] = useState<AdminParcelOrder | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [activeSlips, setActiveSlips] = useState<ParcelSlipData[] | null>(null);
  const [trackingDraft, setTrackingDraft] = useState<Record<string, string>>({});
  const [carrierDraft, setCarrierDraft] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      const res = await adminApi.getParcels({ status: statusFilter, search });
      setParcels(res.parcels);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load parcels');
    }
  };

  useEffect(() => {
    void load();
  }, [statusFilter, search]);

  const handleBarcodeLookup = async (e: FormEvent) => {
    e.preventDefault();
    setScanError(null);
    setScannedParcel(null);
    if (!scanInput.trim()) return;
    try {
      const res = await adminApi.lookupParcelByCode(scanInput.trim());
      setScannedParcel(res.parcel);
    } catch (err) {
      setScanError(err instanceof Error ? err.message : 'Barcode not found.');
    }
  };

  const updateParcel = async (orderId: string, payload: Parameters<typeof adminApi.updateParcel>[1]) => {
    const res = await adminApi.updateParcel(orderId, payload);
    setParcels((prev) => prev.map((p) => (p.id === orderId ? res.parcel : p)));
    if (scannedParcel?.id === orderId) setScannedParcel(res.parcel);
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const selectedParcels = parcels.filter((p) => selectedIds.includes(p.id));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-xl font-semibold text-pearl">Parcel &amp; Shipping Center</h1>
          <p className="mt-1 text-xs text-zinc-muted">
            Unique Code 128 barcodes, barcode scanner lookup, bulk parcel slips &amp; PDF dispatch
          </p>
        </div>

        {selectedParcels.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveSlips(selectedParcels.map(toSlipData))}
              className="inline-flex items-center gap-1.5 rounded bg-champagne px-3 py-1.5 text-xs font-medium text-charcoal"
            >
              <Printer className="h-3.5 w-3.5" />
              Bulk Print ({selectedParcels.length})
            </button>
            <button
              type="button"
              onClick={() => generateParcelPdf(selectedParcels.map(toSlipData), 'A4')}
              className="inline-flex items-center gap-1.5 rounded border border-champagne px-3 py-1.5 text-xs text-champagne"
            >
              <Download className="h-3.5 w-3.5" />
              Bulk PDF ({selectedParcels.length})
            </button>
          </div>
        )}
      </div>

      {/* Barcode Scanner / Lookup Bar */}
      <div className="rounded-lg border border-champagne/30 bg-obsidian-surface p-4 print:hidden">
        <form onSubmit={(e) => void handleBarcodeLookup(e)} className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-medium text-champagne">
            <QrCode className="h-4 w-4" />
            <span>Barcode Scanner / Lookup:</span>
          </div>
          <input
            value={scanInput}
            onChange={(e) => setScanInput(e.target.value)}
            placeholder="Scan or type parcel barcode (ACX...) or Order #..."
            className="min-w-[240px] flex-1 rounded border border-border-subtle bg-charcoal px-3 py-2 text-xs text-pearl focus:border-champagne focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded bg-champagne px-4 py-2 text-xs font-semibold text-charcoal"
          >
            <Barcode className="h-3.5 w-3.5" />
            Find Parcel
          </button>
        </form>

        {scanError && (
          <p className="mt-2.5 text-xs text-red-400">{scanError}</p>
        )}

        {scannedParcel && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded border border-emerald-800/60 bg-emerald-950/20 p-4 text-xs">
            <div>
              <p className="font-mono text-sm font-semibold text-champagne">
                {scannedParcel.orderNumber} · {scannedParcel.parcelBarcode}
              </p>
              <p className="mt-1 text-pearl">
                {scannedParcel.shippingAddressJson?.fullName} ({scannedParcel.shippingAddressJson?.phone}) ·{' '}
                {scannedParcel.shippingAddressJson?.city}
              </p>
              <p className="text-zinc-muted">
                Total: {formatPKR(scannedParcel.totalCents)} · Current Status:{' '}
                <strong className="text-pearl">{scannedParcel.shipment?.status || scannedParcel.status}</strong>
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {(['PACKED', 'READY_TO_SHIP', 'SHIPPED', 'DELIVERED'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => void updateParcel(scannedParcel.id, { shipmentStatus: st })}
                  className="rounded border border-border-subtle bg-obsidian-surface px-2.5 py-1 text-[11px] text-pearl hover:border-champagne hover:text-champagne"
                >
                  Mark {st.replace(/_/g, ' ')}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setActiveSlips([toSlipData(scannedParcel)])}
                className="inline-flex items-center gap-1 rounded bg-champagne px-3 py-1 text-[11px] font-medium text-charcoal"
              >
                <Printer className="h-3 w-3" />
                Open Slip
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Filters & Search */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex flex-wrap gap-1.5">
          {PARCEL_FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setStatusFilter(f)}
              className={`rounded border px-2.5 py-1 text-[11px] ${
                statusFilter === f
                  ? 'border-champagne bg-champagne/15 text-champagne'
                  : 'border-border-subtle text-zinc-muted'
              }`}
            >
              {f.replace(/_/g, ' ')}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-zinc-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search barcode, order #, tracking..."
            className="w-64 rounded border border-border-subtle bg-obsidian-surface py-1.5 pr-3 pl-8 text-xs text-pearl"
          />
        </div>
      </div>

      {error && (
        <div className="rounded border border-red-900/50 bg-red-950/30 p-3 text-xs text-red-300">
          {error}
        </div>
      )}

      {/* Parcels Table */}
      <div className="overflow-hidden rounded-lg border border-border-subtle bg-obsidian-surface print:hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border-subtle bg-obsidian-elevated text-zinc-muted uppercase">
              <tr>
                <th className="px-3 py-3">
                  <input
                    type="checkbox"
                    checked={parcels.length > 0 && selectedIds.length === parcels.length}
                    onChange={(e) =>
                      setSelectedIds(e.target.checked ? parcels.map((p) => p.id) : [])
                    }
                  />
                </th>
                <th className="px-4 py-3 font-medium">Order / Barcode</th>
                <th className="px-4 py-3 font-medium">Recipient</th>
                <th className="px-4 py-3 font-medium">Dispatch Status</th>
                <th className="px-4 py-3 font-medium">Courier &amp; Tracking</th>
                <th className="px-4 py-3 text-right font-medium">Slip / PDF</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {parcels.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-zinc-muted">
                    No parcels match this filter.
                  </td>
                </tr>
              ) : (
                parcels.map((p) => (
                  <tr key={p.id} className="hover:bg-obsidian-elevated/40">
                    <td className="px-3 py-3.5">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(p.id)}
                        onChange={() => toggleSelect(p.id)}
                      />
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-pearl">{p.orderNumber}</p>
                      <p className="font-mono text-[10px] text-champagne">
                        {p.parcelBarcode || p.shipment?.parcelCode || '—'}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-zinc-muted">
                      <p className="text-pearl">{p.shippingAddressJson?.fullName || p.customerEmail}</p>
                      <p className="text-[11px]">
                        {p.shippingAddressJson?.city} · {formatPKR(p.totalCents)}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <select
                        value={p.shipment?.status || 'AWAITING_PACKING'}
                        onChange={(e) =>
                          void updateParcel(p.id, { shipmentStatus: e.target.value })
                        }
                        className="rounded border border-border-subtle bg-charcoal px-2 py-1 text-[11px] text-pearl"
                      >
                        {PARCEL_FILTERS.filter((x) => x !== 'ALL').map((st) => (
                          <option key={st} value={st}>
                            {st.replace(/_/g, ' ')}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap gap-1.5">
                        <input
                          placeholder={p.shipment?.carrier || 'Carrier'}
                          value={carrierDraft[p.id] ?? ''}
                          onChange={(e) =>
                            setCarrierDraft((prev) => ({ ...prev, [p.id]: e.target.value }))
                          }
                          className="w-24 rounded border border-border-subtle bg-charcoal px-2 py-1 text-[11px] text-pearl"
                        />
                        <input
                          placeholder={p.shipment?.trackingNumber || 'Tracking #'}
                          value={trackingDraft[p.id] ?? ''}
                          onChange={(e) =>
                            setTrackingDraft((prev) => ({ ...prev, [p.id]: e.target.value }))
                          }
                          className="w-28 rounded border border-border-subtle bg-charcoal px-2 py-1 text-[11px] text-pearl"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            void updateParcel(p.id, {
                              carrier: carrierDraft[p.id] || p.shipment?.carrier || undefined,
                              trackingNumber:
                                trackingDraft[p.id] || p.shipment?.trackingNumber || undefined,
                              shipmentStatus: 'SHIPPED',
                            })
                          }
                          className="inline-flex items-center gap-1 rounded border border-border-subtle bg-obsidian-elevated px-2 py-1 text-[11px] text-champagne hover:border-champagne"
                        >
                          <PackageCheck className="h-3 w-3" />
                          Dispatch
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setActiveSlips([toSlipData(p)])}
                          className="inline-flex items-center gap-1 rounded border border-border-subtle px-2.5 py-1 text-[11px] text-pearl hover:border-champagne"
                        >
                          <Printer className="h-3 w-3" />
                          Slip
                        </button>
                        <button
                          type="button"
                          onClick={() => generateParcelPdf([toSlipData(p)], 'A4')}
                          className="inline-flex items-center gap-1 rounded border border-border-subtle px-2 py-1 text-[11px] text-champagne hover:border-champagne"
                          title="Download PDF"
                        >
                          <Download className="h-3 w-3" />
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

      {activeSlips && (
        <ParcelSlipModal slips={activeSlips} onClose={() => setActiveSlips(null)} />
      )}
    </div>
  );
}
