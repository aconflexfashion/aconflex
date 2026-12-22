import { Heart, MapPin, Package, Plus, Trash2, User } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, NavLink, Outlet, useNavigate, useParams } from 'react-router-dom';
import { LuxuryButton } from '../../components/ui/LuxuryButton';
import { EmptyState } from '../../components/ui/StateFeedback';
import { storeApi } from '../../services/storeApi';
import { formatPKR } from '../../utils/currency';
import { clearActiveCustomer, getActiveCustomer } from './AccountAuthPages';

export function AccountLayout() {
  const navigate = useNavigate();
  const [customer, setCustomer] = useState(() => getActiveCustomer());
  const nav = [
    { label: 'My Account', to: '/account', icon: User, end: true },
    { label: 'My Orders', to: '/account/orders', icon: Package },
    { label: 'Saved Addresses', to: '/account/addresses', icon: MapPin },
    { label: 'Wishlist', to: '/wishlist', icon: Heart },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-stone pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] tracking-[0.24em] text-bronze uppercase">Client Portal</p>
          <h1 className="mt-2 font-serif text-4xl font-normal text-obsidian">My Account</h1>
        </div>
        <div className="flex gap-3">
          {customer ? (
            <LuxuryButton
              variant="outline"
              className="px-4 py-2"
              onClick={() => {
                clearActiveCustomer();
                setCustomer(null);
                navigate('/account/login');
              }}
            >
              Sign Out
            </LuxuryButton>
          ) : (
            <>
              <Link to="/account/login">
                <LuxuryButton variant="outline" className="px-4 py-2">Sign In</LuxuryButton>
              </Link>
              <Link to="/account/register">
                <LuxuryButton className="px-4 py-2">Register</LuxuryButton>
              </Link>
            </>
          )}
        </div>
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-12">
        <aside className="space-y-1 lg:col-span-3">
          {nav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 border px-4 py-3 text-xs tracking-[0.14em] uppercase ${
                    isActive
                      ? 'border-obsidian bg-obsidian text-ivory'
                      : 'border-stone bg-ivory text-espresso hover:border-obsidian hover:text-obsidian'
                  }`
                }
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </aside>

        <div className="lg:col-span-9">
          <Outlet />
        </div>
      </div>
    </div>
  );
}

export function AccountOverviewPage() {
  const customer = getActiveCustomer();
  return (
    <div className="space-y-6 border border-stone bg-alabaster/40 p-8">
      <h2 className="font-serif text-2xl text-obsidian">
        {customer ? `Welcome, ${customer.name}` : 'Account Overview'}
      </h2>
      {customer ? (
        <div className="space-y-1 text-sm text-espresso">
          <p>
            <strong className="text-obsidian">Email:</strong> {customer.email}
          </p>
          {customer.phone && (
            <p>
              <strong className="text-obsidian">Phone:</strong> {customer.phone}
            </p>
          )}
        </div>
      ) : (
        <p className="text-sm leading-relaxed text-espresso">
          Sign in or register to manage your profile, orders, and saved delivery addresses.
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <Link to="/account/orders">
          <LuxuryButton variant="outline">View Orders</LuxuryButton>
        </Link>
        <Link to="/account/addresses">
          <LuxuryButton variant="outline">Manage Addresses</LuxuryButton>
        </Link>
      </div>
    </div>
  );
}

export function AccountOrdersPage() {
  const [orders, setOrders] = useState<
    {
      id: string;
      orderNumber: string;
      status: string;
      totalCents: number;
      placedAt: string;
      items: { id: string; productNameSnapshot: string; quantity: number; sizeSnapshot: string; colorSnapshot: string }[];
    }[]
  >([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const customer = getActiveCustomer() as { token?: string } | null;
    storeApi
      .getCustomerOrders(customer?.token)
      .then((res) => {
        if (res) setOrders(res);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <h2 className="font-serif text-2xl text-obsidian">My Orders</h2>
      {loading ? (
        <p className="text-xs text-espresso">Loading orders...</p>
      ) : orders.length === 0 ? (
        <EmptyState
          title="No orders yet"
          description="Once you sign in and place an order, tracking numbers and invoices will appear here."
        />
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <div key={o.id} className="border border-stone bg-alabaster/50 p-5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium text-obsidian">Order #{o.orderNumber}</p>
                <span className="bg-navy px-2 py-0.5 text-[10px] text-white uppercase">
                  {o.status}
                </span>
              </div>
              <p className="mt-1 text-espresso">
                {new Date(o.placedAt).toLocaleDateString()} · Total: {formatPKR(o.totalCents)}
              </p>
              <ul className="mt-2 space-y-1 text-espresso">
                {o.items.map((it) => (
                  <li key={it.id}>
                    {it.quantity}× {it.productNameSnapshot} ({it.colorSnapshot} / {it.sizeSnapshot})
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AccountOrderDetailPage() {
  const { orderId } = useParams();
  return (
    <div className="space-y-4 border border-stone bg-alabaster/40 p-8">
      <h2 className="font-serif text-2xl text-obsidian">Order #{orderId}</h2>
      <p className="text-sm text-espresso">
        Detailed order line items, shipment tracking, and payment status will render here when
        connected to the customer orders API.
      </p>
      <Link to="/account/orders" className="inline-block text-xs underline">
        Back to Orders
      </Link>
    </div>
  );
}

const LOCAL_ADDR_KEY = 'aconflex_addresses_v1';

interface SavedAddressItem {
  id: string;
  label?: string | null;
  recipientName: string;
  phone: string;
  line1: string;
  city: string;
  postalCode: string;
  isDefault: boolean;
}

export function AccountAddressesPage() {
  const customer = getActiveCustomer();
  const [addresses, setAddresses] = useState<SavedAddressItem[]>([]);
  const [label, setLabel] = useState('Home');
  const [recipientName, setRecipientName] = useState(customer?.name || '');
  const [phone, setPhone] = useState(customer?.phone || '');
  const [line1, setLine1] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    storeApi.getCustomerAddresses(customer?.token).then((list) => {
      if (list) {
        setAddresses(list);
      } else {
        try {
          const raw = localStorage.getItem(LOCAL_ADDR_KEY);
          if (raw) setAddresses(JSON.parse(raw) as SavedAddressItem[]);
        } catch {
          // Ignore
        }
      }
    });
  }, [customer?.token]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setStatus(null);
    if (!recipientName.trim() || !phone.trim() || !line1.trim() || !city.trim()) return;

    try {
      const saved = await storeApi.saveCustomerAddress(
        {
          label: label.trim() || 'Home',
          recipientName: recipientName.trim(),
          phone: phone.trim(),
          line1: line1.trim(),
          city: city.trim(),
          postalCode: postalCode.trim() || '00000',
          isDefault: true,
        },
        customer?.token
      );
      setAddresses((prev) => [saved, ...prev]);
      setStatus('Address saved to your account.');
    } catch {
      const localItem: SavedAddressItem = {
        id: `addr-${Date.now()}`,
        label: label.trim() || 'Home',
        recipientName: recipientName.trim(),
        phone: phone.trim(),
        line1: line1.trim(),
        city: city.trim(),
        postalCode: postalCode.trim() || '00000',
        isDefault: true,
      };
      const next = [localItem, ...addresses];
      setAddresses(next);
      localStorage.setItem(LOCAL_ADDR_KEY, JSON.stringify(next));
      setStatus('Address saved locally.');
    }
    setLine1('');
    setCity('');
    setPostalCode('');
  };

  const handleDelete = async (id: string) => {
    await storeApi.deleteCustomerAddress(id, customer?.token);
    const next = addresses.filter((a) => a.id !== id);
    setAddresses(next);
    localStorage.setItem(LOCAL_ADDR_KEY, JSON.stringify(next));
  };

  return (
    <div className="space-y-6">
      <h2 className="font-serif text-2xl text-obsidian">Saved Delivery Addresses</h2>

      <form onSubmit={(e) => void handleSave(e)} className="grid gap-3 border border-stone bg-alabaster/60 p-5 sm:grid-cols-2">
        <input
          placeholder="Label (Home / Office)"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          className="border border-stone bg-white px-3 py-2 text-xs focus:border-navy focus:outline-none"
        />
        <input
          required
          placeholder="Recipient Full Name *"
          value={recipientName}
          onChange={(e) => setRecipientName(e.target.value)}
          className="border border-stone bg-white px-3 py-2 text-xs focus:border-navy focus:outline-none"
        />
        <input
          required
          placeholder="Phone (+92 300 1234567) *"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="border border-stone bg-white px-3 py-2 text-xs focus:border-navy focus:outline-none"
        />
        <input
          required
          placeholder="City *"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          className="border border-stone bg-white px-3 py-2 text-xs focus:border-navy focus:outline-none"
        />
        <input
          required
          placeholder="Complete Street Address *"
          value={line1}
          onChange={(e) => setLine1(e.target.value)}
          className="border border-stone bg-white px-3 py-2 text-xs focus:border-navy focus:outline-none sm:col-span-2"
        />
        <input
          placeholder="Postal Code (Optional)"
          value={postalCode}
          onChange={(e) => setPostalCode(e.target.value)}
          className="border border-stone bg-white px-3 py-2 text-xs focus:border-navy focus:outline-none"
        />
        <LuxuryButton type="submit" className="inline-flex items-center justify-center gap-1.5">
          <Plus className="h-3.5 w-3.5" /> Save Address
        </LuxuryButton>
        {status && <p className="text-xs text-navy sm:col-span-2">{status}</p>}
      </form>

      {addresses.length === 0 ? (
        <EmptyState
          title="No saved addresses"
          description="Save a delivery address above to auto-fill checkout."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {addresses.map((addr) => (
            <div key={addr.id} className="flex items-start justify-between border border-stone bg-white p-4 text-xs">
              <div>
                <p className="text-[10px] font-semibold tracking-[0.16em] text-gold uppercase">
                  {addr.label || 'Address'} {addr.isDefault ? '· Default' : ''}
                </p>
                <p className="mt-1 font-medium text-obsidian">{addr.recipientName}</p>
                <p className="text-espresso">{addr.line1}</p>
                <p className="text-espresso">
                  {addr.city} {addr.postalCode !== '00000' ? `· ${addr.postalCode}` : ''}
                </p>
                <p className="mt-1 text-obsidian">{addr.phone}</p>
              </div>
              <button
                type="button"
                onClick={() => void handleDelete(addr.id)}
                aria-label="Delete address"
                className="p-1 text-espresso hover:text-navy"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
