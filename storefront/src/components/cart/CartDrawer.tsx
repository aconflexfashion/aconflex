import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { formatPKR } from '../../utils/currency';
import { LUXURY_EASE } from '../motion/MotionPrimitives';
import { EditorialImage } from '../ui/EditorialImage';
import { LuxuryButton } from '../ui/LuxuryButton';

export function CartDrawer() {
  const {
    items,
    itemCount,
    subtotalCents,
    discountCents,
    shippingCents,
    totalCents,
    couponCode,
    isDrawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
    applyCoupon,
    removeCoupon,
  } = useCart();

  const [codeInput, setCodeInput] = useState('');
  const [couponFeedback, setCouponFeedback] = useState<{ ok: boolean; message: string } | null>(
    null
  );

  const handleCouponSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = applyCoupon(codeInput);
    setCouponFeedback(res);
    if (res.ok) setCodeInput('');
  };

  return (
    <AnimatePresence>
      {isDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping bag">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={closeDrawer}
            className="fixed inset-0 bg-obsidian/45 backdrop-blur-[1px]"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.25, ease: LUXURY_EASE }}
            className="glass-panel-light relative z-10 flex h-full w-full max-w-md flex-col shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-stone px-6 py-4">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-4 w-4 stroke-[1.5]" />
                <h2 className="font-serif text-xl font-normal text-obsidian">
                  Shopping Bag ({itemCount})
                </h2>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Close shopping bag"
                className="p-1 text-espresso hover:text-obsidian"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
                <ShoppingBag className="mb-4 h-8 w-8 stroke-[1.25] text-espresso/60" />
                <p className="font-serif text-2xl text-obsidian">Your bag is empty</p>
                <p className="mt-2 text-sm text-espresso">
                  Explore our seasonal tailoring, outerwear, and essentials.
                </p>
                <Link to="/shop" onClick={closeDrawer} className="mt-6">
                  <LuxuryButton variant="outline">Continue Shopping</LuxuryButton>
                </Link>
              </div>
            ) : (
              <>
                <div className="flex-1 divide-y divide-stone overflow-y-auto px-6">
                  {items.map((item) => (
                    <div key={item.variantId} className="flex gap-4 py-5">
                      <Link
                        to={`/product/${item.productSlug}`}
                        onClick={closeDrawer}
                        className="h-24 w-20 shrink-0 overflow-hidden bg-alabaster"
                      >
                        <EditorialImage
                          src={item.imageUrl}
                          alt={item.productName}
                          className="h-full w-full object-cover"
                        />
                      </Link>

                      <div className="flex min-w-0 flex-1 flex-col justify-between">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <Link
                              to={`/product/${item.productSlug}`}
                              onClick={closeDrawer}
                              className="font-serif text-base text-obsidian hover:text-bronze"
                            >
                              {item.productName}
                            </Link>
                            <p className="mt-0.5 text-xs text-espresso">
                              {item.colorName} · Size {item.size}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeItem(item.variantId)}
                            aria-label={`Remove ${item.productName}`}
                            className="text-espresso/60 hover:text-obsidian"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="mt-3 flex items-center justify-between">
                          <div className="inline-flex items-center border border-stone">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.variantId, item.quantity - 1)}
                              aria-label="Decrease quantity"
                              className="px-2 py-1 text-obsidian hover:bg-alabaster"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="px-2.5 text-xs text-obsidian">{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                              disabled={item.quantity >= item.maxStock}
                              aria-label="Increase quantity"
                              className="px-2 py-1 text-obsidian hover:bg-alabaster disabled:opacity-40"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>

                          <p className="text-sm text-obsidian">
                            {formatPKR(item.unitPriceCents * item.quantity)}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t border-stone bg-alabaster/60 px-6 py-5 space-y-4">
                  {/* Coupon Input */}
                  <form onSubmit={handleCouponSubmit} className="flex gap-2">
                    <input
                      type="text"
                      value={codeInput}
                      onChange={(e) => setCodeInput(e.target.value)}
                      placeholder="Promotional code (e.g. VERON10)"
                      className="min-w-0 flex-1 border border-stone bg-ivory px-3 py-2 text-xs text-obsidian placeholder:text-espresso/60 focus:border-obsidian focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="border border-obsidian px-3.5 py-2 text-[11px] tracking-[0.14em] text-obsidian uppercase hover:bg-obsidian hover:text-ivory"
                    >
                      Apply
                    </button>
                  </form>

                  {couponCode && (
                    <div className="flex items-center justify-between text-xs text-espresso">
                      <span>Code applied: {couponCode}</span>
                      <button
                        type="button"
                        onClick={removeCoupon}
                        className="underline hover:text-obsidian"
                      >
                        Remove
                      </button>
                    </div>
                  )}

                  {couponFeedback && !couponCode && (
                    <p className="text-xs text-bronze">{couponFeedback.message}</p>
                  )}

                  <div className="space-y-1.5 text-xs text-espresso">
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
                      <span>Estimated Express Delivery</span>
                      <span className="text-obsidian">
                        {shippingCents === 0 ? 'Complimentary' : formatPKR(shippingCents)}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-stone pt-2 text-sm font-medium text-obsidian">
                      <span>Total</span>
                      <span>{formatPKR(totalCents)}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <Link to="/cart" onClick={closeDrawer}>
                      <LuxuryButton variant="outline" className="w-full px-3">
                        View Bag
                      </LuxuryButton>
                    </Link>
                    <Link to="/checkout" onClick={closeDrawer}>
                      <LuxuryButton className="w-full px-3">Checkout</LuxuryButton>
                    </Link>
                  </div>
                </div>
              </>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
