import { Check } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SeoHead } from '../../components/seo/SeoHead';
import { LuxuryButton } from '../../components/ui/LuxuryButton';
import { siteConfig } from '../../config/site';
import { storeApi } from '../../services/storeApi';

export interface CustomerProfile {
  name: string;
  email: string;
  phone?: string;
  passwordHash: string;
  createdAt: string;
}

export const CUSTOMERS_KEY = 'aconflex_customers_v1';
export const ACTIVE_CUSTOMER_KEY = 'aconflex_active_customer_v1';

function hashLocal(pw: string): string {
  return btoa(unescape(encodeURIComponent(pw)));
}

export function getActiveCustomer(): (Omit<CustomerProfile, 'passwordHash'> & { token?: string }) | null {
  try {
    const raw =
      localStorage.getItem(ACTIVE_CUSTOMER_KEY) || sessionStorage.getItem(ACTIVE_CUSTOMER_KEY);
    return raw
      ? (JSON.parse(raw) as Omit<CustomerProfile, 'passwordHash'> & { token?: string })
      : null;
  } catch {
    return null;
  }
}

export function clearActiveCustomer() {
  localStorage.removeItem(ACTIVE_CUSTOMER_KEY);
  sessionStorage.removeItem(ACTIVE_CUSTOMER_KEY);
}

function saveSession(data: unknown, keepLoggedIn: boolean) {
  const raw = JSON.stringify(data);
  if (keepLoggedIn) {
    localStorage.setItem(ACTIVE_CUSTOMER_KEY, raw);
    sessionStorage.removeItem(ACTIVE_CUSTOMER_KEY);
  } else {
    sessionStorage.setItem(ACTIVE_CUSTOMER_KEY, raw);
    localStorage.removeItem(ACTIVE_CUSTOMER_KEY);
  }
}

function getPasswordChecks(pw: string) {
  return {
    length: pw.length >= 8,
    upper: /[A-Z]/.test(pw),
    lower: /[a-z]/.test(pw),
    digit: /\d/.test(pw),
    special: /[^A-Za-z0-9]/.test(pw),
  };
}

function isStrongPassword(pw: string): boolean {
  const c = getPasswordChecks(pw);
  return c.length && c.upper && c.lower && c.digit && c.special;
}

function PasswordStrengthChecklist({ password }: { password: string }) {
  const checks = getPasswordChecks(password);
  const rules = [
    { ok: checks.length, label: '8+ characters' },
    { ok: checks.upper, label: '1 uppercase (A-Z)' },
    { ok: checks.lower, label: '1 lowercase (a-z)' },
    { ok: checks.digit, label: '1 number (0-9)' },
    { ok: checks.special, label: '1 symbol (@#$!)' },
  ];
  return (
    <div className="mt-2 grid grid-cols-2 gap-1 text-[11px]">
      {rules.map((r) => (
        <span
          key={r.label}
          className={`inline-flex items-center gap-1 ${r.ok ? 'text-navy font-medium' : 'text-espresso'}`}
        >
          <Check className={`h-3 w-3 ${r.ok ? 'text-gold' : 'opacity-30'}`} />
          {r.label}
        </span>
      ))}
    </div>
  );
}

export function CustomerLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [keepLoggedIn, setKeepLoggedIn] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || password.length < 6) {
      setError('Enter a valid email and password.');
      return;
    }

    setLoading(true);
    try {
      // 1. Check Super Admin credentials first
      try {
        const res = await fetch(`${siteConfig.apiBaseUrl}/admin/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ email: cleanEmail, password, keepLoggedIn }),
          signal: AbortSignal.timeout(3000),
        });
        if (res.ok) {
          const json = await res.json();
          if (json?.success && json.data?.admin) {
            if (keepLoggedIn) {
              localStorage.setItem('aconflex_admin_keep_logged_in', '1');
            } else {
              localStorage.removeItem('aconflex_admin_keep_logged_in');
            }
            const target =
              window.location.port === '5173' ? 'http://localhost:5174/admin/' : '/admin/';
            window.location.href = target;
            return;
          }
        }
      } catch {
        // Non-admin or offline
      }

      // 2. Live Backend Customer Auth
      try {
        const authRes = await storeApi.loginCustomer({ email: cleanEmail, password });
        saveSession({ ...authRes.customer, token: authRes.token }, keepLoggedIn);
        navigate('/account');
        return;
      } catch (err) {
        if (err instanceof Error && err.message.includes('Invalid')) {
          setError(err.message);
          return;
        }
      }

      // 3. Offline localStorage fallback
      const raw = localStorage.getItem(CUSTOMERS_KEY);
      const list: CustomerProfile[] = raw ? (JSON.parse(raw) as CustomerProfile[]) : [];
      const found = list.find(
        (c) => c.email.toLowerCase() === cleanEmail && c.passwordHash === hashLocal(password)
      );
      if (!found) {
        setError('Invalid email or password. New customer? Please create an account.');
        return;
      }

      saveSession(
        {
          name: found.name,
          email: found.email,
          phone: found.phone,
          createdAt: found.createdAt,
        },
        keepLoggedIn
      );
      navigate('/account');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <SeoHead
        title="Sign In — Client & Admin Portal"
        description="Sign in to your ACONFLEX account to view orders, manage addresses, or access store administration."
        canonicalPath="/account/login"
      />
      <p className="text-[11px] tracking-[0.24em] text-gold uppercase">Client Portal</p>
      <h1 className="mt-2 font-serif text-4xl font-normal text-obsidian">Sign In</h1>
      <p className="mt-2 text-xs text-espresso">
        Sign in with your customer account, or enter your Super Admin credentials to open the Admin
        Dashboard.
      </p>

      <form onSubmit={(e) => void handleSubmit(e)} className="mt-8 space-y-4">
        <div>
          <label htmlFor="cust-email" className="block text-xs text-espresso uppercase">
            Email
          </label>
          <input
            id="cust-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1.5 w-full border border-stone bg-ivory px-3.5 py-2.5 text-sm focus:border-navy focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="cust-pw" className="block text-xs text-espresso uppercase">
            Password
          </label>
          <input
            id="cust-pw"
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1.5 w-full border border-stone bg-ivory px-3.5 py-2.5 text-sm focus:border-navy focus:outline-none"
          />
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-xs text-obsidian">
          <input
            type="checkbox"
            checked={keepLoggedIn}
            onChange={(e) => setKeepLoggedIn(e.target.checked)}
            className="h-4 w-4 accent-navy"
          />
          Keep me logged in (stay signed in on this device)
        </label>

        {error && (
          <p className="border border-stone bg-alabaster p-3 text-xs text-navy">{error}</p>
        )}

        <LuxuryButton type="submit" disabled={loading} className="w-full">
          {loading ? 'Signing In...' : 'Sign In'}
        </LuxuryButton>
      </form>

      <div className="mt-6 flex justify-between text-xs text-espresso">
        <Link to="/account/forgot-password" className="underline hover:text-navy">
          Forgot Password?
        </Link>
        <Link to="/account/register" className="underline hover:text-navy">
          Create Account
        </Link>
      </div>
    </div>
  );
}

export function CustomerRegisterPage() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [keepLoggedIn, setKeepLoggedIn] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanEmail = email.trim().toLowerCase();
    if (name.trim().length < 2 || !cleanEmail) {
      setError('Enter your full name and a valid email address.');
      return;
    }
    if (!isStrongPassword(password)) {
      setError(
        'Weak password rejected. Use 8+ chars with uppercase, lowercase, number, and special symbol.'
      );
      return;
    }

    try {
      const authRes = await storeApi.registerCustomer({
        name: name.trim(),
        email: cleanEmail,
        phone: phone.trim() || undefined,
        password,
      });
      saveSession({ ...authRes.customer, token: authRes.token }, keepLoggedIn);
      navigate('/account');
      return;
    } catch (err) {
      if (err instanceof Error && err.message.includes('exists')) {
        setError(err.message);
        return;
      }
    }

    const raw = localStorage.getItem(CUSTOMERS_KEY);
    const list: CustomerProfile[] = raw ? (JSON.parse(raw) as CustomerProfile[]) : [];
    if (list.some((c) => c.email.toLowerCase() === cleanEmail)) {
      setError('An account with this email already exists. Please sign in.');
      return;
    }

    const profile: CustomerProfile = {
      name: name.trim(),
      email: cleanEmail,
      phone: phone.trim() || undefined,
      passwordHash: hashLocal(password),
      createdAt: new Date().toISOString(),
    };
    localStorage.setItem(CUSTOMERS_KEY, JSON.stringify([profile, ...list]));
    saveSession(
      {
        name: profile.name,
        email: profile.email,
        phone: profile.phone,
        createdAt: profile.createdAt,
      },
      keepLoggedIn
    );
    navigate('/account');
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <SeoHead
        title="Create Account"
        description="Create your ACONFLEX client account for faster checkout and saved addresses."
        canonicalPath="/account/register"
      />
      <p className="text-[11px] tracking-[0.24em] text-gold uppercase">Client Portal</p>
      <h1 className="mt-2 font-serif text-4xl font-normal text-obsidian">Create Account</h1>

      <form onSubmit={(e) => void handleSubmit(e)} className="mt-8 space-y-4">
        <div>
          <label htmlFor="reg-name" className="block text-xs text-espresso uppercase">
            Full Name
          </label>
          <input
            id="reg-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1.5 w-full border border-stone bg-ivory px-3.5 py-2.5 text-sm focus:border-navy focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="reg-email" className="block text-xs text-espresso uppercase">
            Email
          </label>
          <input
            id="reg-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1.5 w-full border border-stone bg-ivory px-3.5 py-2.5 text-sm focus:border-navy focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="reg-phone" className="block text-xs text-espresso uppercase">
            Phone (+92)
          </label>
          <input
            id="reg-phone"
            type="tel"
            placeholder="+92 300 0000000"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="mt-1.5 w-full border border-stone bg-ivory px-3.5 py-2.5 text-sm focus:border-navy focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="reg-pw" className="block text-xs text-espresso uppercase">
            Strong Password
          </label>
          <input
            id="reg-pw"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1.5 w-full border border-stone bg-ivory px-3.5 py-2.5 text-sm focus:border-navy focus:outline-none"
          />
          <PasswordStrengthChecklist password={password} />
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-xs text-obsidian">
          <input
            type="checkbox"
            checked={keepLoggedIn}
            onChange={(e) => setKeepLoggedIn(e.target.checked)}
            className="h-4 w-4 accent-navy"
          />
          Keep me logged in
        </label>

        {error && (
          <p className="border border-stone bg-alabaster p-3 text-xs text-navy">{error}</p>
        )}

        <LuxuryButton type="submit" className="w-full">
          Register
        </LuxuryButton>
      </form>

      <p className="mt-6 text-center text-xs text-espresso">
        Already have an account?{' '}
        <Link to="/account/login" className="underline hover:text-navy">
          Sign In
        </Link>
      </p>
    </div>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim()) return;
    if (!isStrongPassword(newPassword)) {
      setError('New password must be strong (8+ chars, upper, lower, digit, symbol).');
      return;
    }

    try {
      await storeApi.resetCustomerPassword({
        email: email.trim().toLowerCase(),
        phone: phone.trim() || undefined,
        newPassword,
      });
      setDone(true);
      return;
    } catch (err) {
      // Also update localStorage account if offline preview mode
      const raw = localStorage.getItem(CUSTOMERS_KEY);
      const list: CustomerProfile[] = raw ? (JSON.parse(raw) as CustomerProfile[]) : [];
      const idx = list.findIndex((c) => c.email.toLowerCase() === email.trim().toLowerCase());
      if (idx !== -1) {
        list[idx] = { ...list[idx]!, passwordHash: hashLocal(newPassword) };
        localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(list));
        setDone(true);
        return;
      }
      setError(err instanceof Error ? err.message : 'Unable to reset password.');
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <p className="text-[11px] tracking-[0.24em] text-gold uppercase">Client Portal</p>
      <h1 className="mt-2 font-serif text-4xl font-normal text-obsidian">Reset Password</h1>
      <p className="mt-3 text-sm text-espresso">
        Verify your account email &amp; phone to set a new strong password immediately.
      </p>

      <form onSubmit={(e) => void handleSubmit(e)} className="mt-8 space-y-4">
        <input
          type="email"
          required
          placeholder="Registered Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full border border-stone bg-ivory px-3.5 py-2.5 text-sm focus:border-navy focus:outline-none"
        />
        <input
          type="tel"
          placeholder="Registered Phone (+92...)"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="w-full border border-stone bg-ivory px-3.5 py-2.5 text-sm focus:border-navy focus:outline-none"
        />
        <div>
          <input
            type="password"
            required
            placeholder="New Strong Password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full border border-stone bg-ivory px-3.5 py-2.5 text-sm focus:border-navy focus:outline-none"
          />
          <PasswordStrengthChecklist password={newPassword} />
        </div>

        {error && (
          <p className="border border-stone bg-alabaster p-3 text-xs text-navy">{error}</p>
        )}
        {done && (
          <p className="border border-gold/40 bg-alabaster p-3 text-xs text-obsidian">
            Password updated successfully! You can now sign in with your new password.
          </p>
        )}
        <LuxuryButton type="submit" className="w-full">
          Update Password
        </LuxuryButton>
      </form>

      <p className="mt-6 text-center text-xs text-espresso">
        <Link to="/account/login" className="underline hover:text-navy">
          Return to Sign In
        </Link>
      </p>
    </div>
  );
}
