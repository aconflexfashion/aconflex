import { Check, Copy, Gift, Pencil, Plus, Power, Receipt, Sparkles, Trash2, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { adminApi, type AdminCoupon, type AdminGiftCard } from '../services/api';
import { formatPKR } from '../utils/currency';

const COUPON_PRESETS: {
  label: string;
  code: string;
  type: 'PERCENTAGE' | 'FIXED_AMOUNT' | 'FREE_SHIPPING';
  value: string;
}[] = [
  { label: 'Welcome 10% OFF', code: 'ACONFLEX10', type: 'PERCENTAGE', value: '10' },
  { label: 'Seasonal 20% OFF', code: 'SEASON20', type: 'PERCENTAGE', value: '20' },
  { label: 'Flat PKR 1,500 OFF', code: 'LUXURY1500', type: 'FIXED_AMOUNT', value: '1500' },
  { label: 'Free Delivery', code: 'FREESHIP', type: 'FREE_SHIPPING', value: '0' },
];

const GIFT_PRESETS = [10000, 25000, 50000, 100000];

export default function PromotionsPage() {
  const [tab, setTab] = useState<'COUPONS' | 'GIFT_CARDS'>('COUPONS');
  const [error, setError] = useState<string | null>(null);

  // Coupons State
  const [coupons, setCoupons] = useState<AdminCoupon[]>([]);
  const [editingCouponId, setEditingCouponId] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<'PERCENTAGE' | 'FIXED_AMOUNT' | 'FREE_SHIPPING'>('PERCENTAGE');
  const [value, setValue] = useState('10');
  const [minOrderPkr, setMinOrderPkr] = useState('');
  const [maxDiscountPkr, setMaxDiscountPkr] = useState('');
  const [usageLimit, setUsageLimit] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Gift Cards State
  const [cards, setCards] = useState<AdminGiftCard[]>([]);
  const [amountPkr, setAmountPkr] = useState('25000');
  const [recipientName, setRecipientName] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [gcMessage, setGcMessage] = useState('');
  const [gcExpiresAt, setGcExpiresAt] = useState('');
  const [historyCard, setHistoryCard] = useState<AdminGiftCard | null>(null);

  const loadAll = async () => {
    try {
      const [cRes, gRes] = await Promise.all([adminApi.getCoupons(), adminApi.getGiftCards()]);
      setCoupons(cRes.coupons);
      setCards(gRes.giftCards);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load promotions');
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const resetCouponForm = () => {
    setEditingCouponId(null);
    setCode('');
    setDescription('');
    setType('PERCENTAGE');
    setValue('10');
    setMinOrderPkr('');
    setMaxDiscountPkr('');
    setUsageLimit('');
    setStartsAt('');
    setEndsAt('');
  };

  const startEditCoupon = (c: AdminCoupon) => {
    setEditingCouponId(c.id);
    setCode(c.code);
    setDescription(c.description || '');
    setType(c.type);
    setValue(c.type === 'FIXED_AMOUNT' ? String(Math.round(c.value / 100)) : String(c.value));
    setMinOrderPkr(c.minOrderCents ? String(Math.round(c.minOrderCents / 100)) : '');
    setMaxDiscountPkr(c.maxDiscountCents ? String(Math.round(c.maxDiscountCents / 100)) : '');
    setUsageLimit(c.usageLimit ? String(c.usageLimit) : '');
    setStartsAt(c.startsAt ? c.startsAt.slice(0, 10) : '');
    setEndsAt(c.endsAt ? c.endsAt.slice(0, 10) : '');
  };

  const handleSaveCoupon = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const payload = {
      code: code.trim().toUpperCase(),
      description: description.trim() || undefined,
      type,
      value: type === 'FIXED_AMOUNT' ? Math.round(Number(value) * 100) : Number(value) || 0,
      minOrderCents: minOrderPkr ? Math.round(Number(minOrderPkr) * 100) : null,
      maxDiscountCents: maxDiscountPkr ? Math.round(Number(maxDiscountPkr) * 100) : null,
      usageLimit: usageLimit ? Number(usageLimit) : null,
      startsAt: startsAt ? new Date(startsAt).toISOString() : null,
      endsAt: endsAt ? new Date(endsAt).toISOString() : null,
      isActive: true,
    };

    try {
      if (editingCouponId) {
        await adminApi.updateCoupon(editingCouponId, payload);
      } else {
        await adminApi.createCoupon(payload);
      }
      resetCouponForm();
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save coupon');
    }
  };

  const handleDeleteCoupon = async (c: AdminCoupon) => {
    if (!window.confirm(`Delete coupon "${c.code}"?`)) return;
    await adminApi.deleteCoupon(c.id);
    await loadAll();
  };

  const handleCreateGiftCard = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await adminApi.createGiftCard({
        amountPkr: Number(amountPkr) || 25000,
        recipientName: recipientName.trim() || undefined,
        recipientEmail: recipientEmail.trim() || undefined,
        message: gcMessage.trim() || undefined,
        expiresAt: gcExpiresAt ? new Date(gcExpiresAt).toISOString() : null,
      });
      setRecipientName('');
      setRecipientEmail('');
      setGcMessage('');
      setGcExpiresAt('');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to issue gift card');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-pearl">Promotions &amp; Offers</h1>
          <p className="mt-1 text-xs text-zinc-muted">
            Manage checkout coupons, promotional discounts, and digital gift cards in one place
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('COUPONS')}
            className={`inline-flex items-center gap-1.5 rounded border px-3.5 py-2 text-xs font-medium ${
              tab === 'COUPONS'
                ? 'border-champagne bg-champagne/15 text-champagne'
                : 'border-border-subtle text-zinc-muted hover:text-pearl'
            }`}
          >
            <Receipt className="h-3.5 w-3.5" />
            Coupons &amp; Discounts ({coupons.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('GIFT_CARDS')}
            className={`inline-flex items-center gap-1.5 rounded border px-3.5 py-2 text-xs font-medium ${
              tab === 'GIFT_CARDS'
                ? 'border-champagne bg-champagne/15 text-champagne'
                : 'border-border-subtle text-zinc-muted hover:text-pearl'
            }`}
          >
            <Gift className="h-3.5 w-3.5" />
            Gift Cards ({cards.length})
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded border border-red-900/50 bg-red-950/30 p-3 text-xs text-red-300">
          {error}
        </div>
      )}

      {tab === 'COUPONS' && (
        <div className="space-y-6">
          <div className="rounded-lg border border-border-subtle bg-obsidian-surface p-4">
            <p className="mb-2.5 flex items-center gap-1.5 text-[11px] font-medium text-champagne uppercase">
              <Sparkles className="h-3.5 w-3.5" /> 1-Click Presets
            </p>
            <div className="flex flex-wrap gap-2">
              {COUPON_PRESETS.map((tpl) => (
                <button
                  key={tpl.code}
                  type="button"
                  onClick={() => {
                    setEditingCouponId(null);
                    setCode(tpl.code);
                    setType(tpl.type);
                    setValue(tpl.value);
                  }}
                  className="rounded border border-border-subtle bg-charcoal px-3 py-1.5 text-xs text-pearl hover:border-champagne hover:text-champagne"
                >
                  {tpl.label} ({tpl.code})
                </button>
              ))}
            </div>
          </div>

          <form
            onSubmit={(e) => void handleSaveCoupon(e)}
            className="grid gap-4 rounded-lg border border-border-subtle bg-obsidian-surface p-5 text-xs md:grid-cols-4"
          >
            <div>
              <label className="mb-1 block text-[11px] text-zinc-muted">Coupon Code *</label>
              <input
                required
                placeholder="e.g. ACONFLEX10"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                className="w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl uppercase"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-zinc-muted">Discount Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as typeof type)}
                className="w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
              >
                <option value="PERCENTAGE">Percentage (%)</option>
                <option value="FIXED_AMOUNT">Fixed PKR Off</option>
                <option value="FREE_SHIPPING">Free Delivery</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-zinc-muted">
                {type === 'PERCENTAGE' ? 'Discount %' : type === 'FIXED_AMOUNT' ? 'Amount (PKR)' : 'Value (0)'}
              </label>
              <input
                type="number"
                min="0"
                disabled={type === 'FREE_SHIPPING'}
                value={type === 'FREE_SHIPPING' ? '0' : value}
                onChange={(e) => setValue(e.target.value)}
                className="w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl disabled:opacity-50"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-zinc-muted">Min Order (PKR)</label>
              <input
                type="number"
                min="0"
                placeholder="Optional"
                value={minOrderPkr}
                onChange={(e) => setMinOrderPkr(e.target.value)}
                className="w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-zinc-muted">Max Discount (PKR)</label>
              <input
                type="number"
                min="0"
                placeholder="Optional"
                value={maxDiscountPkr}
                onChange={(e) => setMaxDiscountPkr(e.target.value)}
                className="w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-zinc-muted">Usage Limit</label>
              <input
                type="number"
                min="1"
                placeholder="Unlimited"
                value={usageLimit}
                onChange={(e) => setUsageLimit(e.target.value)}
                className="w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-zinc-muted">Start Date</label>
              <input
                type="date"
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
                className="w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-zinc-muted">Expiry Date</label>
              <input
                type="date"
                value={endsAt}
                onChange={(e) => setEndsAt(e.target.value)}
                className="w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
              />
            </div>
            <div className="md:col-span-3">
              <input
                placeholder="Description / Note (optional)"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded bg-champagne px-4 py-2 font-semibold text-charcoal"
              >
                <Plus className="h-3.5 w-3.5" />
                {editingCouponId ? 'Update Coupon' : 'Create Coupon'}
              </button>
              {editingCouponId && (
                <button
                  type="button"
                  onClick={resetCouponForm}
                  className="rounded border border-border-subtle px-3 py-2 text-zinc-muted"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="overflow-hidden rounded-lg border border-border-subtle bg-obsidian-surface">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border-subtle bg-obsidian-elevated text-zinc-muted uppercase">
                  <tr>
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Discount</th>
                    <th className="px-4 py-3">Rules / Expiry</th>
                    <th className="px-4 py-3">Uses</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {coupons.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-6 text-center text-zinc-muted">
                        No coupons created yet.
                      </td>
                    </tr>
                  ) : (
                    coupons.map((c) => (
                      <tr key={c.id} className="hover:bg-obsidian-elevated/40">
                        <td className="px-4 py-3.5 font-mono font-semibold text-champagne">
                          <span className="inline-flex items-center gap-2">
                            {c.code}
                            <button
                              type="button"
                              onClick={() => {
                                void navigator.clipboard?.writeText(c.code);
                                setCopiedCode(c.code);
                                window.setTimeout(() => setCopiedCode(null), 1500);
                              }}
                              className="text-zinc-muted hover:text-champagne"
                            >
                              {copiedCode === c.code ? (
                                <Check className="h-3.5 w-3.5 text-emerald-400" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-pearl">
                          {c.type === 'PERCENTAGE'
                            ? `${c.value}% OFF`
                            : c.type === 'FIXED_AMOUNT'
                              ? `${formatPKR(c.value)} OFF`
                              : 'Free Delivery'}
                        </td>
                        <td className="px-4 py-3.5 text-[11px] text-zinc-muted">
                          {c.minOrderCents ? `Min ${formatPKR(c.minOrderCents)} · ` : ''}
                          {c.endsAt ? `Exp ${new Date(c.endsAt).toLocaleDateString()}` : 'No expiry'}
                        </td>
                        <td className="px-4 py-3.5 text-zinc-muted">
                          {c.usageCount}
                          {c.usageLimit ? ` / ${c.usageLimit}` : ''}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                void adminApi.toggleCoupon(c.id, !c.isActive).then(loadAll)
                              }
                              className={`rounded border px-2 py-1 text-[10px] uppercase ${
                                c.isActive
                                  ? 'border-emerald-700/50 bg-emerald-950/30 text-emerald-300'
                                  : 'border-border-subtle text-zinc-muted'
                              }`}
                            >
                              {c.isActive ? 'Active' : 'Paused'}
                            </button>
                            <button
                              type="button"
                              onClick={() => startEditCoupon(c)}
                              title="Edit"
                              className="rounded border border-border-subtle p-1 text-zinc-muted hover:text-champagne"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteCoupon(c)}
                              title="Delete"
                              className="rounded border border-red-900/50 p-1 text-red-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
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
        </div>
      )}

      {tab === 'GIFT_CARDS' && (
        <div className="space-y-6">
          <form
            onSubmit={(e) => void handleCreateGiftCard(e)}
            className="grid gap-4 rounded-lg border border-border-subtle bg-obsidian-surface p-5 text-xs md:grid-cols-5"
          >
            <div>
              <label className="block text-[11px] text-zinc-muted uppercase">Amount (PKR)</label>
              <input
                type="number"
                min={500}
                value={amountPkr}
                onChange={(e) => setAmountPkr(e.target.value)}
                className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
              />
              <div className="mt-1.5 flex flex-wrap gap-1">
                {GIFT_PRESETS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setAmountPkr(String(p))}
                    className="rounded border border-border-subtle px-1.5 py-0.5 text-[10px] text-zinc-muted hover:border-champagne hover:text-champagne"
                  >
                    {p / 1000}k
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-[11px] text-zinc-muted uppercase">Recipient Name</label>
              <input
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="Optional"
                className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
              />
            </div>
            <div>
              <label className="block text-[11px] text-zinc-muted uppercase">Recipient Email</label>
              <input
                type="email"
                value={recipientEmail}
                onChange={(e) => setRecipientEmail(e.target.value)}
                placeholder="Optional"
                className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
              />
            </div>
            <div>
              <label className="block text-[11px] text-zinc-muted uppercase">Expiry Date</label>
              <input
                type="date"
                value={gcExpiresAt}
                onChange={(e) => setGcExpiresAt(e.target.value)}
                className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
              />
            </div>
            <div className="flex flex-col justify-between">
              <div>
                <label className="block text-[11px] text-zinc-muted uppercase">Personal Note</label>
                <input
                  value={gcMessage}
                  onChange={(e) => setGcMessage(e.target.value)}
                  placeholder="Optional note"
                  className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
                />
              </div>
              <button
                type="submit"
                className="mt-2 inline-flex items-center justify-center gap-1.5 rounded bg-champagne px-4 py-2 font-semibold text-charcoal"
              >
                <Plus className="h-3.5 w-3.5" />
                Issue Gift Card
              </button>
            </div>
          </form>

          <div className="overflow-hidden rounded-lg border border-border-subtle bg-obsidian-surface">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border-subtle bg-obsidian-elevated text-zinc-muted uppercase">
                  <tr>
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Recipient</th>
                    <th className="px-4 py-3">Initial</th>
                    <th className="px-4 py-3">Current Balance</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {cards.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-8 text-center text-zinc-muted">
                        No gift cards issued yet.
                      </td>
                    </tr>
                  ) : (
                    cards.map((c) => (
                      <tr key={c.id} className="hover:bg-obsidian-elevated/40">
                        <td className="px-4 py-3.5 font-mono font-semibold text-champagne">
                          {c.code}
                        </td>
                        <td className="px-4 py-3.5 text-zinc-muted">
                          <p className="text-pearl">{c.recipientName || 'Bearer'}</p>
                          <p className="text-[11px]">{c.recipientEmail || '—'}</p>
                        </td>
                        <td className="px-4 py-3.5 text-zinc-muted">
                          {formatPKR(c.initialBalanceCents)}
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-pearl">
                          {formatPKR(c.currentBalanceCents)}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`rounded px-2 py-0.5 text-[10px] ${
                              c.isActive
                                ? 'bg-emerald-950/60 text-emerald-300'
                                : 'bg-zinc-800 text-zinc-400'
                            }`}
                          >
                            {c.isActive ? 'ACTIVE' : 'DISABLED'}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setHistoryCard(c)}
                              className="rounded border border-border-subtle px-2.5 py-1 text-[11px] text-champagne hover:border-champagne"
                            >
                              History ({c.transactions.length})
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void adminApi
                                  .updateGiftCard(c.id, { isActive: !c.isActive })
                                  .then(loadAll)
                              }
                              className="inline-flex items-center gap-1 rounded border border-border-subtle px-2.5 py-1 text-[11px] text-pearl hover:border-champagne"
                            >
                              <Power className="h-3 w-3" />
                              {c.isActive ? 'Disable' : 'Activate'}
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

          {historyCard && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
              <div className="w-full max-w-lg rounded-lg border border-border-subtle bg-obsidian-surface p-5 text-xs text-pearl shadow-2xl">
                <div className="flex items-center justify-between border-b border-border-subtle pb-3">
                  <div>
                    <h3 className="font-mono text-sm font-semibold text-champagne">
                      {historyCard.code}
                    </h3>
                    <p className="text-[11px] text-zinc-muted">
                      Remaining Balance: {formatPKR(historyCard.currentBalanceCents)}
                    </p>
                  </div>
                  <button type="button" onClick={() => setHistoryCard(null)}>
                    <X className="h-4 w-4 text-zinc-muted" />
                  </button>
                </div>
                <div className="mt-4 max-h-64 space-y-2 overflow-y-auto">
                  {historyCard.transactions.map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between rounded border border-border-subtle bg-charcoal p-2.5"
                    >
                      <div>
                        <p className="font-medium text-pearl">{t.type}</p>
                        <p className="text-[10px] text-zinc-muted">{t.note || 'Transaction'}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-champagne">{formatPKR(t.amountCents)}</p>
                        <p className="text-[10px] text-zinc-muted">
                          Bal: {formatPKR(t.balanceAfterCents)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
