import { Check, DollarSign, Eye, MousePointerClick, Save, TrendingUp } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { StatCard } from '../components/ui/StatCard';
import {
  adminApi,
  type AdminProduct,
  type AdminRecommendationAnalytics,
  type AdminRecommendationConfig,
} from '../services/api';
import { formatPKR } from '../utils/currency';

export default function RecommendationsPage() {
  const [config, setConfig] = useState<AdminRecommendationConfig | null>(null);
  const [analytics, setAnalytics] = useState<AdminRecommendationAnalytics | null>(null);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      const [recRes, prodRes] = await Promise.all([
        adminApi.getRecommendationSettings(),
        adminApi.getProducts('ALL'),
      ]);
      setConfig(recRes.config);
      setAnalytics(recRes.analytics);
      setProducts(prodRes.products);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load recommendation settings');
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!config) return;
    setSaved(false);
    setError(null);
    try {
      const res = await adminApi.updateRecommendationSettings(config);
      setConfig(res.config);
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings');
    }
  };

  const toggleProductList = (field: 'featuredProductIdsJson' | 'excludedProductIdsJson', id: string) => {
    if (!config) return;
    const current = Array.isArray(config[field]) ? config[field]! : [];
    const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
    setConfig({ ...config, [field]: next });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-pearl">Smart Recommendation Engine</h1>
        <p className="mt-1 text-xs text-zinc-muted">
          Configure personalized storefront sections, featured/excluded items, and monitor CTR &amp; sales
        </p>
      </div>

      {error && (
        <div className="rounded border border-red-900/50 bg-red-950/30 p-3 text-xs text-red-300">
          {error}
        </div>
      )}

      {analytics && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Impressions" value={String(analytics.impressions)} icon={Eye} />
          <StatCard
            label="Clicks (CTR)"
            value={`${analytics.clicks} (${analytics.ctrPercent}%)`}
            icon={MousePointerClick}
          />
          <StatCard
            label="Conversions"
            value={`${analytics.conversions} (${analytics.conversionRatePercent}%)`}
            icon={TrendingUp}
          />
          <StatCard
            label="Recommendation Revenue"
            value={formatPKR(analytics.revenueCents)}
            icon={DollarSign}
          />
        </div>
      )}

      {config && (
        <form
          onSubmit={(e) => void handleSave(e)}
          className="space-y-6 rounded-lg border border-border-subtle bg-obsidian-surface p-6 text-xs"
        >
          <div className="flex items-center justify-between border-b border-border-subtle pb-4">
            <div>
              <h2 className="text-sm font-semibold text-pearl">Master Recommendation Control</h2>
              <p className="text-[11px] text-zinc-muted">
                Immediately controls storefront personalization and product detail carousels
              </p>
            </div>
            <label className="flex items-center gap-2 font-medium text-champagne">
              <input
                type="checkbox"
                checked={config.enabled}
                onChange={(e) => setConfig({ ...config, enabled: e.target.checked })}
              />
              System Enabled
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { key: 'showRecommendedForYou', label: 'Recommended For You' },
              { key: 'showTrending', label: 'Trending Products' },
              { key: 'showBestSellers', label: 'Best Sellers' },
              { key: 'showRecentlyAdded', label: 'Recently Added' },
              { key: 'showFrequentlyBought', label: 'Frequently Bought Together' },
              { key: 'showSimilar', label: 'Similar Products' },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between rounded border border-border-subtle bg-charcoal px-3.5 py-2.5 text-pearl"
              >
                <span>{item.label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(config[item.key as keyof AdminRecommendationConfig])}
                  onChange={(e) =>
                    setConfig({ ...config, [item.key]: e.target.checked } as AdminRecommendationConfig)
                  }
                />
              </label>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <label className="block text-[11px] text-zinc-muted uppercase">Max Items / Section</label>
              <input
                type="number"
                min={1}
                max={12}
                value={config.maxItemsPerSection}
                onChange={(e) =>
                  setConfig({ ...config, maxItemsPerSection: Number(e.target.value) || 4 })
                }
                className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
              />
            </div>
            <div>
              <label className="block text-[11px] text-zinc-muted uppercase">Refresh Interval (Min)</label>
              <input
                type="number"
                min={1}
                max={1440}
                value={config.refreshIntervalMinutes}
                onChange={(e) =>
                  setConfig({ ...config, refreshIntervalMinutes: Number(e.target.value) || 15 })
                }
                className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
              />
            </div>
            <div>
              <label className="block text-[11px] text-zinc-muted uppercase">Trending Window (Days)</label>
              <input
                type="number"
                min={1}
                max={90}
                value={config.trendingWindowDays}
                onChange={(e) =>
                  setConfig({ ...config, trendingWindowDays: Number(e.target.value) || 14 })
                }
                className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
              />
            </div>
            <div>
              <label className="block text-[11px] text-zinc-muted uppercase">Best Seller Window (Days)</label>
              <input
                type="number"
                min={1}
                max={365}
                value={config.bestSellerWindowDays}
                onChange={(e) =>
                  setConfig({ ...config, bestSellerWindowDays: Number(e.target.value) || 30 })
                }
                className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
              />
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div>
              <p className="mb-2 text-[11px] font-semibold text-champagne uppercase">
                Manual Featured Boost ({(config.featuredProductIdsJson ?? []).length} selected)
              </p>
              <div className="max-h-48 space-y-1.5 overflow-y-auto rounded border border-border-subtle bg-charcoal p-3">
                {products.map((p) => (
                  <label key={p.id} className="flex items-center justify-between text-pearl">
                    <span className="truncate">{p.name}</span>
                    <input
                      type="checkbox"
                      checked={(config.featuredProductIdsJson ?? []).includes(p.id)}
                      onChange={() => toggleProductList('featuredProductIdsJson', p.id)}
                    />
                  </label>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 text-[11px] font-semibold text-red-400 uppercase">
                Excluded from Recommendations ({(config.excludedProductIdsJson ?? []).length} selected)
              </p>
              <div className="max-h-48 space-y-1.5 overflow-y-auto rounded border border-border-subtle bg-charcoal p-3">
                {products.map((p) => (
                  <label key={p.id} className="flex items-center justify-between text-pearl">
                    <span className="truncate">{p.name}</span>
                    <input
                      type="checkbox"
                      checked={(config.excludedProductIdsJson ?? []).includes(p.id)}
                      onChange={() => toggleProductList('excludedProductIdsJson', p.id)}
                    />
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded bg-champagne px-5 py-2 font-semibold text-charcoal"
            >
              <Save className="h-3.5 w-3.5" />
              Save Recommendation Rules
            </button>
            {saved && (
              <span className="inline-flex items-center gap-1 text-emerald-400">
                <Check className="h-3.5 w-3.5" />
                Saved to database
              </span>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
