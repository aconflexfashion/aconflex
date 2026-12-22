import { LayoutGrid, List, SlidersHorizontal, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LUXURY_EASE, PageTransition } from '../components/motion/MotionPrimitives';
import { ProductCard } from '../components/product/ProductCard';
import { SeoHead } from '../components/seo/SeoHead';
import { LuxuryButton } from '../components/ui/LuxuryButton';
import { EmptyState } from '../components/ui/StateFeedback';
import { catalogService } from '../services/catalogService';
import { storeApi } from '../services/storeApi';
import type { ProductFilterQuery, StoreProduct } from '../types/storefront';

const GENDERS = [
  { label: 'Shop All', value: 'ALL' },
  { label: 'Men', value: 'MEN' },
  { label: 'Women', value: 'WOMEN' },
  { label: 'Unisex', value: 'UNISEX' },
] as const;

const SIZES = ['S', 'M', 'L', 'XL', '48', '50', '52'];
const COLORS = ['Obsidian', 'Charcoal', 'Warm Beige', 'Ivory', 'White', 'Stone'];

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(8);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState<StoreProduct[]>([]);

  const gender = (searchParams.get('gender')?.toUpperCase() as ProductFilterQuery['gender']) || 'ALL';
  const category = searchParams.get('category') || 'all';
  const collection = searchParams.get('collection') || 'all';
  const sort = (searchParams.get('sort') as ProductFilterQuery['sort']) || 'featured';
  const size = searchParams.get('size') || '';
  const color = searchParams.get('color') || '';
  const minPricePkr = searchParams.get('minPrice') || '';
  const maxPricePkr = searchParams.get('maxPrice') || '';
  const inStockOnly = searchParams.get('inStock') === '1';
  const onSaleOnly = searchParams.get('onSale') === '1';
  const isNewOnly = searchParams.get('isNew') === '1';
  const isFeaturedOnly = searchParams.get('isFeatured') === '1';

  const categories = catalogService.getCategories(
    gender === 'MEN' || gender === 'WOMEN' ? gender : undefined
  );
  const collections = catalogService.getCollections(
    gender === 'MEN' || gender === 'WOMEN' ? gender : undefined
  );

  useEffect(() => {
    let active = true;
    setLoading(true);
    const minCents = minPricePkr ? Number(minPricePkr) * 100 : undefined;
    const maxCents = maxPricePkr ? Number(maxPricePkr) * 100 : undefined;

    storeApi
      .getProducts({
        gender,
        category,
        collection,
        size: size || undefined,
        color: color || undefined,
        minPriceCents: minCents,
        maxPriceCents: maxCents,
        inStockOnly,
        onSaleOnly,
        isNewOnly,
        isFeaturedOnly,
        sort,
      })
      .then((res) => {
        if (active) setProducts(res);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [
    gender,
    category,
    collection,
    size,
    color,
    minPricePkr,
    maxPricePkr,
    inStockOnly,
    onSaleOnly,
    isNewOnly,
    isFeaturedOnly,
    sort,
  ]);

  const visibleProducts = products.slice(0, visibleCount);

  const updateParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all' || value === 'ALL') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    if (key === 'gender') {
      next.delete('category');
      next.delete('collection');
    }
    setSearchParams(next);
  };

  const resetFilters = () => setSearchParams({});

  const activeFilters: { key: string; label: string }[] = [];
  if (gender !== 'ALL') activeFilters.push({ key: 'gender', label: `Department: ${gender}` });
  if (category !== 'all') activeFilters.push({ key: 'category', label: `Category: ${category}` });
  if (collection !== 'all') activeFilters.push({ key: 'collection', label: `Collection: ${collection}` });
  if (minPricePkr) activeFilters.push({ key: 'minPrice', label: `Min PKR ${minPricePkr}` });
  if (maxPricePkr) activeFilters.push({ key: 'maxPrice', label: `Max PKR ${maxPricePkr}` });
  if (size) activeFilters.push({ key: 'size', label: `Size: ${size}` });
  if (color) activeFilters.push({ key: 'color', label: `Color: ${color}` });
  if (inStockOnly) activeFilters.push({ key: 'inStock', label: 'In Stock' });
  if (onSaleOnly) activeFilters.push({ key: 'onSale', label: 'On Sale' });
  if (isNewOnly) activeFilters.push({ key: 'isNew', label: 'New Arrivals' });
  if (isFeaturedOnly) activeFilters.push({ key: 'isFeatured', label: 'Featured' });

  const filterPanel = (
    <div className="space-y-6 text-xs">
      {/* Gender Filter */}
      <div>
        <h3 className="mb-2.5 text-[11px] font-medium tracking-[0.18em] text-obsidian uppercase">
          Department
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {GENDERS.map((g) => (
            <button
              key={g.value}
              type="button"
              onClick={() => updateParam('gender', g.value)}
              className={`border px-3 py-1.5 text-[11px] uppercase transition-colors ${
                gender === g.value
                  ? 'border-navy bg-navy text-white'
                  : 'border-stone text-obsidian hover:border-obsidian'
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>

      {/* Category */}
      <div>
        <h3 className="mb-2.5 text-[11px] font-medium tracking-[0.18em] text-obsidian uppercase">
          Category
        </h3>
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => updateParam('category', null)}
            className={`block text-left ${
              category === 'all' ? 'font-medium text-navy underline' : 'text-espresso hover:text-obsidian'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => updateParam('category', cat.slug)}
              className={`block text-left ${
                category === cat.slug
                  ? 'font-medium text-navy underline'
                  : 'text-espresso hover:text-obsidian'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Collection */}
      <div>
        <h3 className="mb-2.5 text-[11px] font-medium tracking-[0.18em] text-obsidian uppercase">
          Collection
        </h3>
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => updateParam('collection', null)}
            className={`block text-left ${
              collection === 'all' ? 'font-medium text-navy underline' : 'text-espresso hover:text-obsidian'
            }`}
          >
            All Collections
          </button>
          {collections.map((col) => (
            <button
              key={col.id}
              type="button"
              onClick={() => updateParam('collection', col.slug)}
              className={`block text-left ${
                collection === col.slug
                  ? 'font-medium text-navy underline'
                  : 'text-espresso hover:text-obsidian'
              }`}
            >
              {col.name}
            </button>
          ))}
        </div>
      </div>

      {/* Min & Max Price (PKR) */}
      <div>
        <h3 className="mb-2.5 text-[11px] font-medium tracking-[0.18em] text-obsidian uppercase">
          Price (PKR)
        </h3>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            placeholder="Min"
            value={minPricePkr}
            onChange={(e) => updateParam('minPrice', e.target.value || null)}
            className="border border-stone bg-white px-2.5 py-1.5 text-xs focus:border-navy focus:outline-none"
          />
          <input
            type="number"
            min="0"
            placeholder="Max"
            value={maxPricePkr}
            onChange={(e) => updateParam('maxPrice', e.target.value || null)}
            className="border border-stone bg-white px-2.5 py-1.5 text-xs focus:border-navy focus:outline-none"
          />
        </div>
      </div>

      {/* Size */}
      <div>
        <h3 className="mb-2.5 text-[11px] font-medium tracking-[0.18em] text-obsidian uppercase">
          Size
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {SIZES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => updateParam('size', size === s ? null : s)}
              className={`border px-2.5 py-1 transition-colors ${
                size === s
                  ? 'border-navy bg-navy text-white'
                  : 'border-stone text-espresso hover:border-obsidian'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Color */}
      <div>
        <h3 className="mb-2.5 text-[11px] font-medium tracking-[0.18em] text-obsidian uppercase">
          Color
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => updateParam('color', color === c ? null : c)}
              className={`border px-2.5 py-1 transition-colors ${
                color === c
                  ? 'border-navy bg-navy text-white'
                  : 'border-stone text-espresso hover:border-obsidian'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Availability, Sale & New */}
      <div className="space-y-2 border-t border-stone pt-4">
        <label className="flex cursor-pointer items-center gap-2 text-espresso">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => updateParam('inStock', e.target.checked ? '1' : null)}
            className="accent-navy"
          />
          <span>In Stock Only</span>
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-espresso">
          <input
            type="checkbox"
            checked={onSaleOnly}
            onChange={(e) => updateParam('onSale', e.target.checked ? '1' : null)}
            className="accent-navy"
          />
          <span>Sale Items Only</span>
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-espresso">
          <input
            type="checkbox"
            checked={isNewOnly}
            onChange={(e) => updateParam('isNew', e.target.checked ? '1' : null)}
            className="accent-obsidian"
          />
          <span>New Arrivals Only</span>
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-espresso">
          <input
            type="checkbox"
            checked={isFeaturedOnly}
            onChange={(e) => updateParam('isFeatured', e.target.checked ? '1' : null)}
            className="accent-obsidian"
          />
          <span>Featured Only</span>
        </label>
      </div>
    </div>
  );

  return (
    <PageTransition className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <SeoHead
        title={
          gender === 'MEN'
            ? "Shop Men's Collection"
            : gender === 'WOMEN'
              ? "Shop Women's Collection"
              : "Shop All Men's & Women's Fashion"
        }
        description="Browse ACONFLEX luxury Men's and Women's clothing. Filter by gender, category, size, colour, and PKR price with nationwide COD & Bank Transfer."
        keywords="ACONFLEX shop, buy menswear Pakistan, buy womenswear Pakistan, luxury fashion online"
        canonicalPath="/shop"
      />
      <div className="flex flex-col justify-between gap-4 border-b border-stone pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-medium tracking-[0.22em] text-espresso uppercase">
            ACONFLEX · {gender === 'ALL' ? 'Combined Catalog' : `${gender} Department`}
          </p>
          <h1 className="mt-2 font-display text-3xl font-light tracking-[0.04em] text-obsidian uppercase sm:text-5xl">
            {gender === 'MEN' ? 'Men’s Collection' : gender === 'WOMEN' ? 'Women’s Collection' : 'Shop All'}
          </h1>
          <p className="mt-2 text-xs tracking-[0.16em] text-espresso uppercase">
            {products.length} {products.length === 1 ? 'Piece' : 'Pieces'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="inline-flex items-center gap-2 border border-stone px-4 py-2 text-xs tracking-[0.14em] text-obsidian uppercase lg:hidden"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filters
          </button>

          <div className="hidden items-center border border-stone sm:flex">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={`p-2 ${viewMode === 'grid' ? 'bg-obsidian text-white' : 'text-espresso'}`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              className={`p-2 ${viewMode === 'list' ? 'bg-obsidian text-white' : 'text-espresso'}`}
            >
              <List className="h-3.5 w-3.5" />
            </button>
          </div>

          <label className="sr-only" htmlFor="shop-sort">Sort products</label>
          <select
            id="shop-sort"
            value={sort}
            onChange={(e) => updateParam('sort', e.target.value)}
            className="border border-stone bg-white px-3.5 py-2 text-xs text-obsidian focus:border-navy focus:outline-none"
          >
            <option value="featured">Sort: Featured</option>
            <option value="newest">Sort: Newest</option>
            <option value="best-selling">Sort: Bestselling</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="name-asc">Name: A to Z</option>
          </select>
        </div>
      </div>

      {/* Active Filter Chips */}
      {activeFilters.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {activeFilters.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => updateParam(f.key, null)}
              className="inline-flex items-center gap-1.5 border border-stone bg-alabaster px-3 py-1 text-[11px] text-obsidian hover:border-navy"
            >
              <span>{f.label}</span>
              <X className="h-3 w-3 text-navy" />
            </button>
          ))}
          <button
            type="button"
            onClick={resetFilters}
            className="ml-2 text-[11px] font-medium tracking-[0.14em] text-navy uppercase underline"
          >
            Clear All
          </button>
        </div>
      )}

      <div className="mt-10 grid gap-10 lg:grid-cols-12">
        <aside className="hidden lg:col-span-3 lg:block">{filterPanel}</aside>

        <div className="lg:col-span-9">
          {loading ? (
            <div className="grid grid-cols-2 gap-6 md:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="animate-pulse space-y-3">
                  <div className="aspect-[3/4] bg-alabaster" />
                  <div className="h-3 w-2/3 bg-alabaster" />
                  <div className="h-3 w-1/3 bg-alabaster" />
                </div>
              ))}
            </div>
          ) : visibleProducts.length === 0 ? (
            <EmptyState
              title="No matching pieces"
              description="Adjust your selected filters to explore more from the collection."
              actionLabel="Clear All Filters"
              onAction={resetFilters}
            />
          ) : (
            <>
              <div
                className={
                  viewMode === 'list'
                    ? 'space-y-6'
                    : 'grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 xl:grid-cols-4'
                }
              >
                {visibleProducts.map((product) => (
                  <ProductCard key={product.id} product={product} layout={viewMode} />
                ))}
              </div>

              {visibleCount < products.length && (
                <div className="mt-12 text-center">
                  <LuxuryButton
                    variant="outline"
                    onClick={() => setVisibleCount((prev) => prev + 8)}
                  >
                    Load More
                  </LuxuryButton>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer with Apply & Clear */}
      <AnimatePresence>
        {mobileFiltersOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setMobileFiltersOpen(false)}
              className="fixed inset-0 bg-obsidian/45"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.25, ease: LUXURY_EASE }}
              className="glass-panel-light relative z-10 flex h-full w-80 max-w-[88vw] flex-col justify-between p-6 shadow-xl"
            >
              <div className="overflow-y-auto pr-1">
                <div className="mb-6 flex items-center justify-between border-b border-stone pb-4">
                  <h2 className="font-display text-lg font-medium tracking-wider uppercase">
                    Filters
                  </h2>
                  <button
                    type="button"
                    onClick={() => setMobileFiltersOpen(false)}
                    aria-label="Close filters"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                {filterPanel}
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3 border-t border-stone pt-4">
                <LuxuryButton
                  variant="outline"
                  onClick={() => {
                    resetFilters();
                    setMobileFiltersOpen(false);
                  }}
                >
                  Clear
                </LuxuryButton>
                <LuxuryButton onClick={() => setMobileFiltersOpen(false)}>Apply</LuxuryButton>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </PageTransition>
  );
}
