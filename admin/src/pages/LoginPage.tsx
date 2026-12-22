import { motion } from 'motion/react';
import { useState, type FormEvent } from 'react';

interface LoginPageProps {
  onLogin: (email: string, password: string) => Promise<void>;
  onDevPreview: () => void;
}

export function LoginPage({ onLogin, onDevPreview }: LoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await onLogin(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-charcoal px-4">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-md rounded-lg border border-border-subtle bg-obsidian-surface p-8"
      >
        <div className="mb-8 text-center">
          <img
            src={`${import.meta.env.BASE_URL}aconflex-logo.png`}
            alt="ACONFLEX Fashion & Apparel"
            className="mx-auto mb-4 h-16 w-auto object-contain drop-shadow-[0_1px_12px_rgba(255,255,255,0.5)]"
          />
          <p className="mt-1 text-xs tracking-[0.16em] text-champagne uppercase">
            Super Admin Access
          </p>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div>
            <label htmlFor="admin-email" className="block text-xs text-zinc-muted">
              Owner Email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@aconflex.com"
              className="mt-1.5 w-full rounded-md border border-border-subtle bg-charcoal px-3.5 py-2.5 text-sm text-pearl placeholder:text-zinc-muted/50 focus:border-champagne focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-xs text-zinc-muted">
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              minLength={8}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="mt-1.5 w-full rounded-md border border-border-subtle bg-charcoal px-3.5 py-2.5 text-sm text-pearl placeholder:text-zinc-muted/50 focus:border-champagne focus:outline-none"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-md border border-red-900/50 bg-red-950/30 px-3 py-2 text-xs text-red-300"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-md bg-champagne px-4 py-2.5 text-xs font-semibold tracking-[0.16em] text-charcoal uppercase transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {submitting ? 'Authenticating...' : 'Sign In to Console'}
          </button>
        </form>

        {import.meta.env.DEV && (
          <div className="mt-6 border-t border-border-subtle pt-5 text-center space-y-2">
            <button
              type="button"
              onClick={onDevPreview}
              className="w-full rounded-md border border-champagne/50 bg-obsidian-elevated px-4 py-2.5 text-xs font-medium tracking-[0.12em] text-champagne uppercase transition-colors hover:bg-champagne hover:text-charcoal"
            >
              Open Admin Console (No-DB Preview Mode)
            </button>
            <p className="text-[11px] text-zinc-muted">
              Full email &amp; password sign-in requires MySQL + <code className="text-pearl">npm run prisma:seed</code>.
            </p>
          </div>
        )}
        <div className="mt-6 border-t border-border-subtle pt-4 text-center">
          <a
            href={window.location.port === '5174' ? 'http://localhost:5173/' : '/'}
            className="text-xs text-zinc-muted hover:text-champagne"
          >
            ← Back to Website
          </a>
        </div>
      </motion.div>
    </div>
  );
}
