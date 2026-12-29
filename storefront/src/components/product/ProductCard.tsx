import { Check, Eye, Flame, Heart, Minus, Plus, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { getEffectivePriceCents, isProductInStock } from '../../services/catalogService';
import type { StoreProduct } from '../../types/storefront';
import { formatPKR } from '../../utils/currency';
import { LUXURY_EASE } from '../motion/MotionPrimitives';
import { Tilt3D } from '../motion/Tilt3D';
import { EditorialImage } from '../ui/EditorialImage';
import { LuxuryButton } from '../ui/LuxuryButton';

interface ProductCardProps {
  product: StoreProduct;
  showQuickAdd?: boolean;
  layout?: 'grid' | 'list';
  contextSticker?: 'BEST SELLER' | 'TRENDING' | 'NEW YEAR';
}

export function ProductCard({
  product,
  showQuickAdd = true,
  layout = 'grid',
  contextSticker,
}: ProductCardProps) {
  const { addItem } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const [quickSizeOpen, setQuickSizeOpen] = useState(false);
  const [quickViewOpen, setQuickViewOpen] = useState(false);
  const [quickImgIdx, setQuickImgIdx] = useState(0);
  const [quickQty, setQuickQty] = useState(1);
  const [quickAdded, setQuickAdded] = useState(false);

  const wishlisted = isWishlisted(product.id);
  const inStock = isProductInStock(product);
  const effectivePrice = getEffectivePriceCents(product);
  const hasSale = product.salePriceCents != null && product.salePriceCents < product.priceCents;

  const uniqueColors = useMemo(
    () => Array.from(new Map(product.variants.map((v) => [v.colorName, v.colorHex])).entries()),
    [product.variants]
  );
  const uniqueSizes = useMemo(
    () => Array.from(new Set(product.variants.map((v) => v.size))),
    [product.variants]
  );

  const inStockVariants = product.variants.filter((v) => v.stockQuantity > 0);
  const firstAvail = inStockVariants[0] ?? product.variants[0];
  const [selectedColor, setSelectedColor] = useState(firstAvail?.colorName ?? '');
  const [selectedSize, setSelectedSize] = useState(firstAvail?.size ?? '');

  const selectedQuickVariant =
    product.variants.find((v) => v.colorName === selectedColor && v.size === selectedSize) ??
    inStockVariants[0];

  const handleOpenQuickView = () => {
    setQuickImgIdx(0);
    setQuickQty(1);
    setQuickAdded(false);
    if (firstAvail) {
      setSelectedColor(firstAvail.colorName);
      setSelectedSize(firstAvail.size);
    }
    setQuickViewOpen(true);
  };

  const quickViewModal = createPortal(
    <AnimatePresence>
      {quickViewOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label={`Quick view ${product.name}`}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setQuickViewOpen(false)}
            className="fixed inset-0 bg-obsidian/65 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.24, ease: LUXURY_EASE }}
            className="relative z-10 grid max-h-[92vh] w-full max-w-3xl gap-6 overflow-y-auto border border-stone bg-white p-5 shadow-2xl sm:grid-cols-12 sm:p-7"
          >
            <button
              type="button"
              onClick={() => setQuickViewOpen(false)}
              aria-label="Close quick view"
              className="absolute top-4 right-4 z-10 flex h-8 w-8 items-center justify-center border border-stone bg-white text-espresso transition-colors hover:border-obsidian hover:text-obsidian"
            >
              <XIcon />
            </button>

            {/* Left: Multi-Image Preview Gallery */}
            <div className="sm:col-span-5">
              <div className="relative aspect-[3/4] overflow-hidden bg-alabaster">
                <EditorialImage
                  src={product.images[quickImgIdx] ?? product.images[0]}
                  alt={product.name}
                  className="h-full w-full object-cover transition-all duration-300"
                />
                {hasSale && (
                  <span className="absolute top-2.5 left-2.5 bg-gold px-2.5 py-1 text-[9px] font-semibold tracking-[0.16em] text-obsidian uppercase">
                    Sale
                  </span>
                )}
              </div>

              {product.images.length > 1 && (
                <div className="mt-2.5 grid grid-cols-4 gap-2">
                  {product.images.slice(0, 4).map((img, idx) => (
                    <button
                      key={img + idx}
                      type="button"
                      onClick={() => setQuickImgIdx(idx)}
                      className={`aspect-[3/4] overflow-hidden border transition-opacity ${
                        quickImgIdx === idx
                          ? 'border-navy opacity-100'
                          : 'border-stone opacity-65 hover:opacity-100'
                      }`}
                    >
                      <EditorialImage
                        src={img}
                        alt={`${product.name} view ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right: Advanced Preview Controls */}
            <div className="flex flex-col justify-between sm:col-span-7">
              <div>
                <p className="text-[10px] font-medium tracking-[0.22em] text-gold uppercase">
                  {product.gender} · {product.categoryName}
                </p>
                <h3 className="mt-1.5 font-display text-2xl font-light text-obsidian">
                  {product.name}
                </h3>

                <div className="mt-2.5 flex items-baseline gap-2.5">
                  <span className="text-base font-semibold text-obsidian">
                    {formatPKR(effectivePrice)}
                  </span>
                  {hasSale && (
                    <span className="text-xs text-espresso line-through">
                      {formatPKR(product.priceCents)}
                    </span>
                  )}
                </div>

                <p className="mt-3 text-xs leading-relaxed text-espresso">
                  {product.description}
                </p>

                {/* Color Swatches */}
                {uniqueColors.length > 0 && (
                  <div className="mt-5">
                    <p className="text-[10px] tracking-[0.18em] text-obsidian uppercase">
                      Color: <span className="text-espresso">{selectedColor}</span>
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {uniqueColors.map(([name, hex]) => (
                        <button
                          key={name}
                          type="button"
                          onClick={() => setSelectedColor(name)}
                          aria-label={`Select color ${name}`}
                          className={`h-6 w-6 rounded-full border-2 transition-transform ${
                            selectedColor === name
                              ? 'scale-110 border-navy ring-1 ring-navy ring-offset-2'
                              : 'border-stone hover:scale-105'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* Size Selector */}
                {uniqueSizes.length > 0 && (
                  <div className="mt-4">
                    <div className="flex items-center justify-between">
                      <p className="text-[10px] tracking-[0.18em] text-obsidian uppercase">
                        Size: <span className="text-espresso">{selectedSize}</span>
                      </p>
                      {selectedQuickVariant && (
                        <span
                          className={`text-[10px] font-medium ${
                            selectedQuickVariant.stockQuantity <= 0
                              ? 'text-red-600'
                              : selectedQuickVariant.stockQuantity <= 5
                                ? 'text-gold'
                                : 'text-espresso'
                          }`}
                        >
                          {selectedQuickVariant.stockQuantity <= 0
                            ? 'Out of stock'
                            : selectedQuickVariant.stockQuantity <= 5
                              ? `Only ${selectedQuickVariant.stockQuantity} left`
                              : 'In stock'}
                        </span>
                      )}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {uniqueSizes.map((sz) => {
                        const v = product.variants.find(
                          (item) => item.colorName === selectedColor && item.size === sz
                        );
                        const avail = (v?.stockQuantity ?? 0) > 0;
                        return (
                          <button
                            key={sz}
                            type="button"
                            disabled={!v}
                            onClick={() => setSelectedSize(sz)}
                            className={`min-w-[44px] border px-3 py-1.5 text-xs transition-colors ${
                              selectedSize === sz
                                ? 'border-navy bg-navy text-white'
                                : avail
                                  ? 'border-stone text-obsidian hover:border-navy'
                                  : 'border-stone/50 text-espresso/40 line-through'
                            }`}
                          >
                            {sz}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Quantity + Wishlist */}
                <div className="mt-5 flex items-center gap-3">
                  <div className="inline-flex items-center border border-stone">
                    <button
                      type="button"
                      onClick={() => setQuickQty((q) => Math.max(1, q - 1))}
                      aria-label="Decrease quantity"
                      className="flex h-9 w-9 items-center justify-center text-obsidian hover:bg-alabaster"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-8 text-center text-xs font-medium text-obsidian">
                      {quickQty}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setQuickQty((q) =>
                          Math.min(selectedQuickVariant?.stockQuantity || 10, q + 1)
                        )
                      }
                      aria-label="Increase quantity"
                      className="flex h-9 w-9 items-center justify-center text-obsidian hover:bg-alabaster"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleWishlist(product.id)}
                    className="inline-flex h-9 items-center gap-1.5 border border-stone px-3 text-[10px] font-medium tracking-[0.14em] text-obsidian uppercase transition-colors hover:border-navy"
                  >
                    <Heart className={`h-3.5 w-3.5 ${wishlisted ? 'fill-navy text-navy' : ''}`} />
                    {wishlisted ? 'Saved' : 'Save'}
                  </button>
                </div>
              </div>

              <div className="mt-6 space-y-3 border-t border-stone pt-4">
                <div className="grid grid-cols-2 gap-3">
                  <LuxuryButton
                    disabled={!selectedQuickVariant || selectedQuickVariant.stockQuantity <= 0}
                    onClick={() => {
                      if (!selectedQuickVariant || selectedQuickVariant.stockQuantity <= 0) return;
                      addItem(product, selectedQuickVariant, quickQty);
                      setQuickAdded(true);
                      window.setTimeout(() => {
                        setQuickAdded(false);
                        setQuickViewOpen(false);
                      }, 750);
                    }}
                  >
                    {quickAdded ? (
                      <span className="inline-flex items-center gap-1.5">
                        <Check className="h-3.5 w-3.5" /> Added
                      </span>
                    ) : (
                      'Add to Bag'
                    )}
                  </LuxuryButton>
                  <Link to={`/product/${product.slug}`} onClick={() => setQuickViewOpen(false)}>
                    <LuxuryButton variant="outline" className="w-full">
                      Full Details
                    </LuxuryButton>
                  </Link>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-espresso">
                  <span className="inline-flex items-center gap-1">
                    <Truck className="h-3 w-3 text-gold" /> Free Delivery &gt; PKR 25k
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="h-3 w-3 text-gold" /> 14-Day Exchange
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );

  if (layout === 'list') {
    return (
      <>
        <article className="flex flex-col gap-5 border-b border-stone pb-6 sm:flex-row">
          <Link
            to={`/product/${product.slug}`}
            className="aspect-[3/4] w-full shrink-0 overflow-hidden bg-alabaster sm:w-44"
          >
            <EditorialImage
              src={product.images[0]}
              alt={product.name}
              className="h-full w-full object-cover"
            />
          </Link>

          <div className="flex flex-1 flex-col justify-between">
            <div>
              <p className="text-[10px] font-medium tracking-[0.18em] text-gold uppercase">
                {product.gender} · {product.categoryName}
              </p>
              <Link to={`/product/${product.slug}`}>
                <h3 className="mt-1 font-display text-xl text-obsidian hover:text-navy">
                  {product.name}
                </h3>
              </Link>
              <p className="mt-2 max-w-xl text-xs leading-relaxed text-espresso">
                {product.description}
              </p>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-baseline gap-2.5">
                <span className="text-sm font-medium text-obsidian">{formatPKR(effectivePrice)}</span>
                {hasSale && (
                  <span className="text-xs text-espresso line-through">
                    {formatPKR(product.priceCents)}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <LuxuryButton variant="outline" onClick={handleOpenQuickView}>
                  Quick View
                </LuxuryButton>
                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id)}
                  aria-label="Toggle wishlist"
                  className="flex h-10 w-10 items-center justify-center border border-stone hover:border-navy"
                >
                  <Heart className={`h-4 w-4 ${wishlisted ? 'fill-navy text-navy' : ''}`} />
                </button>
              </div>
            </div>
          </div>
        </article>
        {quickViewModal}
      </>
    );
  }

  const showBestSeller =
    contextSticker === 'BEST SELLER' || product.badges.includes('BEST_SELLER');
  const showTrending = contextSticker === 'TRENDING';

  return (
    <>
      <article className="group flex flex-col">
        <Tilt3D maxTilt={10} scaleOnHover={1.025} glare className="w-full">
          <div className="relative aspect-[3/4] w-full overflow-hidden border border-gold/20 bg-alabaster shadow-[0_18px_40px_-18px_rgba(0,0,0,0.65)] transition-colors duration-300 group-hover:border-gold/55">
          <Link to={`/product/${product.slug}`} className="block h-full w-full">
            <EditorialImage
              src={product.images[0]}
              alt={product.name}
              fallbackLabel={product.categoryName}
              className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.04]"
            />
            {product.images[1] && (
              <EditorialImage
                src={product.images[1]}
                alt={`${product.name} alternate view`}
                fallbackLabel={product.categoryName}
                className="absolute inset-0 h-full w-full object-cover object-center opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              />
            )}
          </Link>

          {/* Stickers / Luxury Badges (3D elevated) */}
          <div
            style={{ transform: 'translateZ(26px)' }}
            className="pointer-events-none absolute top-2.5 left-2.5 z-30 flex flex-col items-start gap-1"
          >
            {showTrending && (
              <span className="inline-flex items-center gap-1 bg-navy px-2.5 py-0.5 text-[9px] font-semibold tracking-[0.16em] text-gold uppercase shadow-xs">
                <Flame className="h-2.5 w-2.5" />
                Trending
              </span>
            )}
            {showBestSeller && (
              <span className="inline-flex items-center gap-1 bg-obsidian px-2.5 py-0.5 text-[9px] font-semibold tracking-[0.16em] text-gold uppercase shadow-xs">
                <Sparkles className="h-2.5 w-2.5" />
                Best Seller
              </span>
            )}
            {product.badges.includes('NEW') && (
              <span className="bg-white/95 px-2 py-0.5 text-[9px] font-semibold tracking-[0.16em] text-obsidian uppercase">
                New
              </span>
            )}
            {product.badges.includes('SALE') && (
              <span className="bg-gold px-2 py-0.5 text-[9px] font-semibold tracking-[0.16em] text-obsidian uppercase">
                Sale
              </span>
            )}
          </div>

          {/* Touch-friendly Wishlist + Quick View (White BG + Blue Icon, 3D elevated) */}
          <div
            style={{ transform: 'translateZ(28px)' }}
            className="absolute top-2.5 right-2.5 z-30 flex flex-col gap-1.5"
          >
            <motion.button
              type="button"
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.9 }}
              transition={{ duration: 0.16, ease: LUXURY_EASE }}
              onClick={() => toggleWishlist(product.id)}
              aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
              className="flex h-8 w-8 items-center justify-center !bg-white !text-[#101D35] shadow-md transition-colors duration-200 hover:!bg-gold hover:!text-[#090A0D]"
            >
              <Heart
                className={`h-4 w-4 stroke-[1.75] transition-colors ${
                  wishlisted ? 'fill-[#101D35] text-[#101D35]' : 'text-[#101D35]'
                }`}
              />
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.9 }}
              transition={{ duration: 0.16, ease: LUXURY_EASE }}
              onClick={handleOpenQuickView}
              aria-label={`Quick view ${product.name}`}
              className="flex h-8 w-8 items-center justify-center !bg-white !text-[#101D35] shadow-md transition-all duration-200 lg:opacity-0 lg:group-hover:opacity-100 hover:!bg-gold hover:!text-[#090A0D]"
            >
              <Eye className="h-4 w-4 stroke-[1.75]" />
            </motion.button>
          </div>

          {/* Quick Add (3D elevated) */}
          {showQuickAdd && (
            <div
              style={{ transform: 'translateZ(26px)' }}
              className="absolute inset-x-2.5 bottom-2.5 z-30 transition-all duration-200 lg:opacity-0 lg:group-hover:opacity-100 lg:focus-within:opacity-100"
            >
              {!inStock ? (
                <div className="!bg-white/95 py-1.5 text-center text-[10px] tracking-[0.16em] !text-[#101D35] uppercase">
                  Sold Out
                </div>
              ) : quickSizeOpen ? (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.18, ease: LUXURY_EASE }}
                  className="!bg-white/95 p-2 shadow-lg backdrop-blur-md"
                >
                  <p className="mb-1.5 text-center text-[9px] font-semibold tracking-[0.16em] !text-[#101D35] uppercase">
                    Select Size
                  </p>
                  <div className="flex flex-wrap justify-center gap-1">
                    {inStockVariants.map((variant) => (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => {
                          addItem(product, variant, 1);
                          setQuickSizeOpen(false);
                        }}
                        className="border border-stone/60 px-2 py-1 text-[10px] font-medium !text-[#101D35] transition-colors hover:border-[#101D35] hover:!bg-[#101D35] hover:!text-white"
                      >
                        {variant.size}
                      </button>
                    ))}
                  </div>
                </motion.div>
              ) : (
                <motion.button
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setQuickSizeOpen(true)}
                  className="flex w-full items-center justify-center gap-1.5 !bg-white/95 py-2 text-[10px] font-semibold tracking-[0.16em] !text-[#101D35] uppercase shadow-md transition-colors duration-200 hover:!bg-[#101D35] hover:!text-white"
                >
                  <Plus className="h-3 w-3" />
                  Quick Add
                </motion.button>
              )}
            </div>
          )}
          </div>
        </Tilt3D>

        <div className="mt-3 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] font-medium tracking-[0.14em] text-espresso uppercase">
              {product.gender} · {product.categoryName}
            </p>
            <Link to={`/product/${product.slug}`} className="block">
              <h3 className="mt-0.5 truncate text-sm font-normal text-obsidian transition-colors hover:text-navy">
                {product.name}
              </h3>
            </Link>
          </div>

          <div className="shrink-0 text-right">
            <p className="text-xs font-medium tracking-wide text-obsidian">
              {formatPKR(effectivePrice)}
            </p>
            {hasSale && (
              <p className="text-[11px] text-espresso line-through">
                {formatPKR(product.priceCents)}
              </p>
            )}
          </div>
        </div>

        {uniqueColors.length > 0 && (
          <div className="mt-2 flex items-center gap-1.5" aria-label="Available colors">
            {uniqueColors.map(([name, hex]) => (
              <span
                key={name}
                title={name}
                className="h-2.5 w-2.5 rounded-full border border-stone"
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
        )}
      </article>
      {quickViewModal}
    </>
  );
}

function XIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}
