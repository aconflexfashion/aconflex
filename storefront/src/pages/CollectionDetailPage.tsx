import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ProductCard } from '../components/product/ProductCard';
import { EditorialImage } from '../components/ui/EditorialImage';
import { LuxuryButton } from '../components/ui/LuxuryButton';
import { EmptyState } from '../components/ui/StateFeedback';
import { catalogService } from '../services/catalogService';
import type { ProductFilterQuery } from '../types/storefront';

export default function CollectionDetailPage() {
  const { slug = '' } = useParams();
  const collection = catalogService.getCollectionBySlug(slug);
  const [sort, setSort] = useState<ProductFilterQuery['sort']>('featured');
  const [inStockOnly, setInStockOnly] = useState(false);

  const products = useMemo(() => {
    if (!collection) return [];
    return catalogService.queryProducts({
      collection: collection.slug,
      sort,
      inStockOnly,
    });
  }, [collection, sort, inStockOnly]);

  if (!collection) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center">
        <h1 className="font-serif text-3xl text-obsidian">Collection Not Found</h1>
        <p className="mt-3 text-sm text-espresso">
          The requested seasonal collection could not be located.
        </p>
        <Link to="/collections" className="mt-6 inline-block">
          <LuxuryButton variant="outline">All Collections</LuxuryButton>
        </Link>
      </div>
    );
  }

  return (
    <div>
      <section className="border-b border-stone bg-obsidian text-ivory">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-6">
            <p className="text-[11px] tracking-[0.24em] text-bronze uppercase">
              {collection.season}
            </p>
            <h1 className="mt-3 font-serif text-4xl font-normal sm:text-5xl">
              {collection.name}
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-ivory/80">
              {collection.description}
            </p>
          </div>
          <div className="lg:col-span-6">
            <div className="aspect-[16/10] overflow-hidden border border-ivory/15">
              <EditorialImage
                src={collection.coverImageUrl}
                alt={collection.name}
                priority
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone pb-5">
          <p className="text-xs tracking-[0.16em] text-espresso uppercase">
            {products.length} {products.length === 1 ? 'Piece' : 'Pieces'}
          </p>

          <div className="flex items-center gap-4">
            <label className="flex cursor-pointer items-center gap-2 text-xs text-espresso">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="accent-obsidian"
              />
              In Stock Only
            </label>

            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as ProductFilterQuery['sort'])}
              aria-label="Sort collection"
              className="border border-stone bg-ivory px-3 py-1.5 text-xs text-obsidian focus:outline-none"
            >
              <option value="featured">Featured</option>
              <option value="newest">Newest</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        <div className="mt-8">
          {products.length === 0 ? (
            <EmptyState title="No pieces match this filter" />
          ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
