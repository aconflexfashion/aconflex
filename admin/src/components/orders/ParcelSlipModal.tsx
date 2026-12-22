import JsBarcode from 'jsbarcode';
import { jsPDF } from 'jspdf';
import { Download, Printer, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { formatPKR } from '../../utils/currency';

export interface ParcelSlipItem {
  name: string;
  sku: string;
  size: string;
  color: string;
  quantity: number;
}

export interface ParcelSlipData {
  orderNumber: string;
  barcode: string;
  dateLabel: string;
  customerName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postalCode?: string;
  paymentMethod: string;
  paymentStatus?: string;
  codAmountPkr: number;
  totalPayablePkr?: number;
  itemsSummary: string;
  items?: ParcelSlipItem[];
  notes?: string;
  senderAddress?: string;
  returnAddress?: string;
}

function BarcodeSvg({ value }: { value: string }) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current || !value) return;
    try {
      JsBarcode(svgRef.current, value, {
        format: 'CODE128',
        lineColor: '#000000',
        width: 1.6,
        height: 44,
        displayValue: true,
        fontSize: 11,
        margin: 4,
      });
    } catch {
      // Fallback if value has unsupported characters
    }
  }, [value]);

  return <svg ref={svgRef} className="max-w-full" />;
}

function renderBarcodeDataUrl(value: string): string | null {
  try {
    const canvas = document.createElement('canvas');
    JsBarcode(canvas, value, {
      format: 'CODE128',
      lineColor: '#000000',
      width: 2,
      height: 55,
      displayValue: true,
      fontSize: 12,
      margin: 6,
    });
    return canvas.toDataURL('image/png');
  } catch {
    return null;
  }
}

export function generateParcelPdf(slips: ParcelSlipData[], layout: 'A4' | 'THERMAL_4X6' = 'A4') {
  const isThermal = layout === 'THERMAL_4X6';
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: isThermal ? [102, 152] : 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = isThermal ? 6 : 14;
  const contentWidth = pageWidth - margin * 2;

  slips.forEach((slip, idx) => {
    if (idx > 0) doc.addPage();
    let y = margin + 4;

    // Header
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(isThermal ? 13 : 17);
    doc.text('ACONFLEX®', margin, y);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(isThermal ? 7 : 9);
    doc.text('FASHION & APPAREL · PARCEL SLIP', margin, y + 4.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(isThermal ? 8 : 10);
    doc.text(slip.paymentMethod, pageWidth - margin, y, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(isThermal ? 7 : 8.5);
    doc.text(`Date: ${slip.dateLabel}`, pageWidth - margin, y + 4.5, { align: 'right' });

    y += 8;
    doc.setLineWidth(0.5);
    doc.line(margin, y, pageWidth - margin, y);
    y += 5;

    // Order & Barcode
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(isThermal ? 8.5 : 10);
    doc.text(`Order #: ${slip.orderNumber}`, margin, y);
    doc.text(`City: ${(slip.city || 'Pakistan').toUpperCase()}`, pageWidth - margin, y, { align: 'right' });
    y += 3;

    const barcodeImg = renderBarcodeDataUrl(slip.barcode || slip.orderNumber);
    if (barcodeImg) {
      const bWidth = isThermal ? 72 : 90;
      const bHeight = isThermal ? 16 : 20;
      doc.addImage(barcodeImg, 'PNG', margin, y, bWidth, bHeight);
      y += bHeight + 3;
    } else {
      y += 6;
    }

    doc.setLineWidth(0.3);
    doc.line(margin, y, pageWidth - margin, y);
    y += 5;

    // Recipient
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(isThermal ? 7.5 : 9);
    doc.text('DELIVER TO (RECIPIENT):', margin, y);
    y += 4;
    doc.setFontSize(isThermal ? 9.5 : 11);
    doc.text(slip.customerName || 'Valued Client', margin, y);
    y += 4.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(isThermal ? 8 : 9.5);
    doc.text(`Phone: ${slip.phone || '—'}`, margin, y);
    y += 4;
    const addrLines = doc.splitTextToSize(
      `${slip.address || ''}${slip.city ? `, ${slip.city}` : ''}${slip.postalCode ? ` (${slip.postalCode})` : ''}`,
      contentWidth
    ) as string[];
    doc.text(addrLines, margin, y);
    y += addrLines.length * 4 + 2;

    // Sender
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(isThermal ? 7.5 : 8.5);
    doc.text('FROM: ACONFLEX® Fashion & Apparel', margin, y);
    y += 3.8;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(isThermal ? 7 : 8);
    doc.text('Support: +92 316 1065939 | +92 316 3249700 · aconflexfashionapparel@gmail.com', margin, y);
    y += 4;
    if (slip.returnAddress) {
      doc.text(`Return Address: ${slip.returnAddress}`, margin, y);
      y += 4;
    }

    doc.line(margin, y, pageWidth - margin, y);
    y += 5;

    // Items
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(isThermal ? 7.5 : 9);
    doc.text('ORDER ITEMS:', margin, y);
    y += 4;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(isThermal ? 7.5 : 9);
    const itemsText =
      slip.items && slip.items.length > 0
        ? slip.items.map((i) => `• ${i.name} [${i.sku}] (${i.size}/${i.color}) × ${i.quantity}`).join('\n')
        : slip.itemsSummary;
    const itemLines = doc.splitTextToSize(itemsText || 'ACONFLEX® Apparel Order', contentWidth) as string[];
    doc.text(itemLines, margin, y);
    y += itemLines.length * 4 + 3;

    if (slip.notes) {
      doc.setFontSize(isThermal ? 7 : 8);
      const noteLines = doc.splitTextToSize(`Delivery Note: ${slip.notes}`, contentWidth) as string[];
      doc.text(noteLines, margin, y);
      y += noteLines.length * 3.8 + 2;
    }

    doc.line(margin, y, pageWidth - margin, y);
    y += 6;

    // COD Box
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(isThermal ? 8 : 10);
    doc.text('AMOUNT TO COLLECT:', margin, y);
    doc.setFontSize(isThermal ? 13 : 16);
    const amountLabel = slip.paymentMethod.includes('PAID')
      ? 'PKR 0 (PREPAID)'
      : formatPKR(slip.codAmountPkr * 100);
    doc.text(amountLabel, pageWidth - margin, y + 1, { align: 'right' });

    y += 7;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(isThermal ? 6.5 : 7.5);
    doc.text(
      'Returns/Exchanges: Unworn garments with original tags accepted within 14 days.',
      margin,
      y
    );
  });

  const filename =
    slips.length === 1
      ? `aconflex-parcel-${slips[0]!.orderNumber}.pdf`
      : `aconflex-parcels-bulk-${Date.now()}.pdf`;
  doc.save(filename);
}

interface ParcelSlipModalProps {
  slip?: ParcelSlipData;
  slips?: ParcelSlipData[];
  onClose: () => void;
}

export function ParcelSlipModal({ slip, slips, onClose }: ParcelSlipModalProps) {
  const initialList = slips && slips.length > 0 ? slips : slip ? [slip] : [];
  const [draft, setDraft] = useState<ParcelSlipData | null>(initialList[0] ?? null);
  const [layout, setLayout] = useState<'A4' | 'THERMAL_4X6'>('A4');
  const isBulk = initialList.length > 1;

  if (!draft) return null;

  const listToRender = isBulk ? initialList : [draft];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/75 p-4 print:static print:bg-white print:p-0">
      <div className="mx-auto w-full max-w-3xl rounded-lg border border-border-subtle bg-obsidian-surface p-5 text-pearl shadow-2xl print:max-w-none print:border-0 print:bg-white print:p-0 print:text-black print:shadow-none">
        {/* Controls */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-3 print:hidden">
          <div>
            <h2 className="text-sm font-semibold text-pearl">
              {isBulk
                ? `Bulk Parcel Slips (${listToRender.length} Orders)`
                : `ACONFLEX® Parcel Slip · ${draft.orderNumber}`}
            </h2>
            <p className="text-[11px] text-zinc-muted">
              Code 128 Barcode · Print A4 / Thermal 4×6 or Download PDF
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={layout}
              onChange={(e) => setLayout(e.target.value as 'A4' | 'THERMAL_4X6')}
              className="rounded border border-border-subtle bg-charcoal px-2.5 py-1.5 text-xs text-pearl"
            >
              <option value="A4">A4 Standard</option>
              <option value="THERMAL_4X6">Thermal 4×6</option>
            </select>
            <button
              type="button"
              onClick={() => generateParcelPdf(listToRender, layout)}
              className="inline-flex items-center gap-1.5 rounded border border-champagne bg-charcoal px-3 py-1.5 text-xs font-medium text-champagne hover:bg-champagne hover:text-charcoal"
            >
              <Download className="h-3.5 w-3.5" />
              Download PDF
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded bg-champagne px-3.5 py-1.5 text-xs font-medium text-charcoal hover:opacity-90"
            >
              <Printer className="h-3.5 w-3.5" />
              Print
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close slip"
              className="rounded border border-border-subtle p-1.5 text-zinc-muted hover:text-pearl"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Single-slip quick edit */}
        {!isBulk && (
          <div className="mb-5 grid gap-3 rounded border border-border-subtle bg-charcoal p-3.5 text-xs sm:grid-cols-3 print:hidden">
            <div>
              <label className="block text-[10px] text-zinc-muted uppercase">COD Amount (PKR)</label>
              <input
                type="number"
                value={draft.codAmountPkr}
                onChange={(e) => setDraft({ ...draft, codAmountPkr: Number(e.target.value) || 0 })}
                className="mt-1 w-full rounded border border-border-subtle bg-obsidian-surface px-2.5 py-1.5 text-xs text-pearl"
              />
            </div>
            <div>
              <label className="block text-[10px] text-zinc-muted uppercase">Payment Type</label>
              <select
                value={draft.paymentMethod}
                onChange={(e) => setDraft({ ...draft, paymentMethod: e.target.value })}
                className="mt-1 w-full rounded border border-border-subtle bg-obsidian-surface px-2.5 py-1.5 text-xs text-pearl"
              >
                <option value="CASH ON DELIVERY (COD)">CASH ON DELIVERY (COD)</option>
                <option value="PAID / PREPAID">PAID / PREPAID</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] text-zinc-muted uppercase">City</label>
              <input
                value={draft.city}
                onChange={(e) => setDraft({ ...draft, city: e.target.value })}
                className="mt-1 w-full rounded border border-border-subtle bg-obsidian-surface px-2.5 py-1.5 text-xs text-pearl"
              />
            </div>
          </div>
        )}

        {/* Printable Slips */}
        <div className="space-y-6">
          {listToRender.map((item, idx) => (
            <div
              key={`${item.orderNumber}-${idx}`}
              className={`mx-auto border-2 border-black bg-white p-6 text-black break-after-page ${
                layout === 'THERMAL_4X6' ? 'max-w-sm' : 'max-w-xl'
              }`}
            >
              <div className="flex items-center justify-between border-b-2 border-black pb-3">
                <div className="flex items-center gap-3">
                  <img
                    src={`${import.meta.env.BASE_URL}aconflex-logo.png`}
                    alt="ACONFLEX®"
                    className="h-10 w-auto object-contain"
                  />
                  <div>
                    <p className="text-sm font-bold tracking-[0.18em] uppercase">ACONFLEX®</p>
                    <p className="text-[10px] tracking-wider text-neutral-600 uppercase">
                      Parcel Dispatch Slip
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="inline-block border-2 border-black bg-black px-2.5 py-1 text-[10px] font-bold tracking-widest text-white uppercase">
                    {item.paymentMethod}
                  </span>
                  <p className="mt-1 text-[10px] text-neutral-700">Date: {item.dateLabel}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-black py-2.5 text-xs">
                <div>
                  <p className="text-[9px] font-bold tracking-wider text-neutral-500 uppercase">
                    Order Reference
                  </p>
                  <p className="font-mono text-sm font-bold">{item.orderNumber}</p>
                </div>
                <div className="max-w-[230px]">
                  <BarcodeSvg value={item.barcode || item.orderNumber} />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 border-b-2 border-black py-3.5 sm:grid-cols-2">
                <div className="border-neutral-300 pr-2 sm:border-r">
                  <p className="text-[10px] font-bold tracking-widest text-neutral-500 uppercase">
                    DELIVER TO (RECIPIENT):
                  </p>
                  <p className="mt-1 text-sm font-bold">{item.customerName}</p>
                  <p className="text-xs font-semibold">Phone: {item.phone || '—'}</p>
                  <p className="mt-1 text-xs leading-snug text-neutral-800">
                    {item.address || 'Address on file'}
                    {item.city ? `, ${item.city}` : ''}
                    {item.postalCode ? ` (${item.postalCode})` : ''}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold tracking-widest text-neutral-500 uppercase">
                    SENDER (FROM):
                  </p>
                  <p className="mt-1 text-sm font-bold">ACONFLEX® Fashion &amp; Apparel</p>
                  <p className="text-xs">Phone: +92 316 1065939 / +92 316 3249700</p>
                  <p className="text-xs">Email: aconflexfashionapparel@gmail.com</p>
                  {item.returnAddress && (
                    <p className="mt-1 text-[11px] text-neutral-700">
                      Return: {item.returnAddress}
                    </p>
                  )}
                </div>
              </div>

              <div className="border-b-2 border-black py-3">
                <p className="text-[10px] font-bold tracking-widest text-neutral-500 uppercase">
                  PARCEL CONTENTS ({item.items?.reduce((s, i) => s + i.quantity, 0) ?? 1} ITEMS):
                </p>
                {item.items && item.items.length > 0 ? (
                  <ul className="mt-1.5 space-y-1 text-xs">
                    {item.items.map((it, i) => (
                      <li key={i} className="flex justify-between gap-2">
                        <span>
                          {it.name} <span className="text-neutral-600">[{it.sku}]</span> ({it.size} / {it.color})
                        </span>
                        <span className="font-bold">×{it.quantity}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1 text-xs font-medium">{item.itemsSummary}</p>
                )}
                {item.notes && (
                  <p className="mt-2 text-[11px] italic text-neutral-700">
                    Note: {item.notes}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between pt-3">
                <div>
                  <p className="text-[10px] font-bold tracking-wider text-neutral-600 uppercase">
                    PAYABLE ON DELIVERY:
                  </p>
                  <p className="text-2xl font-extrabold tracking-tight">
                    {item.paymentMethod.includes('PAID')
                      ? 'PKR 0 (PREPAID)'
                      : formatPKR(item.codAmountPkr * 100)}
                  </p>
                </div>
                <p className="max-w-[200px] text-right text-[10px] text-neutral-600">
                  Unworn items with original tags may be exchanged/returned within 14 days.
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
