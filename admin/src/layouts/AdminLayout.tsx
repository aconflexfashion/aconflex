import {
  ArrowLeft,
  BarChart3,
  Bell,
  Boxes,
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  LayoutTemplate,
  LogOut,
  Menu,
  Package,
  Receipt,
  Search,
  Settings,
  Shield,
  ShoppingBag,
  Sparkles,
  Star,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import type { AdminProfile } from '@fashion-store/shared';
import { adminConfig } from '../config/admin';
import { adminApi } from '../services/api';

const NAV_ITEMS = [
  { label: 'Dashboard', to: '/', icon: BarChart3, end: true },
  { label: 'Products', to: '/products', icon: Package },
  { label: 'Categories & Collections', to: '/collections', icon: FolderKanban },
  { label: 'Inventory', to: '/inventory', icon: Boxes },
  { label: 'Orders', to: '/orders', icon: ShoppingBag },
  { label: 'Parcel & Shipping', to: '/parcels', icon: Truck },
  { label: 'Customers', to: '/customers', icon: Users },
  { label: 'Promotions & Offers', to: '/promotions', icon: Receipt },
  { label: 'Recommendations', to: '/recommendations', icon: Sparkles },
  { label: 'CMS – Content Management', to: '/cms', icon: LayoutTemplate },
  { label: 'Client Reviews', to: '/reviews', icon: Star },
  { label: 'Notifications', to: '/notifications', icon: Bell },
  { label: 'Admin Users & Logs', to: '/users', icon: Shield },
  { label: 'Settings', to: '/settings', icon: Settings },
];

interface AdminLayoutProps {
  admin: AdminProfile;
  isDevPreview: boolean;
  onLogout: () => Promise<void>;
}

export function AdminLayout({ admin, isDevPreview, onLogout }: AdminLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [quickQuery, setQuickQuery] = useState('');
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    adminApi
      .getNotifications()
      .then((res) => setUnreadCount(res.unreadCount))
      .catch(() => setUnreadCount(0));
  }, [location.pathname]);

  const activeNav = NAV_ITEMS.find((n) =>
    n.end ? location.pathname === n.to : location.pathname.startsWith(n.to)
  );

  const handleQuickSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = quickQuery.trim();
    if (!q) return;
    if (/^(ACX|MV-)/i.test(q)) {
      navigate('/parcels');
    } else {
      navigate('/orders');
    }
    setQuickQuery('');
  };

  const renderSidebar = (isMobile = false) => (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex items-center justify-between border-b border-border-subtle px-4 py-3.5">
          {(!collapsed || isMobile) && (
            <div>
              <img
                src={`${import.meta.env.BASE_URL}aconflex-logo.png`}
                alt="ACONFLEX®"
                className="h-9 w-auto object-contain drop-shadow-[0_1px_8px_rgba(255,255,255,0.45)]"
              />
              <p className="mt-1 text-[9px] tracking-[0.16em] text-champagne uppercase">
                {adminConfig.portalLabel}
              </p>
            </div>
          )}
          {!isMobile && (
            <button
              type="button"
              onClick={() => setCollapsed((p) => !p)}
              aria-label="Toggle sidebar"
              className="rounded border border-border-subtle p-1 text-zinc-muted hover:text-pearl"
            >
              {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
          )}
        </div>

        <nav className="max-h-[calc(100vh-210px)] space-y-0.5 overflow-y-auto px-2.5 py-3" aria-label="Admin navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                title={item.label}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-md px-3 py-2 text-xs font-medium transition-colors ${
                    isActive
                      ? 'border border-border-subtle bg-obsidian-elevated text-pearl'
                      : 'text-zinc-muted hover:bg-obsidian-elevated/60 hover:text-pearl'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0 text-champagne" />
                {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                {item.to === '/notifications' && unreadCount > 0 && (!collapsed || isMobile) && (
                  <span className="ml-auto rounded-full bg-champagne px-1.5 py-0.5 text-[9px] font-bold text-charcoal">
                    {unreadCount}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-border-subtle p-3">
        {(!collapsed || isMobile) && (
          <div className="mb-1 px-1">
            <p className="truncate text-xs font-medium text-pearl">{admin.fullName}</p>
            <p className="truncate text-[11px] text-zinc-muted">{admin.email}</p>
          </div>
        )}
        <a
          href={window.location.port === '5174' ? 'http://localhost:5173/' : '/'}
          className="flex w-full items-center justify-center gap-2 rounded-md border border-champagne/40 bg-charcoal px-2.5 py-2 text-xs text-champagne transition-colors hover:bg-champagne hover:text-charcoal"
          title="Back to Website"
        >
          <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
          {(!collapsed || isMobile) && <span>Back to Website</span>}
        </a>
        <button
          type="button"
          onClick={() => void onLogout()}
          className="flex w-full items-center justify-center gap-2 rounded-md border border-border-subtle bg-obsidian-elevated px-2.5 py-2 text-xs text-zinc-muted transition-colors hover:border-champagne hover:text-pearl"
          title="Sign Out"
        >
          <LogOut className="h-3.5 w-3.5 shrink-0" />
          {(!collapsed || isMobile) && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-charcoal text-pearl">
      <aside
        className={`hidden shrink-0 border-r border-border-subtle bg-obsidian-surface transition-all duration-200 lg:block ${
          collapsed ? 'w-16' : 'w-64'
        }`}
      >
        {renderSidebar(false)}
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 border-r border-border-subtle bg-obsidian-surface">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
              className="absolute top-3.5 right-3.5 text-zinc-muted hover:text-pearl"
            >
              <X className="h-5 w-5" />
            </button>
            {renderSidebar(true)}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between gap-3 border-b border-border-subtle bg-obsidian-surface px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              className="text-zinc-muted hover:text-pearl lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden items-center gap-2 text-xs text-zinc-muted sm:flex">
              <span>ACONFLEX®</span>
              <span>/</span>
              <span className="font-medium text-pearl">{activeNav?.label || 'Dashboard'}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <form onSubmit={handleQuickSearch} className="relative hidden md:block">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-zinc-muted" />
              <input
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder="Quick search order / barcode..."
                className="w-56 rounded border border-border-subtle bg-charcoal py-1.5 pr-3 pl-8 text-xs text-pearl focus:border-champagne focus:outline-none"
              />
            </form>

            <Link
              to="/notifications"
              aria-label="Notifications"
              className="relative rounded border border-border-subtle p-1.5 text-zinc-muted hover:border-champagne hover:text-pearl"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-champagne px-1 text-[9px] font-bold text-charcoal">
                  {unreadCount}
                </span>
              )}
            </Link>

            {isDevPreview && (
              <span className="hidden rounded border border-champagne/40 bg-champagne/10 px-2.5 py-1 text-[11px] text-champagne xl:inline-block">
                Local UI Preview
              </span>
            )}

            <a
              href={window.location.port === '5174' ? 'http://localhost:5173/' : '/'}
              className="inline-flex items-center gap-1.5 rounded border border-border-subtle bg-charcoal px-2.5 py-1.5 text-xs text-pearl transition-colors hover:border-champagne hover:text-champagne"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Back to Website</span>
            </a>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
