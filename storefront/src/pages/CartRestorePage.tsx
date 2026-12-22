import { AlertCircle, ArrowRight, ShoppingBag } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PageTransition } from '../components/motion/MotionPrimitives';
import { SeoHead } from '../components/seo/SeoHead';
import { LuxuryButton } from '../components/ui/LuxuryButton';
import { useCart } from '../context/CartContext';
import { storeApi } from '../services/storeApi';

export default function CartRestorePage() {
  const { token = '' } = useParams();
  const navigate = useNavigate();
  const { replaceItems } = useCart();
  const [status, setStatus] = useState<'loading' | 'restored' | 'error'>('loading');
  const [warnings, setWarnings] = useState<string[]>([]);

  useEffect(() => {
    if (!token) {
      setStatus('error');
      return;
    }
    storeApi.restoreCartByToken(token).then((res) => {
      if (!res || res.restoredItems.length === 0) {
        setWarnings(res?.warnings ?? []);
        setStatus('error');
        return;
      }
      replaceItems(res.restoredItems);
      setWarnings(res.warnings);
      setStatus('restored');
      if (res.warnings.length === 0) {
        window.setTimeout(() => navigate('/checkout'), 900);
      }
    });
  }, [token, replaceItems, navigate]);

  return (
    <PageTransition>
      <SeoHead
        title="Restore Your Shopping Bag"
        description="Restore your saved ACONFLEX® shopping bag with live pricing and availability."
        noindex
      />
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <ShoppingBag className="mx-auto h-10 w-10 text-gold" strokeWidth={1.2} />
        {status === 'loading' && (
          <>
            <h1 className="mt-4 font-display text-2xl font-light tracking-[0.06em] text-obsidian uppercase">
              Restoring Your Bag...
            </h1>
            <p className="mt-2 text-xs text-espresso">
              Verifying live stock availability and current PKR pricing.
            </p>
          </>
        )}

        {status === 'restored' && (
          <>
            <h1 className="mt-4 font-display text-2xl font-light tracking-[0.06em] text-obsidian uppercase">
              Your Shopping Bag is Ready
            </h1>
            <p className="mt-2 text-xs text-espresso">
              All available items have been restored with current pricing.
            </p>
            {warnings.length > 0 && (
              <div className="mt-5 space-y-1.5 border border-amber-300 bg-amber-50 p-4 text-left text-xs text-amber-900">
                {warnings.map((w, i) => (
                  <p key={i} className="flex items-start gap-2">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{w}</span>
                  </p>
                ))}
              </div>
            )}
            <div className="mt-7 flex justify-center gap-3">
              <Link to="/checkout">
                <LuxuryButton>
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </LuxuryButton>
              </Link>
            </div>
          </>
        )}

        {status === 'error' && (
          <>
            <h1 className="mt-4 font-display text-2xl font-light tracking-[0.06em] text-obsidian uppercase">
              Unable to Restore Bag
            </h1>
            <p className="mt-2 text-xs text-espresso">
              This recovery link has expired or the selected items are no longer available.
            </p>
            <div className="mt-7">
              <Link to="/shop">
                <LuxuryButton>Explore Collection</LuxuryButton>
              </Link>
            </div>
          </>
        )}
      </div>
    </PageTransition>
  );
}
