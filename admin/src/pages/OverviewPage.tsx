import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  DollarSign,
  Package,
  Plus,
  ShoppingBag,
  Users,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { HealthStatus } from '@fashion-store/shared';
import { StatCard } from '../components/ui/StatCard';
import { adminApi, type DashboardResponse } from '../services/api';
import { formatPKR } from '../utils/currency';

const RANGES = [
  { label: 'Today', value: 'today' },
  { label: 'Last 7d', value: '7d' },
  { label: 'Last 30d', value: '30d' },
  { label: 'Last 90d', value: '90d' },
  { label: 'All Time', value: 'all' },
];

export default function OverviewPage() {
  const [range, setRange] = useState('30d');
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminApi.getHealth().then(setHealth).catch(() => setHealth(null));
    adminApi
      .getDashboard(range)
      .then((res) => {
        setDashboard(res);
        setError(null);
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Database offline');
      });
  }, [range]);

  const kpis = dashboard?.kpis ?? {
    totalOrders: 0,
    totalRevenueCents: 0,
    todayRevenueCents: 0,
    weeklyRevenueCents: 0,
    monthlyRevenueCents: 0,
    pendingOrders: 0,
    completedOrders: 0,
    cancelledOrders: 0,
    totalCustomers: 0,
    totalProducts: 0,
    averageOrderValueCents: 0,
    outOfStockCount: 0,
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-pearl">Executive Overview</h1>
          <p className="mt-1 text-xs text-zinc-muted">
            Real-time database analytics across Men &amp; Women catalogs
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {RANGES.map((r) => (
            <button
              key={r.value}
              type="button"
              onClick={() => setRange(r.value)}
              className={`rounded border px-2.5 py-1 text-xs ${
                range === r.value
                  ? 'border-champagne bg-champagne/15 text-champagne'
                  : 'border-border-subtle text-zinc-muted'
              }`}
            >
              {r.label}
            </button>
          ))}

          <div className="inline-flex items-center gap-2 rounded-md border border-border-subtle bg-obsidian-surface px-3 py-1 text-xs">
            <span
              className={`h-2 w-2 rounded-full ${
                health?.database === 'connected' ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
            <span className="text-zinc-muted">
              {health?.database === 'connected' ? 'MySQL Connected' : 'Awaiting MySQL'}
            </span>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="flex flex-wrap gap-2">
        {[
          { label: 'Add Product', to: '/products', icon: Plus },
          { label: 'Manage Orders', to: '/orders', icon: ShoppingBag },
          { label: 'Inventory', to: '/inventory', icon: Boxes },
          { label: 'Create Coupon', to: '/promotions', icon: DollarSign },
          { label: 'Manage Collections', to: '/collections', icon: Package },
          { label: 'Edit Homepage', to: '/cms', icon: CheckCircle2 },
        ].map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.label}
              to={action.to}
              className="inline-flex items-center gap-1.5 rounded border border-border-subtle bg-obsidian-surface px-3 py-1.5 text-xs text-pearl hover:border-champagne"
            >
              <Icon className="h-3.5 w-3.5 text-champagne" />
              {action.label}
            </Link>
          );
        })}
      </div>

      {error && (
        <div className="rounded-md border border-amber-800/40 bg-amber-950/20 px-4 py-3 text-xs text-amber-200">
          {error} — Connect MySQL and run migrations to view live store analytics.
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Revenue"
          value={formatPKR(kpis.totalRevenueCents)}
          delta={`Today: ${formatPKR(kpis.todayRevenueCents)} · 7d: ${formatPKR(kpis.weeklyRevenueCents)}`}
          icon={DollarSign}
        />
        <StatCard
          label="Total Orders"
          value={String(kpis.totalOrders)}
          delta={`${kpis.pendingOrders} pending · ${kpis.completedOrders} delivered · ${kpis.cancelledOrders} cancelled`}
          icon={ShoppingBag}
        />
        <StatCard
          label="Customers & AOV"
          value={String(kpis.totalCustomers)}
          delta={`Avg Order: ${formatPKR(kpis.averageOrderValueCents)}`}
          icon={Users}
        />
        <StatCard
          label="Products & Stock"
          value={String(kpis.totalProducts)}
          delta={`${kpis.outOfStockCount} out-of-stock variants`}
          icon={Package}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-lg border border-border-subtle bg-obsidian-surface p-5 lg:col-span-8">
          <h2 className="text-sm font-medium text-pearl">Sales &amp; Revenue by Date</h2>
          <p className="mb-4 text-xs text-zinc-muted">Live database orders (PKR)</p>
          {!dashboard || dashboard.salesSeries.length === 0 ? (
            <div className="flex h-64 items-center justify-center rounded border border-border-subtle bg-obsidian-elevated/40 text-xs text-zinc-muted">
              No orders recorded in this date range yet.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dashboard.salesSeries}>
                  <defs>
                    <linearGradient id="beigeFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#D6C6AD" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#D6C6AD" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#323232" vertical={false} />
                  <XAxis dataKey="label" stroke="#858585" fontSize={12} tickLine={false} />
                  <YAxis stroke="#858585" fontSize={12} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#1F1F1F',
                      borderColor: '#323232',
                      color: '#FFFFFF',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#D6C6AD"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#beigeFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-lg border border-border-subtle bg-obsidian-surface p-5 lg:col-span-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-400" />
            <h2 className="text-sm font-medium text-pearl">Low-Stock &amp; Alerts</h2>
          </div>
          <div className="mt-4 space-y-2.5 text-xs">
            {!dashboard || dashboard.lowStockItems.length === 0 ? (
              <p className="text-zinc-muted">No low-stock alerts.</p>
            ) : (
              dashboard.lowStockItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded border border-border-subtle bg-obsidian-elevated px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-pearl">{item.variant.product.name}</p>
                    <p className="text-[11px] text-zinc-muted">
                      {item.variant.product.gender} · {item.variant.colorName} · {item.variant.size}
                    </p>
                  </div>
                  <span className="ml-2 shrink-0 font-medium text-amber-400">
                    {item.quantityOnHand} left
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Men vs Women Sales, Top Categories & Bestsellers */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-lg border border-border-subtle bg-obsidian-surface p-5">
          <h2 className="text-sm font-medium text-pearl">Men vs Women Sales</h2>
          <div className="mt-4 space-y-2.5 text-xs">
            {(dashboard?.genderSales ?? []).map((g) => (
              <div
                key={g.gender}
                className="flex items-center justify-between rounded border border-border-subtle bg-obsidian-elevated px-3 py-2.5"
              >
                <span className="font-medium text-pearl">{g.gender}</span>
                <span className="text-champagne">{formatPKR(g.revenueCents)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-border-subtle bg-obsidian-surface p-5">
          <h2 className="text-sm font-medium text-pearl">Top Categories</h2>
          <div className="mt-4 space-y-2.5 text-xs">
            {!dashboard || dashboard.topCategories.length === 0 ? (
              <p className="text-zinc-muted">No category sales yet.</p>
            ) : (
              dashboard.topCategories.map((c) => (
                <div
                  key={c.name}
                  className="flex items-center justify-between rounded border border-border-subtle bg-obsidian-elevated px-3 py-2.5"
                >
                  <span className="text-pearl">{c.name}</span>
                  <span className="text-champagne">{formatPKR(c.revenueCents)}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-lg border border-border-subtle bg-obsidian-surface p-5">
          <h2 className="text-sm font-medium text-pearl">Bestselling Products</h2>
          <div className="mt-4 space-y-2.5 text-xs">
            {!dashboard || dashboard.bestSellingProducts.length === 0 ? (
              <p className="text-zinc-muted">No sales data yet.</p>
            ) : (
              dashboard.bestSellingProducts.map((b) => (
                <div
                  key={b.name}
                  className="flex items-center justify-between rounded border border-border-subtle bg-obsidian-elevated px-3 py-2.5"
                >
                  <span className="truncate font-medium text-pearl">{b.name}</span>
                  <span className="ml-2 shrink-0 text-champagne">{b.unitsSold} sold</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
