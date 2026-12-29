import { Camera, Check, ChevronDown, Heart, Minus, Plus, Ruler, Share2, ShieldCheck, Star, Truck, X, ZoomIn } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { LUXURY_EASE, PageTransition } from '../components/motion/MotionPrimitives';
import { Tilt3D } from '../components/motion/Tilt3D';
import { ProductCard } from '../components/product/ProductCard';
import { SeoHead } from '../components/seo/SeoHead';
import { EditorialImage } from '../components/ui/EditorialImage';
import { LuxuryButton } from '../components/ui/LuxuryButton';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useRecentlyViewed } from '../hooks/useRecentlyViewed';
import { catalogService, getEffectivePriceCents } from '../services/catalogService';
import { storeApi } from '../services/storeApi';
import type { ProductReview, StoreProduct } from '../types/storefront';
import { formatPKR } from '../utils/currency';
import { getStoreSessionId } from '../utils/session';

export default function ProductDetailPage() {
  const { slug = '' } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState<StoreProduct | undefined>(() =>
    catalogService.getProductBySlug(slug)
  );

  const [pdpRecs, setPdpRecs] = useState<{
    similarProducts: StoreProduct[];
    frequentlyBoughtTogether: StoreProduct[];
    customersAlsoViewed: StoreProduct[];
  } | null>(null);

  useEffect(() => {
    let active = true;
    const localProd = catalogService.getProductBySlug(slug);
    setProduct(localProd);
    const sid = getStoreSessionId();
    if (localProd) {
      storeApi.trackRecommendationEvent({
        sessionId: sid,
        productId: localProd.id,
        eventType: 'VIEW',
        section: 'pdp',
      });
    }
    if (slug) {
      storeApi.getProductBySlug(slug).then((liveProd) => {
        if (active && liveProd) {
          setProduct(liveProd);
          storeApi.trackRecommendationEvent({
            sessionId: sid,
            productId: liveProd.id,
            eventType: 'VIEW',
            section: 'pdp',
          });
        }
      });
      storeApi.getProductRecommendations(slug, sid).then((res) => {
        if (active && res) {
          setPdpRecs({
            similarProducts: res.similarProducts,
            frequentlyBoughtTogether: res.frequentlyBoughtTogether,
            customersAlsoViewed: res.customersAlsoViewed,
          });
        }
      });
    }
    return () => {
      active = false;
    };
  }, [slug]);

  const { addItem } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [openAccordion, setOpenAccordion] = useState<'material' | 'care' | 'shipping' | null>('material');

  const [localReviews, setLocalReviews] = useState<ProductReview[]>([]);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewName, setReviewName] = useState('');
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewBody, setReviewBody] = useState('');
  const [reviewImageUrl, setReviewImageUrl] = useState<string | null>(null);
  const [lightboxReviewImg, setLightboxReviewImg] = useState<string | null>(null);
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewFeedback, setReviewFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(
    null
  );

  useEffect(() => {
    try {
      const raw = localStorage.getItem(`aconflex_reviews_${slug}`);
      setLocalReviews(raw ? (JSON.parse(raw) as ProductReview[]) : []);
    } catch {
      setLocalReviews([]);
    }
    setReviewFeedback(null);
  }, [slug]);

  useEffect(() => {
    setSelectedImageIdx(0);
    setQuantity(1);
    if (product && product.variants.length > 0) {
      const firstAvailable = product.variants.find((v) => v.stockQuantity > 0) ?? product.variants[0]!;
      setSelectedColor(firstAvailable.colorName);
      setSelectedSize(firstAvailable.size);
    }
  }, [product]);

  const colors = useMemo(() => {
    if (!product) return [];
    return Array.from(
      new Map(product.variants.map((v) => [v.colorName, v.colorHex])).entries()
    );
  }, [product]);

  const sizes = useMemo(() => {
    if (!product) return [];
    return Array.from(new Set(product.variants.map((v) => v.size)));
  }, [product]);

  const selectedVariant = useMemo(() => {
    if (!product) return undefined;
    return product.variants.find(
      (v) => v.colorName === selectedColor && v.size === selectedSize
    );
  }, [product, selectedColor, selectedSize]);

  const handleSelectColor = (colorName: string) => {
    setSelectedColor(colorName);
    const matching = product?.colorImages?.find(
      (ci) => ci.colorName.toLowerCase() === colorName.toLowerCase()
    );
    if (matching && product) {
      const idx = product.images.indexOf(matching.url);
      if (idx >= 0) setSelectedImageIdx(idx);
    }
  };

  if (!product) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center">
        <h1 className="font-serif text-3xl text-obsidian">Piece Not Found</h1>
        <p className="mt-3 text-sm text-espresso">
          This garment may have been archived or moved to another collection.
        </p>
        <Link to="/shop" className="mt-6 inline-block">
          <LuxuryButton variant="outline">Return to Shop</LuxuryButton>
        </Link>
      </div>
    );
  }

  const effectivePrice = getEffectivePriceCents(product, selectedVariant?.priceCents);
  const hasSale = product.salePriceCents != null && product.salePriceCents < product.priceCents;
  const inStock = (selectedVariant?.stockQuantity ?? 0) > 0;
  const wishlisted = isWishlisted(product.id);
  const related = catalogService.getRelatedProducts(product, 4);
  const { products: recentlyViewed, removeView, clearViews } = useRecentlyViewed(product.slug);

  const handleAddToCart = () => {
    if (!selectedVariant || !inStock) return;
    addItem(product, selectedVariant, quantity);
  };

  const handleBuyNow = () => {
    if (!selectedVariant || !inStock) return;
    addItem(product, selectedVariant, quantity);
    navigate('/checkout');
  };

  return (
    <PageTransition className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <SeoHead
        title={`${product.name} — ${product.gender} ${product.categoryName}`}
        description={`${product.name} (${product.subtitle}). ${product.description} ${product.fabricDetails}.`}
        keywords={`${product.name}, ${product.categoryName}, ${product.gender} fashion Pakistan, ${product.keywords.join(', ')}, ACONFLEX`}
        canonicalPath={`/product/${product.slug}`}
        imageUrl={product.images[0]}
        type="product"
        jsonLd={[
          {
            '@context': 'https://schema.org',
            '@type': 'Product',
            name: product.name,
            image: product.images,
            description: product.description,
            sku: product.skuPrefix,
            brand: { '@type': 'Brand', name: 'ACONFLEX' },
            offers: {
              '@type': 'Offer',
              priceCurrency: 'PKR',
              price: Math.round(effectivePrice / 100),
              availability: inStock
                ? 'https://schema.org/InStock'
                : 'https://schema.org/OutOfStock',
            },
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: window.location.origin },
              {
                '@type': 'ListItem',
                position: 2,
                name: product.categoryName,
                item: `${window.location.origin}/shop?category=${product.categorySlug}`,
              },
              { '@type': 'ListItem', position: 3, name: product.name },
            ],
          },
        ]}
      />
      <nav aria-label="Breadcrumb" className="mb-8 text-xs text-espresso">
        <Link to="/" className="hover:text-obsidian">Home</Link>
        <span className="mx-2">/</span>
        <Link to={`/shop?category=${product.categorySlug}`} className="hover:text-obsidian">
          {product.categoryName}
        </Link>
        <span className="mx-2">/</span>
        <span className="text-obsidian">{product.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-12">
        {/* Image Gallery (3D Interactive Stage) */}
        <div className="lg:col-span-7">
          <Tilt3D maxTilt={6} scaleOnHover={1.01} glare>
            <div className="relative aspect-[3/4] overflow-hidden border border-gold/25 bg-alabaster shadow-2xl">
              <AnimatePresence mode="wait">
                <motion.div
                  key={selectedImageIdx}
                  initial={{ opacity: 0.4 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0.4 }}
                  transition={{ duration: 0.25, ease: LUXURY_EASE }}
                  className="h-full w-full"
                >
                  <EditorialImage
                    src={product.images[selectedImageIdx]}
                    alt={product.name}
                    priority
                    className="h-full w-full object-cover"
                  />
                </motion.div>
              </AnimatePresence>
              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                aria-label="Zoom image"
                style={{ transform: 'translateZ(26px)' }}
                className="absolute right-4 bottom-4 z-30 flex h-9 w-9 items-center justify-center !bg-white !text-[#101D35] shadow-md transition-colors hover:!bg-gold hover:!text-[#090A0D]"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
            </div>
          </Tilt3D>

          {product.images.length > 1 && (
            <div className="mt-4 grid grid-cols-4 gap-3">
              {product.images.map((img, idx) => (
                <button
                  key={img + idx}
                  type="button"
                  onClick={() => setSelectedImageIdx(idx)}
                  className={`aspect-[3/4] overflow-hidden border ${
                    selectedImageIdx === idx ? 'border-obsidian' : 'border-stone opacity-70 hover:opacity-100'
                  }`}
                >
                  <EditorialImage src={img} alt={`${product.name} ${idx + 1}`} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info (Sticky on Desktop) */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 lg:self-start">
          <p className="text-[11px] font-medium tracking-[0.2em] text-navy uppercase">
            {product.gender} · {product.categoryName} · SKU {selectedVariant?.sku ?? product.skuPrefix}
          </p>
          <h1 className="mt-2 font-serif text-3xl font-normal text-obsidian sm:text-4xl">
            {product.name}
          </h1>
          <p className="mt-1 text-sm text-espresso">{product.subtitle}</p>

          {(() => {
            const merged = [...localReviews, ...(product.reviews ?? [])].filter(
              (r, i, arr) => arr.findIndex((x) => x.id === r.id) === i
            );
            const count = merged.length;
            const avg =
              count > 0
                ? Math.round((merged.reduce((s, r) => s + r.rating, 0) / count) * 10) / 10
                : 0;
            return (
              <a
                href="#reviews"
                className="mt-3 inline-flex items-center gap-2 text-xs text-obsidian/80 transition-colors hover:text-navy"
              >
                <span className="flex items-center gap-0.5 text-gold">
                  {Array.from({ length: 5 }).map((_, idx) => (
                    <Star
                      key={idx}
                      className={`h-3.5 w-3.5 ${
                        idx < Math.round(avg) ? 'fill-gold text-gold' : 'text-stone'
                      }`}
                    />
                  ))}
                </span>
                <span>
                  {count > 0 ? `${avg.toFixed(1)} (${count} ${count === 1 ? 'review' : 'reviews'})` : 'No reviews yet · Be the first to review'}
                </span>
              </a>
            );
          })()}

          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-xl font-medium text-obsidian">
              {formatPKR(effectivePrice)}
            </span>
            {hasSale && (
              <span className="text-sm text-espresso/60 line-through">
                {formatPKR(product.priceCents)}
              </span>
            )}
          </div>

          <p className="mt-5 text-sm leading-relaxed text-espresso">{product.description}</p>

          {/* Color Selection */}
          <div className="mt-7">
            <p className="text-xs tracking-[0.16em] text-obsidian uppercase">
              Finish: <span className="text-espresso">{selectedColor}</span>
            </p>
            <div className="mt-2.5 flex gap-2.5">
              {colors.map(([name, hex]) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => handleSelectColor(name)}
                  aria-label={`Select color ${name}`}
                  className={`h-7 w-7 rounded-full border-2 ${
                    selectedColor === name ? 'border-obsidian ring-1 ring-obsidian ring-offset-2' : 'border-stone'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          {/* Size Selection */}
          <div className="mt-6">
            <div className="flex items-center justify-between">
              <p className="text-xs tracking-[0.16em] text-obsidian uppercase">
                Size: <span className="text-espresso">{selectedSize}</span>
              </p>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(true)}
                className="inline-flex items-center gap-1 text-xs text-espresso underline underline-offset-4 hover:text-obsidian"
              >
                <Ruler className="h-3.5 w-3.5" />
                Size Guide
              </button>
            </div>

            <div className="mt-2.5 grid grid-cols-4 gap-2">
              {sizes.map((sizeOpt) => {
                const variantForSize = product.variants.find(
                  (v) => v.colorName === selectedColor && v.size === sizeOpt
                );
                const available = (variantForSize?.stockQuantity ?? 0) > 0;
                const active = selectedSize === sizeOpt;

                return (
                  <button
                    key={sizeOpt}
                    type="button"
                    disabled={!variantForSize}
                    onClick={() => setSelectedSize(sizeOpt)}
                    className={`border py-2.5 text-xs transition-colors ${
                      active
                        ? 'border-obsidian bg-obsidian text-ivory'
                        : available
                          ? 'border-stone text-obsidian hover:border-obsidian'
                          : 'border-stone/50 text-espresso/40 line-through'
                    }`}
                  >
                    {sizeOpt}
                  </button>
                );
              })}
            </div>

            <p className="mt-2.5 text-xs text-espresso">
              {!selectedVariant
                ? 'This color and size combination is unavailable.'
                : inStock
                  ? `In stock (${selectedVariant.stockQuantity} available)`
                  : 'Out of stock in this variant'}
            </p>
          </div>

          {/* Quantity & Actions */}
          <div className="mt-6 flex items-center gap-4">
            <div className="inline-flex items-center border border-stone">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="px-3 py-3 text-obsidian hover:bg-alabaster"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="px-4 text-sm text-obsidian">{quantity}</span>
              <button
                type="button"
                onClick={() =>
                  setQuantity((q) => Math.min(selectedVariant?.stockQuantity ?? 1, q + 1))
                }
                disabled={!inStock || quantity >= (selectedVariant?.stockQuantity ?? 1)}
                aria-label="Increase quantity"
                className="px-3 py-3 text-obsidian hover:bg-alabaster disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              aria-label="Toggle wishlist"
              className="flex h-11 w-11 items-center justify-center border border-stone text-obsidian hover:border-obsidian"
            >
              <Heart className={`h-4 w-4 ${wishlisted ? 'fill-obsidian' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(window.location.href);
                setCopiedLink(true);
                window.setTimeout(() => setCopiedLink(false), 1800);
              }}
              aria-label="Share product link"
              className="flex h-11 items-center gap-1.5 border border-stone px-3.5 text-[10px] font-medium tracking-[0.16em] text-obsidian uppercase hover:border-obsidian"
            >
              {copiedLink ? <Check className="h-3.5 w-3.5 text-gold" /> : <Share2 className="h-3.5 w-3.5" />}
              {copiedLink ? 'Copied' : 'Share'}
            </button>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <LuxuryButton
              onClick={() => {
                handleAddToCart();
                setAddedFeedback(true);
                window.setTimeout(() => setAddedFeedback(false), 1400);
              }}
              disabled={!inStock || !selectedVariant}
              className="w-full"
            >
              {!inStock ? 'Out of Stock' : addedFeedback ? 'Added to Bag ✓' : 'Add to Bag'}
            </LuxuryButton>
            <LuxuryButton
              variant="outline"
              onClick={handleBuyNow}
              disabled={!inStock || !selectedVariant}
              className="w-full"
            >
              Buy Now
            </LuxuryButton>
          </div>

          {/* Interactive Details & Policies Accordions */}
          <div className="mt-8 divide-y divide-stone border-y border-stone text-xs">
            <div>
              <button
                type="button"
                onClick={() => setOpenAccordion(openAccordion === 'material' ? null : 'material')}
                className="flex w-full items-center justify-between py-4 text-left font-medium tracking-[0.14em] text-obsidian uppercase"
              >
                <span>Material, Fit &amp; Provenance</span>
                <ChevronDown className={`h-4 w-4 transition-transform ${openAccordion === 'material' ? 'rotate-180' : ''}`} />
              </button>
              {openAccordion === 'material' && (
                <p className="pb-4 text-espresso">
                  {product.fabricDetails}
                  {product.fitType ? ` · ${product.fitType}` : ''}
                  {product.countryOfOrigin ? ` · ${product.countryOfOrigin}` : ''}
                </p>
              )}
            </div>

            <div>
              <button
                type="button"
                onClick={() => setOpenAccordion(openAccordion === 'care' ? null : 'care')}
                className="flex w-full items-center justify-between py-4 text-left font-medium tracking-[0.14em] text-obsidian uppercase"
              >
                <span>Garment Care</span>
                <ChevronDown className={`h-4 w-4 transition-transform ${openAccordion === 'care' ? 'rotate-180' : ''}`} />
              </button>
              {openAccordion === 'care' && (
                <p className="pb-4 text-espresso">{product.careInstructions}</p>
              )}
            </div>

            <div>
              <button
                type="button"
                onClick={() => setOpenAccordion(openAccordion === 'shipping' ? null : 'shipping')}
                className="flex w-full items-center justify-between py-4 text-left font-medium tracking-[0.14em] text-obsidian uppercase"
              >
                <span>Delivery &amp; 14-Day Exchange</span>
                <ChevronDown className={`h-4 w-4 transition-transform ${openAccordion === 'shipping' ? 'rotate-180' : ''}`} />
              </button>
              {openAccordion === 'shipping' && (
                <div className="space-y-2.5 pb-4 text-espresso">
                  <div className="flex items-start gap-2.5">
                    <Truck className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                    <span>Complimentary express shipping across Pakistan on orders over PKR 25,000. Dispatched within 24 hours.</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                    <span>14-day complimentary returns and size exchanges in unworn condition.</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Reviews & Ratings */}
      <section id="reviews" className="mt-20 border-t border-stone pt-14">
        {(() => {
          const allReviews = [...localReviews, ...(product.reviews ?? [])].filter(
            (r, i, arr) => arr.findIndex((x) => x.id === r.id) === i
          );
          const totalCount = allReviews.length;
          const avgRating =
            totalCount > 0
              ? Math.round((allReviews.reduce((s, r) => s + r.rating, 0) / totalCount) * 10) / 10
              : 0;

          const handleReviewSubmit = async (e: FormEvent) => {
            e.preventDefault();
            if (!reviewName.trim() || !reviewTitle.trim() || !reviewBody.trim()) {
              setReviewFeedback({
                type: 'err',
                msg: 'Please enter your name, review title, and comment.',
              });
              return;
            }
            setReviewSubmitting(true);
            setReviewFeedback(null);
            const payload = {
              authorName: reviewName.trim(),
              rating: reviewRating,
              title: reviewTitle.trim(),
              body: reviewBody.trim(),
            };
            const created = await storeApi.submitProductReview(product.slug, payload);
            const finalReview: ProductReview = created
              ? { ...created, imageUrl: reviewImageUrl }
              : {
                  id: `local-${Date.now()}`,
                  authorName: payload.authorName,
                  rating: payload.rating,
                  title: payload.title,
                  body: payload.body,
                  imageUrl: reviewImageUrl,
                  dateLabel: new Date().toLocaleDateString('en-US', {
                    month: 'long',
                    year: 'numeric',
                  }),
                  verified: false,
                };

            const nextLocal = [finalReview, ...localReviews];
            setLocalReviews(nextLocal);
            try {
              localStorage.setItem(`aconflex_reviews_${slug}`, JSON.stringify(nextLocal));
            } catch {
              // ignore storage quota
            }
            setReviewName('');
            setReviewTitle('');
            setReviewBody('');
            setReviewImageUrl(null);
            setReviewRating(5);
            setReviewSubmitting(false);
            setReviewFeedback({
              type: 'ok',
              msg: 'Thank you. Your rating and review have been published.',
            });
          };

          return (
            <>
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-[11px] font-medium tracking-[0.22em] text-gold uppercase">
                    Ratings &amp; Reviews
                  </p>
                  <h2 className="mt-1 font-serif text-3xl font-normal text-obsidian">
                    Client Reviews ({totalCount})
                  </h2>
                </div>
                {totalCount > 0 && (
                  <div className="flex items-center gap-3 border border-stone bg-alabaster/40 px-4 py-2.5">
                    <span className="font-display text-2xl font-light text-obsidian">
                      {avgRating.toFixed(1)}
                    </span>
                    <div>
                      <div className="flex gap-0.5 text-gold">
                        {Array.from({ length: 5 }).map((_, idx) => (
                          <Star
                            key={idx}
                            className={`h-3.5 w-3.5 ${
                              idx < Math.round(avgRating) ? 'fill-gold text-gold' : 'text-stone'
                            }`}
                          />
                        ))}
                      </div>
                      <p className="text-[11px] text-espresso">Based on {totalCount} reviews</p>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-8 grid gap-10 lg:grid-cols-12">
                {/* Write a Review Form */}
                <form
                  onSubmit={handleReviewSubmit}
                  className="border border-stone bg-alabaster/30 p-6 lg:col-span-5"
                >
                  <h3 className="text-xs font-medium tracking-[0.2em] text-obsidian uppercase">
                    Write a Review
                  </h3>
                  <div className="mt-4">
                    <label className="block text-[11px] tracking-[0.16em] text-espresso uppercase">
                      Your Rating
                    </label>
                    <div className="mt-2 flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setReviewRating(star)}
                          aria-label={`Rate ${star} out of 5 stars`}
                          className="p-0.5 transition-transform hover:scale-110"
                        >
                          <Star
                            className={`h-5 w-5 ${
                              star <= reviewRating ? 'fill-gold text-gold' : 'text-stone'
                            }`}
                          />
                        </button>
                      ))}
                      <span className="ml-2 text-xs text-espresso">{reviewRating} / 5</span>
                    </div>
                  </div>

                  <div className="mt-4">
                    <label className="block text-[11px] tracking-[0.16em] text-espresso uppercase">
                      Your Name
                    </label>
                    <input
                      type="text"
                      value={reviewName}
                      onChange={(e) => setReviewName(e.target.value)}
                      placeholder="e.g. Ahmed Khan"
                      className="mt-1.5 w-full border border-stone bg-white px-3.5 py-2.5 text-sm text-obsidian focus:border-navy focus:outline-none"
                    />
                  </div>

                  <div className="mt-4">
                    <label className="block text-[11px] tracking-[0.16em] text-espresso uppercase">
                      Review Title
                    </label>
                    <input
                      type="text"
                      value={reviewTitle}
                      onChange={(e) => setReviewTitle(e.target.value)}
                      placeholder="e.g. Exceptional fabric and tailored fit"
                      className="mt-1.5 w-full border border-stone bg-white px-3.5 py-2.5 text-sm text-obsidian focus:border-navy focus:outline-none"
                    />
                  </div>

                  <div className="mt-4">
                    <label className="block text-[11px] tracking-[0.16em] text-espresso uppercase">
                      Your Review
                    </label>
                    <textarea
                      rows={3}
                      value={reviewBody}
                      onChange={(e) => setReviewBody(e.target.value)}
                      placeholder="Share your experience with quality, fit, and finish..."
                      className="mt-1.5 w-full border border-stone bg-white px-3.5 py-2.5 text-sm text-obsidian focus:border-navy focus:outline-none"
                    />
                  </div>

                  <div className="mt-4">
                    <label className="block text-[11px] tracking-[0.16em] text-espresso uppercase">
                      Add Photo (JPG / PNG / WebP · Optional)
                    </label>
                    <div className="mt-1.5 flex items-center gap-3">
                      <label className="inline-flex cursor-pointer items-center gap-2 border border-stone bg-white px-3.5 py-2 text-xs text-obsidian transition-colors hover:border-navy">
                        <Camera className="h-3.5 w-3.5 text-navy" />
                        <span>{reviewImageUrl ? 'Change Photo' : 'Upload Photo'}</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="sr-only"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const reader = new FileReader();
                            reader.onload = () => {
                              const img = new Image();
                              img.onload = () => {
                                const maxDim = 800;
                                const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
                                const canvas = document.createElement('canvas');
                                canvas.width = Math.round(img.width * scale);
                                canvas.height = Math.round(img.height * scale);
                                const ctx = canvas.getContext('2d');
                                if (ctx) {
                                  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                                  setReviewImageUrl(canvas.toDataURL('image/jpeg', 0.82));
                                }
                              };
                              img.src = String(reader.result);
                            };
                            reader.readAsDataURL(file);
                          }}
                        />
                      </label>
                      {reviewImageUrl && (
                        <div className="relative h-12 w-12 overflow-hidden border border-stone">
                          <img
                            src={reviewImageUrl}
                            alt="Review preview"
                            className="h-full w-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => setReviewImageUrl(null)}
                            aria-label="Remove photo"
                            className="absolute top-0 right-0 bg-obsidian/80 p-0.5 text-white"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {reviewFeedback && (
                    <p
                      className={`mt-3 text-xs ${
                        reviewFeedback.type === 'ok' ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {reviewFeedback.msg}
                    </p>
                  )}

                  <LuxuryButton
                    type="submit"
                    disabled={reviewSubmitting}
                    className="mt-5 w-full justify-center"
                  >
                    {reviewSubmitting ? 'Submitting...' : 'Submit Review'}
                  </LuxuryButton>
                </form>

                {/* Review List */}
                <div className="lg:col-span-7">
                  {allReviews.length === 0 ? (
                    <div className="border border-stone/70 bg-alabaster/20 p-8 text-center">
                      <p className="text-sm text-espresso">
                        No reviews yet for this piece. Share your rating and feedback using the form.
                      </p>
                    </div>
                  ) : (
                    <div className="grid gap-4">
                      {allReviews.map((rev) => (
                        <div key={rev.id} className="border border-stone bg-alabaster/40 p-6">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex gap-1 text-gold">
                              {Array.from({ length: rev.rating }).map((_, idx) => (
                                <Star key={idx} className="h-3.5 w-3.5 fill-gold text-gold" />
                              ))}
                            </div>
                            {rev.verified && (
                              <span className="text-[10px] tracking-[0.16em] text-navy uppercase">
                                Verified Client
                              </span>
                            )}
                          </div>
                          <h3 className="mt-3 font-serif text-xl text-obsidian">{rev.title}</h3>
                          <p className="mt-2 text-sm text-espresso">{rev.body}</p>
                          {rev.imageUrl && (
                            <button
                              type="button"
                              onClick={() => setLightboxReviewImg(rev.imageUrl ?? null)}
                              className="mt-3 block h-24 w-24 overflow-hidden border border-stone transition-transform hover:scale-105"
                            >
                              <img
                                src={rev.imageUrl}
                                alt={`Client photo by ${rev.authorName}`}
                                className="h-full w-full object-cover"
                              />
                            </button>
                          )}
                          <p className="mt-4 text-xs text-espresso/80">
                            {rev.authorName} · {rev.dateLabel}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              {lightboxReviewImg && (
                <div
                  role="dialog"
                  aria-modal="true"
                  onClick={() => setLightboxReviewImg(null)}
                  className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/85 p-6"
                >
                  <button
                    type="button"
                    onClick={() => setLightboxReviewImg(null)}
                    aria-label="Close review photo"
                    className="absolute top-6 right-6 bg-white p-2 text-obsidian"
                  >
                    <X className="h-5 w-5" />
                  </button>
                  <img
                    src={lightboxReviewImg}
                    alt="Customer review"
                    className="max-h-[85vh] max-w-full border border-gold/40 object-contain"
                  />
                </div>
              )}
            </>
          );
        })()}
      </section>

      {/* Smart PDP Recommendations */}
      {pdpRecs &&
        [
          { title: 'Similar Products', items: pdpRecs.similarProducts, key: 'pdp_similar' },
          { title: 'Frequently Bought Together', items: pdpRecs.frequentlyBoughtTogether, key: 'pdp_fbt' },
          { title: 'Customers Also Viewed', items: pdpRecs.customersAlsoViewed, key: 'pdp_also_viewed' },
        ]
          .filter((sec) => sec.items.length > 0)
          .map((sec) => (
            <section key={sec.key} className="mt-16 border-t border-stone pt-14">
              <h2 className="font-display text-2xl font-light tracking-[0.04em] text-obsidian uppercase">
                {sec.title}
              </h2>
              <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
                {sec.items.map((item) => (
                  <div
                    key={`${sec.key}-${item.id}`}
                    onClick={() =>
                      storeApi.trackRecommendationEvent({
                        sessionId: getStoreSessionId(),
                        productId: item.id,
                        eventType: 'CLICK',
                        section: sec.key,
                      })
                    }
                  >
                    <ProductCard product={item} />
                  </div>
                ))}
              </div>
            </section>
          ))}

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-20 border-t border-stone pt-14">
          <h2 className="font-display text-2xl font-light tracking-[0.04em] text-obsidian uppercase">
            Related Pieces
          </h2>
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed Products (Removable) */}
      {recentlyViewed.length > 0 && (
        <section className="mt-16 border-t border-stone pt-14">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-light tracking-[0.04em] text-obsidian uppercase">
              Recently Viewed
            </h2>
            <button
              type="button"
              onClick={clearViews}
              className="text-[11px] tracking-[0.16em] text-espresso uppercase underline underline-offset-4 hover:text-obsidian"
            >
              Clear All
            </button>
          </div>
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
            {recentlyViewed.slice(0, 4).map((item) => (
              <div key={item.id} className="relative">
                <button
                  type="button"
                  onClick={() => removeView(item.slug)}
                  aria-label={`Remove ${item.name} from recently viewed`}
                  className="absolute top-2 left-2 z-20 flex h-7 w-7 items-center justify-center bg-white/90 text-obsidian shadow hover:bg-obsidian hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
                <ProductCard product={item} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Image Zoom Modal */}
      {zoomOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/85 p-4"
          onClick={() => setZoomOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Zoomed product image"
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label="Close zoom"
            className="absolute top-6 right-6 text-ivory"
          >
            <X className="h-6 w-6" />
          </button>
          <img
            src={product.images[selectedImageIdx]}
            alt={product.name}
            className="max-h-[90vh] max-w-full object-contain"
          />
        </div>
      )}

      {/* Size Guide Modal */}
      {sizeGuideOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Size guide"
        >
          <div className="w-full max-w-lg border border-stone bg-white p-8 shadow-2xl">
            <div className="flex items-center justify-between border-b border-stone pb-4">
              <h3 className="font-display text-xl font-medium tracking-wider uppercase text-obsidian">
                Tailoring Size Guide
              </h3>
              <button type="button" onClick={() => setSizeGuideOpen(false)} aria-label="Close size guide">
                <X className="h-5 w-5" />
              </button>
            </div>
            <table className="mt-5 w-full text-left text-xs">
              <thead className="border-b border-stone text-espresso uppercase">
                <tr>
                  <th className="py-2">EU / IT</th>
                  <th className="py-2">Alpha</th>
                  <th className="py-2">Chest (cm)</th>
                  <th className="py-2">Waist (cm)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone/60 text-obsidian">
                <tr><td className="py-2.5">46</td><td>S</td><td>92–95</td><td>78–81</td></tr>
                <tr><td className="py-2.5">48</td><td>M</td><td>96–99</td><td>82–85</td></tr>
                <tr><td className="py-2.5">50</td><td>L</td><td>100–103</td><td>86–89</td></tr>
                <tr><td className="py-2.5">52</td><td>XL</td><td>104–107</td><td>90–93</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </PageTransition>
  );
}
