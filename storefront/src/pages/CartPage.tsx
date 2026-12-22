import { Minus, Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PageTransition } from '../components/motion/MotionPrimitives';
import { EditorialImage } from '../components/ui/EditorialImage';
import { LuxuryButton } from '../components/ui/LuxuryButton';
import { EmptyState } from '../components/ui/StateFeedback';
import { useCart } from '../context/CartContext';
import { formatPKR } from '../utils/currency';

export default function CartPage() {
  const navigate = useNavigate();
  const {
    items,
    subtotalCents,
    discountCents,
    shippingCents,
    totalCents,
    couponCode,
    updateQuantity,
    removeItem,
    applyCoupon,
    removeCoupon,
  } = useCart();

  const [codeInput, setCodeInput] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleCoupon = (e: FormEvent) => {
    e.preventDefault();
    const res = applyCoupon(codeInput);
    setFeedback(res.message);
    if (res.ok) setCodeInput('');
  };

  return (
    <PageTransition className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <h1 className="border-b border-stone pb-6 font-serif text-4xl font-normal text-obsidian">
        Shopping Bag
      </h1>

      {items.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            title="Your shopping bag is empty"
            description="Browse our tailored garments and seasonal collections."
            actionLabel="Continue Shopping"
            onAction={() => navigate('/shop')}
          />
        </div>
      ) : (
        <div className="mt-10 grid gap-10 lg:grid-cols-12">
          <div className="divide-y divide-stone lg:col-span-8">
            {items.map((item) => (
              <div key={item.variantId} className="flex gap-5 py-6">
                <Link
                  to={`/product/${item.productSlug}`}
                  className="h-32 w-24 shrink-0 overflow-hidden bg-alabaster"
                >
                  <EditorialImage
                    src={item.imageUrl}
                    alt={item.productName}
                    className="h-full w-full object-cover"
                  />
                </Link>

                <div className="flex flex-1 flex-col justify-between">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <Link
                        to={`/product/${item.productSlug}`}
                        className="font-serif text-xl text-obsidian hover:text-bronze"
                      >
                        {item.productName}
                      </Link>
                      <p className="mt-1 text-xs text-espresso">
                        {item.colorName} · Size {item.size} · SKU {item.sku}
                      </p>
                    </div>
                    <p className="text-sm font-medium text-obsidian">
                      {formatPKR(item.unitPriceCents * item.quantity)}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between">
                    <div className="inline-flex items-center border border-stone">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.variantId, item.quantity - 1)}
                        aria-label="Decrease quantity"
                        className="px-2.5 py-1.5 text-obsidian hover:bg-alabaster"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="px-3 text-xs text-obsidian">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                        disabled={item.quantity >= item.maxStock}
                        aria-label="Increase quantity"
                        className="px-2.5 py-1.5 text-obsidian hover:bg-alabaster disabled:opacity-40"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItem(item.variantId)}
                      className="inline-flex items-center gap-1.5 text-xs text-espresso hover:text-obsidian"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <aside className="lg:col-span-4">
            <div className="border border-stone bg-alabaster/50 p-7">
              <h2 className="font-serif text-2xl text-obsidian">Order Summary</h2>

              <form onSubmit={handleCoupon} className="mt-5 flex gap-2">
                <input
                  type="text"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  placeholder="Promo code (VERON10)"
                  className="min-w-0 flex-1 border border-stone bg-ivory px-3 py-2 text-xs text-obsidian focus:border-obsidian focus:outline-none"
                />
                <button
                  type="submit"
                  className="border border-obsidian px-4 py-2 text-[11px] tracking-[0.14em] uppercase hover:bg-obsidian hover:text-ivory"
                >
                  Apply
                </button>
              </form>

              {couponCode && (
                <div className="mt-2 flex items-center justify-between text-xs text-espresso">
                  <span>Applied: {couponCode}</span>
                  <button type="button" onClick={removeCoupon} className="underline">
                    Remove
                  </button>
                </div>
              )}
              {feedback && !couponCode && <p className="mt-2 text-xs text-bronze">{feedback}</p>}

              <div className="mt-6 space-y-2.5 border-t border-stone pt-4 text-sm text-espresso">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="text-obsidian">{formatPKR(subtotalCents)}</span>
                </div>
                {discountCents > 0 && (
                  <div className="flex justify-between text-obsidian">
                    <span>Discount</span>
                    <span>-{formatPKR(discountCents)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Delivery Estimate</span>
                  <span className="text-obsidian">
                    {shippingCents === 0 ? 'Complimentary' : formatPKR(shippingCents)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-stone pt-3 text-base font-medium text-obsidian">
                  <span>Estimated Total</span>
                  <span>{formatPKR(totalCents)}</span>
                </div>
              </div>

              <div className="mt-6 space-y-3">
                <Link to="/checkout" className="block">
                  <LuxuryButton className="w-full">Proceed to Checkout</LuxuryButton>
                </Link>
                <Link to="/shop" className="block">
                  <LuxuryButton variant="outline" className="w-full">
                    Continue Shopping
                  </LuxuryButton>
                </Link>
              </div>
            </div>
          </aside>
        </div>
      )}
    </PageTransition>
  );
}
