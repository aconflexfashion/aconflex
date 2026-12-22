import { Cookie, SlidersHorizontal, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LUXURY_EASE } from '../motion/MotionPrimitives';

export interface CookieConsentState {
  essential: true;
  analytics: boolean;
  personalization: boolean;
  decidedAt: string;
}

const COOKIE_CONSENT_KEY = 'aconflex_cookie_consent_v1';

export function CookieConsentBanner({
  forceOpen = false,
  onForceClose,
}: {
  forceOpen?: boolean;
  onForceClose?: () => void;
}) {
  const [visible, setVisible] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [analytics, setAnalytics] = useState(true);
  const [personalization, setPersonalization] = useState(true);

  useEffect(() => {
    let hasSaved = false;
    try {
      const saved = localStorage.getItem(COOKIE_CONSENT_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as CookieConsentState;
        setAnalytics(Boolean(parsed.analytics));
        setPersonalization(Boolean(parsed.personalization));
        hasSaved = true;
      }
    } catch {
      // Ignore storage errors
    }
    if (hasSaved) return;
    const timer = window.setTimeout(() => setVisible(true), 500);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (forceOpen) {
      setVisible(true);
    }
  }, [forceOpen]);

  const saveConsent = (nextAnalytics: boolean, nextPersonalization: boolean) => {
    const payload: CookieConsentState = {
      essential: true,
      analytics: nextAnalytics,
      personalization: nextPersonalization,
      decidedAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
    setAnalytics(nextAnalytics);
    setPersonalization(nextPersonalization);
    setShowDetails(false);
    setVisible(false);
    onForceClose?.();
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.aside
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ duration: 0.28, ease: LUXURY_EASE }}
          role="dialog"
          aria-label="Cookie preferences"
          className="fixed bottom-4 left-1/2 z-50 w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 border border-white/15 bg-obsidian/85 p-5 text-white shadow-2xl backdrop-blur-md sm:p-6"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center border border-gold/40 bg-obsidian/40 text-gold">
                <Cookie className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[10px] font-medium tracking-[0.22em] text-gold uppercase">
                  Privacy &amp; Cookies
                </p>
                <p className="mt-1 text-xs leading-relaxed text-white/85">
                  ACONFLEX® uses essential cookies for your shopping bag and checkout security, plus
                  optional cookies to refine styling recommendations.{' '}
                  <Link
                    to="/policies/privacy"
                    onClick={() => setVisible(false)}
                    className="text-gold underline underline-offset-4 hover:text-white"
                  >
                    Privacy Policy
                  </Link>
                </p>
              </div>
            </div>

            {forceOpen && (
              <button
                type="button"
                onClick={() => {
                  setVisible(false);
                  onForceClose?.();
                }}
                aria-label="Close cookie preferences"
                className="p-1 text-white/70 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {showDetails && (
            <div className="mt-4 space-y-2.5 border-t border-white/15 pt-4 text-xs">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-white">Essential Cookies</p>
                  <p className="text-[11px] text-white/65">
                    Required for cart, wishlist, and checkout. Always active.
                  </p>
                </div>
                <span className="text-[10px] tracking-[0.14em] text-gold uppercase">Always On</span>
              </div>

              <label className="flex cursor-pointer items-center justify-between">
                <div>
                  <p className="font-medium text-white">Analytics Cookies</p>
                  <p className="text-[11px] text-white/65">
                    Helps us improve page speed and product discovery.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={analytics}
                  onChange={(e) => setAnalytics(e.target.checked)}
                  className="h-4 w-4 accent-gold"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between">
                <div>
                  <p className="font-medium text-white">Style Personalization</p>
                  <p className="text-[11px] text-white/65">
                    Remembers recently viewed items and styling preferences.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={personalization}
                  onChange={(e) => setPersonalization(e.target.checked)}
                  className="h-4 w-4 accent-gold"
                />
              </label>
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={() => setShowDetails((v) => !v)}
              className="inline-flex items-center gap-1.5 text-[11px] tracking-[0.14em] text-white/80 uppercase underline-offset-4 hover:text-gold hover:underline"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              {showDetails ? 'Hide Preferences' : 'Manage Preferences'}
            </button>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => saveConsent(false, false)}
                className="border border-white/40 px-4 py-2 text-[11px] font-medium tracking-[0.16em] text-white uppercase transition-colors hover:border-gold hover:text-gold"
              >
                Essential Only
              </button>
              {showDetails ? (
                <button
                  type="button"
                  onClick={() => saveConsent(analytics, personalization)}
                  className="bg-gold px-5 py-2 text-[11px] font-semibold tracking-[0.16em] text-obsidian uppercase transition-opacity hover:opacity-90"
                >
                  Save Preferences
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => saveConsent(true, true)}
                  className="bg-gold px-5 py-2 text-[11px] font-semibold tracking-[0.16em] text-obsidian uppercase transition-opacity hover:opacity-90"
                >
                  Accept All Cookies
                </button>
              )}
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
