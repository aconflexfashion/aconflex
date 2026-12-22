import { Eye, Heart, Plus } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { getEffectivePriceCents, isProductInStock } from '../../services/catalogService';
import type { StoreProduct } from '../../types/storefront';
import { formatPKR } from '../../utils/currency';
import { LUXURY_EASE } from '../motion/MotionPrimitives';
import { EditorialImage } from '../ui/EditorialImage';
import { LuxuryButton } from '../ui/LuxuryButton';

interface ProductCardProps {
  product: StoreProduct;
  showQuickAdd?: boolean;
  layout?: 'grid' | 'list';
}

export function ProductCard({
  product,
  showQuickAdd = true,
  layout = 'grid',
}: ProductCardProps) {
  const { addItem } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const [quickSizeOpen, setQuickSizeOpen] = useState(false);
  const [quickViewOpen, setQuickViewOpen] = useState(false);

  const wishlisted = isWishlisted(product.id);
  const inStock = isProductInStock(product);
  const effectivePrice = getEffectivePriceCents(product);
  const hasSale = product.salePriceCents != null && product.salePriceCents < product.priceCents;

  const uniqueColors = Array.from(
    new Map(product.variants.map((v) => [v.colorName, v.colorHex])).entries()
  );

  const inStockVariants = product.variants.filter((v) => v.stockQuantity > 0);
  const [selectedVariantId, setSelectedVariantId] = useState(inStockVariants[0]?.id ?? '');

  const selectedQuickVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? inStockVariants[0];

  const quickViewModal = createPortal(
    <AnimatePresence>
      {quickViewOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Quick view ${product.name}`}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setQuickViewOpen(false)}
            className="fixed inset-0 bg-obsidian/60 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.22, ease: LUXURY_EASE }}
            className="relative z-10 grid w-full max-w-2xl gap-6 border border-stone bg-white p-6 shadow-2xl sm:grid-cols-12"
          >
            <button
              type="button"
              onClick={() => setQuickViewOpen(false)}
              aria-label="Close quick view"
              className="absolute top-4 right-4 text-espresso hover:text-obsidian"
            >
              <XIcon />
            </button>

            <div className="aspect-[3/4] overflow-hidden bg-alabaster sm:col-span-5">
              <EditorialImage
                src={product.images[0]}
                alt={product.name}
                className="h-full w-full object-cover"
              />
            </div>

            <div className="flex flex-col justify-between sm:col-span-7">
              <div>
                <p className="text-[10px] font-medium tracking-[0.2em] text-gold uppercase">
                  {product.gender} · {product.categoryName}
                </p>
                <h3 className="mt-1 font-display text-2xl font-light text-obsidian">
                  {product.name}
                </h3>
                <div className="mt-2 flex items-baseline gap-2.5">
                  <span className="text-sm font-medium text-obsidian">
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

                {inStockVariants.length > 0 && (
                  <div className="mt-5">
                    <p className="text-[10px] tracking-[0.16em] text-obsidian uppercase">
                      Select Variant
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {inStockVariants.map((variant) => (
                        <button
                          key={variant.id}
                          type="button"
                          onClick={() => setSelectedVariantId(variant.id)}
                          className={`border px-2.5 py-1 text-xs ${
                            selectedQuickVariant?.id === variant.id
                              ? 'border-navy bg-navy text-white'
                              : 'border-stone text-obsidian hover:border-navy'
                          }`}
                        >
                          {variant.colorName} · {variant.size}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3">
                <LuxuryButton
                  disabled={!selectedQuickVariant}
                  onClick={() => {
                    if (!selectedQuickVariant) return;
                    addItem(product, selectedQuickVariant, 1);
                    setQuickViewOpen(false);
                  }}
                >
                  Add to Bag
                </LuxuryButton>
                <Link to={`/product/${product.slug}`} onClick={() => setQuickViewOpen(false)}>
                  <LuxuryButton variant="outline" className="w-full">
                    Full Details
                  </LuxuryButton>
                </Link>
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
                <LuxuryButton variant="outline" onClick={() => setQuickViewOpen(true)}>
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

  return (
    <>
      <article className="group flex flex-col">
        <div className="relative aspect-[3/4] w-full overflow-hidden bg-alabaster">
          <Link to={`/product/${product.slug}`} className="block h-full w-full">
            <EditorialImage
              src={product.images[0]}
              alt={product.name}
              fallbackLabel={product.categoryName}
              className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03]"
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

          {/* Badges */}
          <div className="pointer-events-none absolute top-2.5 left-2.5 flex flex-col gap-1">
            {product.badges.includes('NEW') && (
              <span className="bg-obsidian px-2 py-0.5 text-[9px] font-medium tracking-[0.16em] text-white uppercase">
                New
              </span>
            )}
            {product.badges.includes('SALE') && (
              <span className="bg-gold px-2 py-0.5 text-[9px] font-semibold tracking-[0.16em] text-obsidian uppercase">
                Sale
              </span>
            )}
            {product.badges.includes('BEST_SELLER') && (
              <span className="bg-white/95 px-2 py-0.5 text-[9px] font-medium tracking-[0.14em] text-obsidian uppercase">
                Bestseller
              </span>
            )}
          </div>

          {/* Touch-friendly Wishlist + Quick View */}
          <div className="absolute top-2.5 right-2.5 flex flex-col gap-1.5">
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              transition={{ duration: 0.15, ease: LUXURY_EASE }}
              onClick={() => toggleWishlist(product.id)}
              aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
              className="flex h-8 w-8 items-center justify-center bg-white/90 text-obsidian backdrop-blur-sm transition-colors duration-150 hover:bg-white"
            >
              <Heart
                className={`h-4 w-4 stroke-[1.5] transition-colors ${
                  wishlisted ? 'fill-navy text-navy' : 'text-obsidian'
                }`}
              />
            </motion.button>

            <button
              type="button"
              onClick={() => setQuickViewOpen(true)}
              aria-label={`Quick view ${product.name}`}
              className="flex h-8 w-8 items-center justify-center bg-white/90 text-obsidian backdrop-blur-sm transition-all duration-150 lg:opacity-0 lg:group-hover:opacity-100 hover:bg-white"
            >
              <Eye className="h-4 w-4 stroke-[1.5]" />
            </button>
          </div>

          {/* Quick Add */}
          {showQuickAdd && (
            <div className="absolute inset-x-2.5 bottom-2.5 transition-opacity duration-200 lg:opacity-0 lg:group-hover:opacity-100 lg:focus-within:opacity-100">
              {!inStock ? (
                <div className="bg-white/95 py-1.5 text-center text-[10px] tracking-[0.16em] text-espresso uppercase">
                  Sold Out
                </div>
              ) : quickSizeOpen ? (
                <div className="glass-panel-light p-2">
                  <p className="mb-1.5 text-center text-[9px] tracking-[0.16em] text-espresso uppercase">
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
                        className="border border-stone px-2 py-1 text-[10px] text-obsidian transition-colors hover:border-navy hover:bg-navy hover:text-white"
                      >
                        {variant.size}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setQuickSizeOpen(true)}
                  className="flex w-full items-center justify-center gap-1.5 bg-white/95 py-2 text-[10px] font-medium tracking-[0.16em] text-obsidian uppercase backdrop-blur-sm transition-colors duration-150 hover:bg-navy hover:text-white"
                >
                  <Plus className="h-3 w-3" />
                  Quick Add
                </button>
              )}
            </div>
          )}
        </div>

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
