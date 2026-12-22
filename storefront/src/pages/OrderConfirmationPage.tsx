import { CheckCircle2 } from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { PageTransition } from '../components/motion/MotionPrimitives';
import { LuxuryButton } from '../components/ui/LuxuryButton';
import { formatPKR } from '../utils/currency';

export default function OrderConfirmationPage() {
  const { orderNumber = '' } = useParams();
  const location = useLocation();
  const state = location.state as {
    totalCents?: number;
    paymentMethod?: string;
    city?: string;
  } | null;

  return (
    <PageTransition className="mx-auto max-w-2xl px-4 py-20 text-center">
      <CheckCircle2 className="mx-auto h-11 w-11 text-navy" />
      <p className="mt-4 text-[11px] font-medium tracking-[0.24em] text-navy uppercase">
        Order Confirmed
      </p>
      <h1 className="mt-2 font-display text-3xl font-light tracking-[0.04em] text-obsidian uppercase sm:text-4xl">
        Thank You for Your Order
      </h1>
      <p className="mt-4 text-sm leading-relaxed text-espresso">
        Order Reference: <strong className="font-medium text-obsidian">{orderNumber}</strong>
      </p>

      {state?.totalCents != null && (
        <div className="mx-auto mt-6 max-w-md border border-stone bg-alabaster p-5 text-xs text-espresso space-y-2">
          <div className="flex justify-between">
            <span>Total Amount</span>
            <span className="font-medium text-obsidian">{formatPKR(state.totalCents)}</span>
          </div>
          {state.paymentMethod && (
            <div className="flex justify-between">
              <span>Payment Method</span>
              <span className="text-obsidian">{state.paymentMethod}</span>
            </div>
          )}
          {state.city && (
            <div className="flex justify-between">
              <span>Destination City</span>
              <span className="text-obsidian">{state.city}</span>
            </div>
          )}
        </div>
      )}

      <div className="mt-9 flex justify-center gap-4">
        <Link to="/collections">
          <LuxuryButton variant="outline">Continue Exploring</LuxuryButton>
        </Link>
      </div>
    </PageTransition>
  );
}
