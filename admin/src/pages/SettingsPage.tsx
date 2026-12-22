import { Check, Lock } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { SingleImageUploader } from '../components/ui/ImageUploader';
import { adminApi, type AdminSettings } from '../services/api';

const DEFAULT_SETTINGS: AdminSettings = {
  storeName: 'ACONFLEX®',
  logoUrl: '',
  contactEmail: 'aconflexfashionapparel@gmail.com',
  contactPhone: '+92 316 1065939',
  whatsappNumber: '923161065939',
  storeAddress: '',
  returnAddress: '',
  businessHours: 'Mon–Sat · 10:00 AM – 8:00 PM PKT',
  deliveryChargeCents: 50000,
  freeShippingOverCents: 2500000,
  taxRatePercent: 0,
  defaultParcelLayout: 'A4',
  barcodeFormat: 'CODE128',
  codEnabled: true,
  bankTransferEnabled: true,
  bankDetails: '',
  shippingPolicyText: '',
  returnPolicyText: '',
  instagramUrl: '',
  pinterestUrl: '',
};

export default function SettingsPage() {
  const [settings, setSettings] = useState<AdminSettings>(DEFAULT_SETTINGS);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    adminApi
      .getSettings()
      .then((res) => setSettings({ ...DEFAULT_SETTINGS, ...res.settings }))
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : 'Unable to load settings')
      );
  }, []);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaved(false);
    setError(null);
    try {
      const res = await adminApi.updateSettings(settings);
      setSettings({ ...DEFAULT_SETTINGS, ...res.settings });
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings');
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    try {
      await adminApi.changeAdminPassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setPwMsg({ ok: true, text: 'Admin password updated successfully.' });
    } catch (err) {
      setPwMsg({
        ok: false,
        text: err instanceof Error ? err.message : 'Failed to update password',
      });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-pearl">Store &amp; Parcel Settings</h1>
        <p className="mt-1 text-xs text-zinc-muted">
          Configure brand logo, contact details, PKR delivery, parcel slip defaults, and admin security
        </p>
      </div>

      {error && (
        <div className="rounded border border-red-900/50 bg-red-950/30 p-3 text-xs text-red-300">
          {error}
        </div>
      )}

      <form
        onSubmit={(e) => void handleSave(e)}
        className="grid gap-5 rounded-lg border border-border-subtle bg-obsidian-surface p-6 md:grid-cols-2"
      >
        <div className="md:col-span-2">
          <SingleImageUploader
            label="Store Logo (Header & Parcel Slips)"
            value={settings.logoUrl}
            onChange={(url) => setSettings({ ...settings, logoUrl: url })}
            folder="logos"
            guidance="PNG/WebP transparent logo recommended"
          />
        </div>

        <div>
          <label className="block text-xs text-zinc-muted">Store Name</label>
          <input
            value={settings.storeName}
            onChange={(e) => setSettings({ ...settings, storeName: e.target.value })}
            className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-xs text-pearl"
          />
        </div>

        <div>
          <label className="block text-xs text-zinc-muted">Support Email</label>
          <input
            type="email"
            value={settings.contactEmail}
            onChange={(e) => setSettings({ ...settings, contactEmail: e.target.value })}
            className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-xs text-pearl"
          />
        </div>

        <div>
          <label className="block text-xs text-zinc-muted">Store Phone</label>
          <input
            value={settings.contactPhone}
            onChange={(e) => setSettings({ ...settings, contactPhone: e.target.value })}
            className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-xs text-pearl"
          />
        </div>

        <div>
          <label className="block text-xs text-zinc-muted">WhatsApp Support Number (92...)</label>
          <input
            value={settings.whatsappNumber}
            onChange={(e) => setSettings({ ...settings, whatsappNumber: e.target.value })}
            className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-xs text-pearl"
          />
        </div>

        <div>
          <label className="block text-xs text-zinc-muted">Store Sender Address (for Parcel Slips)</label>
          <input
            value={settings.storeAddress ?? ''}
            onChange={(e) => setSettings({ ...settings, storeAddress: e.target.value })}
            placeholder="Lahore Atelier, Pakistan"
            className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-xs text-pearl"
          />
        </div>

        <div>
          <label className="block text-xs text-zinc-muted">Return Address (for Parcel Slips)</label>
          <input
            value={settings.returnAddress ?? ''}
            onChange={(e) => setSettings({ ...settings, returnAddress: e.target.value })}
            placeholder="Same as store address"
            className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-xs text-pearl"
          />
        </div>

        <div>
          <label className="block text-xs text-zinc-muted">Delivery Charge (PKR)</label>
          <input
            type="number"
            value={Math.round(settings.deliveryChargeCents / 100)}
            onChange={(e) =>
              setSettings({ ...settings, deliveryChargeCents: Number(e.target.value) * 100 })
            }
            className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-xs text-pearl"
          />
        </div>

        <div>
          <label className="block text-xs text-zinc-muted">Free Shipping Over (PKR)</label>
          <input
            type="number"
            value={Math.round(settings.freeShippingOverCents / 100)}
            onChange={(e) =>
              setSettings({ ...settings, freeShippingOverCents: Number(e.target.value) * 100 })
            }
            className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-xs text-pearl"
          />
        </div>

        <div>
          <label className="block text-xs text-zinc-muted">Default Parcel Slip Layout</label>
          <select
            value={settings.defaultParcelLayout ?? 'A4'}
            onChange={(e) => setSettings({ ...settings, defaultParcelLayout: e.target.value })}
            className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-xs text-pearl"
          >
            <option value="A4">A4 Standard</option>
            <option value="THERMAL_4X6">Thermal 4×6 Label</option>
          </select>
        </div>

        <div>
          <label className="block text-xs text-zinc-muted">Tax Rate (%)</label>
          <input
            type="number"
            min={0}
            max={50}
            value={settings.taxRatePercent ?? 0}
            onChange={(e) => setSettings({ ...settings, taxRatePercent: Number(e.target.value) || 0 })}
            className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-xs text-pearl"
          />
        </div>

        <div className="flex items-center gap-6 md:col-span-2">
          <label className="flex items-center gap-2 text-xs text-pearl">
            <input
              type="checkbox"
              checked={settings.codEnabled}
              onChange={(e) => setSettings({ ...settings, codEnabled: e.target.checked })}
            />
            Cash on Delivery (COD) Enabled
          </label>
          <label className="flex items-center gap-2 text-xs text-pearl">
            <input
              type="checkbox"
              checked={settings.bankTransferEnabled}
              onChange={(e) => setSettings({ ...settings, bankTransferEnabled: e.target.checked })}
            />
            Bank Transfer Enabled
          </label>
        </div>

        <div className="flex items-center gap-4 md:col-span-2">
          <button
            type="submit"
            className="rounded bg-champagne px-5 py-2 text-xs font-semibold text-charcoal"
          >
            Save Store Settings
          </button>
          {saved && (
            <span className="inline-flex items-center gap-1.5 text-xs text-emerald-400">
              <Check className="h-3.5 w-3.5" />
              Settings saved to MySQL
            </span>
          )}
        </div>
      </form>

      {/* Admin Security */}
      <form
        onSubmit={(e) => void handleChangePassword(e)}
        className="grid gap-4 rounded-lg border border-border-subtle bg-obsidian-surface p-6 md:grid-cols-3"
      >
        <div className="md:col-span-3 flex items-center gap-2">
          <Lock className="h-4 w-4 text-champagne" />
          <h2 className="text-sm font-semibold text-pearl">Admin Security · Change Password</h2>
        </div>

        <div>
          <label className="block text-xs text-zinc-muted">Current Password</label>
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-xs text-pearl"
          />
        </div>
        <div>
          <label className="block text-xs text-zinc-muted">New Password (8+ chars, Upper/Lower/Num)</label>
          <input
            type="password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-xs text-pearl"
          />
        </div>
        <div className="flex items-end">
          <button
            type="submit"
            className="w-full rounded border border-champagne bg-charcoal px-4 py-2 text-xs font-medium text-champagne hover:bg-champagne hover:text-charcoal"
          >
            Update Password
          </button>
        </div>

        {pwMsg && (
          <p className={`md:col-span-3 text-xs ${pwMsg.ok ? 'text-emerald-400' : 'text-red-400'}`}>
            {pwMsg.text}
          </p>
        )}
      </form>
    </div>
  );
}
