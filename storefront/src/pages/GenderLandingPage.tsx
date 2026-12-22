import { ArrowRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ImageClipReveal,
  PageTransition,
  RevealSection,
  StaggerGrid,
  StaggerItem,
} from '../components/motion/MotionPrimitives';
import { ProductCard } from '../components/product/ProductCard';
import { SeoHead } from '../components/seo/SeoHead';
import { EditorialImage } from '../components/ui/EditorialImage';
import { catalogService } from '../services/catalogService';
import { storeApi } from '../services/storeApi';
import type { StoreCategory, StoreCollection, StoreProduct } from '../types/storefront';

export default function GenderLandingPage({ gender }: { gender: 'MEN' | 'WOMEN' }) {
  const isMen = gender === 'MEN';
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const [categories, setCategories] = useState<StoreCategory[]>(() =>
    catalogService.getCategories(gender)
  );
  const [collections, setCollections] = useState<StoreCollection[]>(() =>
    catalogService.getCollections(gender)
  );
  const [products, setProducts] = useState<StoreProduct[]>(() =>
    catalogService.queryProducts({ gender })
  );

  useEffect(() => {
    setSelectedCategory('all');
    storeApi.getBootstrap(gender).then((data) => {
      if (!data) return;
      if (data.categories.length > 0) setCategories(data.categories);
      if (data.collections.length > 0) setCollections(data.collections);
    });
    storeApi.getProducts({ gender }).then((live) => {
      if (live.length > 0) setProducts(live);
    });
  }, [gender]);

  const filteredProducts =
    selectedCategory === 'all'
      ? products
      : products.filter((p) => p.categorySlug === selectedCategory);
  const newArrivals = products.filter((p) => p.isNewArrival).slice(0, 4);
  const bestSellers = products.filter((p) => p.isBestSeller).slice(0, 4);

  return (
    <PageTransition>
      <SeoHead
        title={isMen ? "Men's Luxury Tailoring & Essentials" : "Women's Luxury Atelier & Tailoring"}
        description={
          isMen
            ? "Explore ACONFLEX Men's collection: cashmere overcoats, virgin wool blazers, cotton poplin dress shirts, and pleated flannel trousers."
            : "Explore ACONFLEX Women's collection: belted double-faced wool coats, mulberry silk crepe midi dresses, and tailored blazers."
        }
        keywords={
          isMen
            ? 'ACONFLEX Men, menswear Pakistan, men blazer, cashmere overcoat, dress shirt, pleated trouser'
            : 'ACONFLEX Women, womenswear Pakistan, silk midi dress, wool coat, tailored blazer'
        }
        canonicalPath={isMen ? '/men' : '/women'}
      />

      {/* Dedicated Men / Women Collection Header (No Hero Slider) */}
      <section className="border-b border-stone bg-navy py-14 text-white sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div>
              <p className="text-[10px] font-medium tracking-[0.26em] text-gold uppercase">
                {isMen ? 'ACONFLEX · Menswear' : 'ACONFLEX · Womenswear'}
              </p>
              <h1 className="mt-2 font-display text-3xl font-light tracking-[0.05em] uppercase sm:text-5xl">
                {isMen ? "Men's Collection" : "Women's Collection"}
              </h1>
              <p className="mt-3 max-w-xl text-xs leading-relaxed text-white/80 sm:text-sm">
                {isMen
                  ? 'Architectural tailoring, Biella cashmere outerwear, crisp poplin shirts, and pleated wool trousers.'
                  : 'Sculpted silk crepe dresses, hand-finished double-faced wool coats, and structured tailoring.'}
              </p>
            </div>
            <Link
              to={`/shop?gender=${gender}`}
              className="inline-flex shrink-0 items-center gap-2 border border-gold/50 px-5 py-2.5 text-[11px] font-medium tracking-[0.18em] text-gold uppercase transition-colors hover:bg-gold hover:text-obsidian"
            >
              Advanced Filters ({products.length}) <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Category Quick Filter Pills */}
          {categories.length > 0 && (
            <div className="mt-8 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`px-4 py-1.5 text-[11px] font-medium tracking-[0.16em] uppercase transition-colors ${
                  selectedCategory === 'all'
                    ? 'bg-gold text-obsidian'
                    : 'border border-white/25 text-white/85 hover:border-gold hover:text-gold'
                }`}
              >
                All {isMen ? 'Men' : 'Women'}
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.slug)}
                  className={`px-4 py-1.5 text-[11px] font-medium tracking-[0.16em] uppercase transition-colors ${
                    selectedCategory === cat.slug
                      ? 'bg-gold text-obsidian'
                      : 'border border-white/25 text-white/85 hover:border-gold hover:text-gold'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Main Dedicated Men-Only / Women-Only Catalog Grid */}
      {filteredProducts.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 md:py-16 lg:px-8">
          <div className="mb-6 flex items-center justify-between">
            <p className="text-xs tracking-[0.16em] text-espresso uppercase">
              Showing {filteredProducts.length} {isMen ? 'Menswear' : 'Womenswear'} Piece(s)
            </p>
          </div>
          <StaggerGrid className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
            {filteredProducts.map((product) => (
              <StaggerItem key={product.id}>
                <ProductCard product={product} />
              </StaggerItem>
            ))}
          </StaggerGrid>
        </section>
      )}

      {/* Gender-Specific Departments */}
      {categories.length > 0 && (
        <RevealSection className="border-t border-stone bg-alabaster py-16 md:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 border-b border-stone pb-5 sm:flex-row sm:items-end">
              <div>
                <p className="text-[11px] font-medium tracking-[0.24em] text-navy uppercase">
                  {isMen ? 'Men · Categories' : 'Women · Categories'}
                </p>
                <h2 className="mt-2 font-display text-2xl font-light tracking-[0.04em] text-obsidian uppercase sm:text-4xl">
                  {isMen ? 'Menswear Departments' : 'Womenswear Departments'}
                </h2>
              </div>
              <Link
                to={`/shop?gender=${gender}`}
                className="inline-flex items-center gap-2 text-[11px] font-medium tracking-[0.18em] text-obsidian uppercase hover:text-navy"
              >
                Shop All {isMen ? 'Men' : 'Women'} <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-8 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
              {categories.map((cat, idx) => (
                <ImageClipReveal key={cat.id} delay={idx * 0.05}>
                  <Link
                    to={`/shop?gender=${gender}&category=${cat.slug}`}
                    className="group relative block aspect-[3/4] overflow-hidden bg-white"
                  >
                    <EditorialImage
                      src={cat.imageUrl}
                      alt={cat.name}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-obsidian/65 via-transparent to-transparent" />
                    <div className="absolute inset-x-4 bottom-4 flex items-center justify-between text-white">
                      <span className="text-xs font-medium tracking-[0.16em] uppercase">{cat.name}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </div>
                  </Link>
                </ImageClipReveal>
              ))}
            </div>
          </div>
        </RevealSection>
      )}

      {/* Gender-Specific New Arrivals (only shown when items exist) */}
      {newArrivals.length > 0 && (
        <RevealSection className="border-t border-stone bg-white py-16 md:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-[11px] font-medium tracking-[0.24em] text-navy uppercase">
                  {isMen ? 'Men · New In' : 'Women · New In'}
                </p>
                <h2 className="mt-2 font-display text-2xl font-light tracking-[0.04em] text-obsidian uppercase sm:text-4xl">
                  New Arrivals
                </h2>
              </div>
              <Link
                to={`/shop?gender=${gender}&sort=newest`}
                className="inline-flex items-center gap-2 text-[11px] font-medium tracking-[0.18em] text-obsidian uppercase hover:text-navy"
              >
                View All <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <StaggerGrid className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
              {newArrivals.map((product) => (
                <StaggerItem key={product.id}>
                  <ProductCard product={product} />
                </StaggerItem>
              ))}
            </StaggerGrid>
          </div>
        </RevealSection>
      )}

      {/* Gender-Specific Collections */}
      {collections.length > 0 && (
        <RevealSection className="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-20 lg:px-8">
          <h2 className="border-b border-stone pb-5 font-display text-2xl font-light tracking-[0.04em] text-obsidian uppercase sm:text-4xl">
            {isMen ? 'Men Collections' : 'Women Collections'}
          </h2>
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            {collections.map((col) => (
              <Link
                key={col.id}
                to={`/collections/${col.slug}`}
                className="group border border-stone bg-alabaster transition-colors hover:border-navy"
              >
                <div className="aspect-[16/10] overflow-hidden bg-white">
                  <EditorialImage
                    src={col.coverImageUrl}
                    alt={col.name}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-6">
                  <p className="text-[10px] font-medium tracking-[0.2em] text-navy uppercase">
                    {col.season}
                  </p>
                  <h3 className="mt-1.5 font-display text-2xl font-light text-obsidian">{col.name}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-espresso">{col.description}</p>
                </div>
              </Link>
            ))}
          </div>
        </RevealSection>
      )}

      {/* Gender-Specific Bestsellers (only shown when items exist) */}
      {bestSellers.length > 0 && (
        <RevealSection className="border-t border-stone bg-alabaster/40 py-16 md:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-[11px] font-medium tracking-[0.24em] text-navy uppercase">
                  {isMen ? 'Men · Signatures' : 'Women · Signatures'}
                </p>
                <h2 className="mt-2 font-display text-2xl font-light tracking-[0.04em] text-obsidian uppercase sm:text-4xl">
                  Bestsellers
                </h2>
              </div>
              <Link to={`/shop?gender=${gender}&sort=best-selling`}>
                <span className="inline-flex items-center gap-2 border border-navy px-5 py-2.5 text-[11px] font-medium tracking-[0.18em] text-navy uppercase hover:bg-navy hover:text-white">
                  Shop All {isMen ? 'Men' : 'Women'}
                </span>
              </Link>
            </div>

            <StaggerGrid className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
              {bestSellers.map((product) => (
                <StaggerItem key={product.id}>
                  <ProductCard product={product} />
                </StaggerItem>
              ))}
            </StaggerGrid>
          </div>
        </RevealSection>
      )}
    </PageTransition>
  );
}
