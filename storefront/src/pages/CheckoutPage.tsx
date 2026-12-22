import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageTransition } from '../components/motion/MotionPrimitives';
import { LuxuryButton } from '../components/ui/LuxuryButton';
import { EmptyState } from '../components/ui/StateFeedback';
import { useCart } from '../context/CartContext';
import { getActiveCustomer } from './account/AccountAuthPages';
import { storeApi } from '../services/storeApi';
import { formatPKR } from '../utils/currency';
import { getStoreSessionId } from '../utils/session';

type PaymentOption = 'CASH_ON_DELIVERY';

export default function CheckoutPage() {
  const navigate = useNavigate();
  const {
    items,
    subtotalCents,
    discountCents,
    shippingCents,
    totalCents,
    couponCode,
    applyCoupon,
    clearCart,
  } = useCart();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [paymentMethod] = useState<PaymentOption>('CASH_ON_DELIVERY');

  useEffect(() => {
    const customer = getActiveCustomer() as { name?: string; email?: string; phone?: string; token?: string } | null;
    if (customer) {
      if (customer.name) setFullName((v) => v || customer.name!);
      if (customer.email) setEmail((v) => v || customer.email!);
      if (customer.phone) setPhone((v) => v || customer.phone!);
      storeApi.getCustomerAddresses(customer.token).then((list) => {
        const def = list?.find((a) => a.isDefault) ?? list?.[0];
        if (def) {
          setFullName((v) => v || def.recipientName);
          setPhone((v) => v || def.phone);
          setAddress((v) => v || def.line1);
          setCity((v) => v || def.city);
          setPostalCode((v) => v || def.postalCode);
        }
      });
    }
  }, []);
  const [promoInput, setPromoInput] = useState('');
  const [promoNote, setPromoNote] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const validate = () => {
    const next: Record<string, string> = {};
    if (fullName.trim().length < 2) next.fullName = 'Full name is required.';
    if (!/^(\+92|0)?3\d{9}$/.test(phone.replace(/[\s-]/g, ''))) {
      next.phone = 'Enter a valid Pakistani mobile number (e.g. +92 300 1234567).';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'Valid email is required.';
    if (address.trim().length < 5) next.address = 'Complete delivery address is required.';
    if (city.trim().length < 2) next.city = 'City is required.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    setSubmitError(null);

    try {
      const normalizedPhone = phone.replace(/[\s-]/g, '');
      const order = await storeApi.createOrder({
        fullName: fullName.trim(),
        phone: normalizedPhone,
        email: email.trim(),
        address: address.trim(),
        city: city.trim(),
        postalCode: postalCode.trim() || undefined,
        paymentMethod,
        couponCode: couponCode ?? undefined,
        sessionId: getStoreSessionId(),
        items: items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
      });

      clearCart();
      navigate(`/order-confirmation/${order.orderNumber}`, {
        state: {
          totalCents: order.totalCents,
          paymentMethod: 'Cash on Delivery',
          city: city.trim(),
        },
      });
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Unable to submit order. Ensure backend & MySQL database are running.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <EmptyState
          title="No items in your bag"
          description="Explore our collections and add pieces to your bag before checkout."
          actionLabel="Explore Collections"
          onAction={() => navigate('/collections')}
        />
      </div>
    );
  }

  return (
    <PageTransition className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="border-b border-stone pb-6">
        <p className="text-[11px] font-medium tracking-[0.22em] text-navy uppercase">
          Pakistan Express Checkout
        </p>
        <h1 className="mt-2 font-display text-3xl font-light tracking-[0.04em] text-obsidian uppercase sm:text-4xl">
          Checkout
        </h1>
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="mt-10 grid gap-10 lg:grid-cols-12" noValidate>
        <div className="space-y-8 lg:col-span-7">
          <section className="space-y-4">
            <h2 className="text-xs font-medium tracking-[0.18em] text-obsidian uppercase">
              Delivery Information
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="chk-name" className="block text-xs text-espresso uppercase">
                  Full Name *
                </label>
                <input
                  id="chk-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1.5 w-full border border-stone bg-white px-3.5 py-2.5 text-sm text-obsidian focus:border-navy focus:outline-none"
                />
                {errors.fullName && <p className="mt-1 text-xs text-navy">{errors.fullName}</p>}
              </div>

              <div>
                <label htmlFor="chk-phone" className="block text-xs text-espresso uppercase">
                  Mobile Number (+92) *
                </label>
                <input
                  id="chk-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+92 300 1234567"
                  className="mt-1.5 w-full border border-stone bg-white px-3.5 py-2.5 text-sm text-obsidian focus:border-navy focus:outline-none"
                />
                {errors.phone && <p className="mt-1 text-xs text-navy">{errors.phone}</p>}
              </div>
            </div>

            <div>
              <label htmlFor="chk-email" className="block text-xs text-espresso uppercase">
                Email Address *
              </label>
              <input
                id="chk-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 w-full border border-stone bg-white px-3.5 py-2.5 text-sm text-obsidian focus:border-navy focus:outline-none"
              />
              {errors.email && <p className="mt-1 text-xs text-navy">{errors.email}</p>}
            </div>

            <div>
              <label htmlFor="chk-address" className="block text-xs text-espresso uppercase">
                Complete Delivery Address *
              </label>
              <input
                id="chk-address"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House, street, sector / phase"
                className="mt-1.5 w-full border border-stone bg-white px-3.5 py-2.5 text-sm text-obsidian focus:border-navy focus:outline-none"
              />
              {errors.address && <p className="mt-1 text-xs text-navy">{errors.address}</p>}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="chk-city" className="block text-xs text-espresso uppercase">
                  City *
                </label>
                <input
                  id="chk-city"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Lahore, Karachi, Islamabad..."
                  className="mt-1.5 w-full border border-stone bg-white px-3.5 py-2.5 text-sm text-obsidian focus:border-navy focus:outline-none"
                />
                {errors.city && <p className="mt-1 text-xs text-navy">{errors.city}</p>}
              </div>

              <div>
                <label htmlFor="chk-postal" className="block text-xs text-espresso uppercase">
                  Postal Code (Optional)
                </label>
                <input
                  id="chk-postal"
                  type="text"
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  className="mt-1.5 w-full border border-stone bg-white px-3.5 py-2.5 text-sm text-obsidian focus:border-navy focus:outline-none"
                />
              </div>
            </div>
          </section>

          <section className="space-y-4 border-t border-stone pt-8">
            <h2 className="text-xs font-medium tracking-[0.18em] text-obsidian uppercase">
              Payment Method
            </h2>
            <div className="border border-navy bg-alabaster p-4 text-sm">
              <div className="flex items-center gap-2">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="CASH_ON_DELIVERY"
                  checked
                  readOnly
                  className="accent-navy"
                />
                <span className="font-medium text-obsidian">Cash on Delivery (COD)</span>
              </div>
              <p className="mt-1 text-xs text-espresso">
                Pay in cash upon courier arrival anywhere in Pakistan.
              </p>
            </div>
          </section>
        </div>

        <aside className="lg:col-span-5">
          <div className="border border-stone bg-alabaster p-7">
            <h2 className="font-display text-xl font-normal text-obsidian uppercase">
              Order Summary
            </h2>

            <div className="mt-5 divide-y divide-stone">
              {items.map((item) => (
                <div key={item.variantId} className="flex justify-between py-3 text-xs">
                  <div>
                    <p className="font-medium text-obsidian">
                      {item.productName} × {item.quantity}
                    </p>
                    <p className="text-espresso">
                      {item.colorName} · Size {item.size}
                    </p>
                  </div>
                  <span className="text-obsidian">
                    {formatPKR(item.unitPriceCents * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 flex gap-2">
              <input
                type="text"
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value)}
                placeholder="Coupon code"
                className="min-w-0 flex-1 border border-stone bg-white px-3 py-2 text-xs text-obsidian focus:border-navy focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  const res = applyCoupon(promoInput);
                  setPromoNote(res.message);
                }}
                className="border border-obsidian px-4 py-2 text-[11px] tracking-[0.14em] uppercase hover:border-navy hover:bg-navy hover:text-white"
              >
                Apply
              </button>
            </div>
            {promoNote && <p className="mt-2 text-xs text-navy">{promoNote}</p>}
            {couponCode && <p className="mt-1 text-xs text-espresso">Active code: {couponCode}</p>}

            <div className="mt-5 space-y-2 border-t border-stone pt-4 text-sm text-espresso">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="text-obsidian">{formatPKR(subtotalCents)}</span>
              </div>
              {discountCents > 0 && (
                <div className="flex justify-between text-navy">
                  <span>Discount</span>
                  <span>-{formatPKR(discountCents)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Delivery Charges</span>
                <span className="text-obsidian">
                  {shippingCents === 0 ? 'Complimentary' : formatPKR(shippingCents)}
                </span>
              </div>
              <div className="flex justify-between border-t border-stone pt-3 text-base font-medium text-obsidian">
                <span>Total</span>
                <span>{formatPKR(totalCents)}</span>
              </div>
            </div>

            {submitError && (
              <p role="alert" className="mt-4 border border-navy/30 bg-navy/5 p-3 text-xs text-navy">
                {submitError}
              </p>
            )}

            <LuxuryButton type="submit" disabled={submitting} className="mt-6 w-full">
              {submitting ? 'Placing Order...' : 'Place Order'}
            </LuxuryButton>
          </div>
        </aside>
      </form>
    </PageTransition>
  );
}
