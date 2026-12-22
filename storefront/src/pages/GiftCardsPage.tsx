import { Check, Gift, Sparkles } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { PageTransition, RevealSection } from '../components/motion/MotionPrimitives';
import { SeoHead } from '../components/seo/SeoHead';
import { LuxuryButton } from '../components/ui/LuxuryButton';
import { useCart } from '../context/CartContext';
import type { ProductVariantOption, StoreProduct } from '../types/storefront';
import { formatPKR } from '../utils/currency';

const PRESET_AMOUNTS_PKR = [10000, 25000, 50000, 100000];

export default function GiftCardsPage() {
  const { addItem } = useCart();
  const [amountPkr, setAmountPkr] = useState<number>(25000);
  const [customInput, setCustomInput] = useState<string>('');
  const [recipientName, setRecipientName] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [senderName, setSenderName] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState(false);

  const effectivePkr = customInput.trim() ? Number(customInput) : amountPkr;
  const validAmount = Number.isFinite(effectivePkr) && effectivePkr >= 2000 && effectivePkr <= 500000;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setAdded(false);

    if (!validAmount) {
      setError('Please select or enter an amount between PKR 2,000 and PKR 500,000.');
      return;
    }
    if (!recipientName.trim() || !recipientEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail.trim())) {
      setError('Please provide a valid recipient name and email address.');
      return;
    }

    const priceCents = Math.round(effectivePkr * 100);
    const giftProduct: StoreProduct = {
      id: `gift-card-${effectivePkr}`,
      slug: 'gift-cards',
      skuPrefix: 'ACX-GIFT',
      gender: 'UNISEX',
      name: `ACONFLEX® Digital Gift Card (${recipientName.trim()})`,
      subtitle: `To: ${recipientEmail.trim()}`,
      description: message.trim() || 'ACONFLEX® Digital Privilege Gift Card',
      fabricDetails: 'Digital Privilege Card',
      careInstructions: 'Delivered electronically',
      priceCents,
      salePriceCents: null,
      currency: 'PKR',
      categorySlug: 'gift-cards',
      categoryName: 'Gift Cards',
      collectionSlugs: [],
      images: ['/aconflex-logo.png'],
      variants: [],
      badges: [],
      status: 'ACTIVE',
      isFeatured: false,
      isNewArrival: false,
      isBestSeller: false,
      rating: 5,
      reviewCount: 0,
      reviews: [],
      keywords: ['gift card', 'aconflex'],
    };
    const giftVariant: ProductVariantOption = {
      id: `gift-${effectivePkr}-${Date.now()}`,
      sku: `ACX-GIFT-${effectivePkr}`,
      size: 'Digital',
      colorName: 'Midnight Gold',
      colorHex: '#C5A45D',
      priceCents,
      stockQuantity: 10,
    };
    addItem(giftProduct, giftVariant, 1);

    setAdded(true);
  };

  return (
    <PageTransition>
      <SeoHead
        title="Digital Gift Cards"
        description="Send an ACONFLEX® Midnight Luxury Digital Gift Card. Redeemable across Men's and Women's collections in Pakistan."
        keywords="ACONFLEX gift card, luxury fashion gift card Pakistan, menswear gift card, womenswear gift card"
        canonicalPath="/gift-cards"
      />

      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <RevealSection className="border-b border-stone pb-8">
          <p className="text-[11px] font-medium tracking-[0.26em] text-gold uppercase">
            Private Gifting
          </p>
          <h1 className="mt-2 font-display text-3xl font-light tracking-[0.04em] text-obsidian uppercase sm:text-5xl">
            ACONFLEX® Gift Cards
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-espresso">
            Offer the privilege of personal selection across our Men’s and Women’s tailoring,
            outerwear, and silk ateliers.
          </p>
        </RevealSection>

        <div className="mt-12 grid gap-12 lg:grid-cols-12">
          {/* Live Card Preview */}
          <div className="lg:col-span-6">
            <div className="relative aspect-[1.6/1] w-full overflow-hidden border border-gold/40 bg-gradient-to-br from-obsidian via-navy to-obsidian p-7 text-white shadow-xl sm:p-10">
              <div className="pointer-events-none absolute -top-20 -right-20 h-60 w-60 rounded-full bg-gold/10 blur-2xl" />
              <div className="relative flex h-full flex-col justify-between">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-display text-lg tracking-[0.28em] text-white uppercase sm:text-xl">
                      ACONFLEX®
                    </p>
                    <p className="mt-1 text-[9px] tracking-[0.26em] text-gold uppercase">
                      Digital Privilege Card
                    </p>
                  </div>
                  <Gift className="h-6 w-6 text-gold" strokeWidth={1.3} />
                </div>

                <div>
                  <p className="text-[10px] tracking-[0.22em] text-white/60 uppercase">
                    Value
                  </p>
                  <p className="mt-1 font-display text-3xl font-light tracking-[0.04em] text-gold sm:text-4xl">
                    {validAmount ? formatPKR(effectivePkr * 100) : 'PKR —'}
                  </p>
                </div>

                <div className="flex items-end justify-between border-t border-white/15 pt-4 text-xs">
                  <div>
                    <p className="text-[9px] tracking-[0.2em] text-white/55 uppercase">
                      Prepared For
                    </p>
                    <p className="mt-0.5 font-medium text-white">
                      {recipientName.trim() || 'Valued Recipient'}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[9px] tracking-[0.2em] text-white/55 uppercase">
                      From
                    </p>
                    <p className="mt-0.5 text-white/90">{senderName.trim() || 'ACONFLEX® Client'}</p>
                  </div>
                </div>
              </div>
            </div>

            {message.trim() && (
              <div className="mt-4 border border-stone bg-alabaster/50 p-4 text-xs italic text-espresso">
                “{message.trim()}”
              </div>
            )}

            <div className="mt-6 grid gap-3 border border-stone bg-alabaster/30 p-5 text-xs text-espresso sm:grid-cols-3">
              <div>
                <p className="font-medium text-obsidian uppercase tracking-[0.14em]">Instant Delivery</p>
                <p className="mt-1">Dispatched digitally with order confirmation.</p>
              </div>
              <div>
                <p className="font-medium text-obsidian uppercase tracking-[0.14em]">No Expiry</p>
                <p className="mt-1">Valid across all seasonal collections.</p>
              </div>
              <div>
                <p className="font-medium text-obsidian uppercase tracking-[0.14em]">Men &amp; Women</p>
                <p className="mt-1">Redeemable storewide on any garment.</p>
              </div>
            </div>
          </div>

          {/* Gift Card Configuration Form */}
          <form onSubmit={handleSubmit} className="space-y-6 lg:col-span-6">
            <div>
              <label className="block text-[11px] font-medium tracking-[0.2em] text-obsidian uppercase">
                Select Denomination (PKR)
              </label>
              <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {PRESET_AMOUNTS_PKR.map((amt) => {
                  const active = !customInput.trim() && amountPkr === amt;
                  return (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => {
                        setAmountPkr(amt);
                        setCustomInput('');
                      }}
                      className={`border py-3 text-xs font-medium tracking-wider transition-colors ${
                        active
                          ? 'border-navy bg-navy text-white'
                          : 'border-stone bg-white text-obsidian hover:border-navy'
                      }`}
                    >
                      PKR {amt.toLocaleString('en-PK')}
                    </button>
                  );
                })}
              </div>
              <div className="mt-3">
                <input
                  type="number"
                  min={2000}
                  max={500000}
                  value={customInput}
                  onChange={(e) => setCustomInput(e.target.value)}
                  placeholder="Or enter custom amount in PKR (e.g. 15000)"
                  className="w-full border border-stone bg-white px-4 py-3 text-xs text-obsidian placeholder:text-espresso/70 focus:border-navy focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] font-medium tracking-[0.18em] text-obsidian uppercase">
                  Recipient Name *
                </label>
                <input
                  type="text"
                  required
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="e.g. Zainab Ali"
                  className="mt-1.5 w-full border border-stone bg-white px-4 py-3 text-xs text-obsidian focus:border-navy focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium tracking-[0.18em] text-obsidian uppercase">
                  Recipient Email *
                </label>
                <input
                  type="email"
                  required
                  value={recipientEmail}
                  onChange={(e) => setRecipientEmail(e.target.value)}
                  placeholder="recipient@example.com"
                  className="mt-1.5 w-full border border-stone bg-white px-4 py-3 text-xs text-obsidian focus:border-navy focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium tracking-[0.18em] text-obsidian uppercase">
                Your Name
              </label>
              <input
                type="text"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="e.g. Hamza Khan"
                className="mt-1.5 w-full border border-stone bg-white px-4 py-3 text-xs text-obsidian focus:border-navy focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium tracking-[0.18em] text-obsidian uppercase">
                Personal Note (Optional)
              </label>
              <textarea
                rows={3}
                maxLength={240}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write a personal note for the recipient..."
                className="mt-1.5 w-full border border-stone bg-white px-4 py-3 text-xs text-obsidian focus:border-navy focus:outline-none"
              />
            </div>

            {error && (
              <p role="alert" className="text-xs text-red-700">
                {error}
              </p>
            )}

            {added && (
              <p className="inline-flex items-center gap-2 text-xs text-emerald-700">
                <Check className="h-4 w-4" />
                Digital Gift Card added to your shopping bag.
              </p>
            )}

            <LuxuryButton type="submit" className="w-full justify-center">
              <Sparkles className="h-3.5 w-3.5 text-gold" />
              <span>Add Gift Card to Bag</span>
            </LuxuryButton>
          </form>
        </div>
      </div>
    </PageTransition>
  );
}
