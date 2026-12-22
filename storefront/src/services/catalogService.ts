import type { ProductGender } from '@fashion-store/shared';
import {
  MOCK_BANNERS,
  MOCK_CATEGORIES,
  MOCK_COLLECTIONS,
  MOCK_PRODUCTS,
} from '../data/catalog.mock';
import type {
  ProductFilterQuery,
  PromotionalBannerItem,
  StoreCategory,
  StoreCollection,
  StoreProduct,
} from '../types/storefront';

export function getEffectivePriceCents(product: StoreProduct, variantPriceCents?: number | null): number {
  if (variantPriceCents != null) return variantPriceCents;
  return product.salePriceCents ?? product.priceCents;
}

export function isProductInStock(product: StoreProduct): boolean {
  return product.variants.some((v) => v.stockQuantity > 0);
}

function matchesGender(itemGender: ProductGender, filter?: ProductFilterQuery['gender']): boolean {
  if (!filter || filter === 'ALL') return true;
  if (filter === 'UNISEX') return itemGender === 'UNISEX';
  return itemGender === filter || itemGender === 'UNISEX';
}

export const catalogService = {
  getCategories(gender?: ProductGender): StoreCategory[] {
    if (!gender) return MOCK_CATEGORIES;
    return MOCK_CATEGORIES.filter((c) => c.gender === gender || c.gender === 'UNISEX');
  },

  getCollections(gender?: ProductGender): StoreCollection[] {
    if (!gender) return MOCK_COLLECTIONS;
    return MOCK_COLLECTIONS.filter((c) => c.gender === gender || c.gender === 'UNISEX');
  },

  getCollectionBySlug(slug: string): StoreCollection | undefined {
    return MOCK_COLLECTIONS.find((c) => c.slug === slug);
  },

  getBanners(gender?: ProductGender): PromotionalBannerItem[] {
    if (!gender) return MOCK_BANNERS;
    return MOCK_BANNERS.filter((b) => !b.targetGender || b.targetGender === gender);
  },

  getProductBySlug(slug: string): StoreProduct | undefined {
    return MOCK_PRODUCTS.find((p) => p.slug === slug);
  },

  getProductById(id: string): StoreProduct | undefined {
    return MOCK_PRODUCTS.find((p) => p.id === id);
  },

  getRelatedProducts(product: StoreProduct, limit = 4): StoreProduct[] {
    return MOCK_PRODUCTS.filter(
      (p) =>
        p.id !== product.id &&
        matchesGender(p.gender, product.gender) &&
        (p.categorySlug === product.categorySlug ||
          p.collectionSlugs.some((c) => product.collectionSlugs.includes(c)))
    ).slice(0, limit);
  },

  queryProducts(query: ProductFilterQuery = {}): StoreProduct[] {
    let results = [...MOCK_PRODUCTS];

    if (query.gender && query.gender !== 'ALL') {
      results = results.filter((p) => matchesGender(p.gender, query.gender));
    }

    if (query.category && query.category !== 'all') {
      results = results.filter((p) => p.categorySlug === query.category);
    }

    if (query.collection && query.collection !== 'all') {
      results = results.filter((p) => p.collectionSlugs.includes(query.collection!));
    }

    if (query.search && query.search.trim().length > 0) {
      const q = query.search.trim().toLowerCase();
      results = results.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.categoryName.toLowerCase().includes(q) ||
          p.gender.toLowerCase().includes(q) ||
          p.subtitle.toLowerCase().includes(q) ||
          p.keywords.some((k) => k.toLowerCase().includes(q))
      );
    }

    if (query.minPriceCents != null) {
      results = results.filter((p) => getEffectivePriceCents(p) >= query.minPriceCents!);
    }

    if (query.maxPriceCents != null) {
      results = results.filter((p) => getEffectivePriceCents(p) <= query.maxPriceCents!);
    }

    if (query.size) {
      results = results.filter((p) =>
        p.variants.some((v) => v.size === query.size && v.stockQuantity > 0)
      );
    }

    if (query.color) {
      const targetColor = query.color.toLowerCase();
      results = results.filter((p) =>
        p.variants.some((v) => v.colorName.toLowerCase() === targetColor)
      );
    }

    if (query.inStockOnly) {
      results = results.filter(isProductInStock);
    }

    if (query.onSaleOnly) {
      results = results.filter((p) => p.salePriceCents != null);
    }

    if (query.isNewOnly) {
      results = results.filter((p) => p.isNewArrival);
    }

    if (query.isFeaturedOnly) {
      results = results.filter((p) => p.isFeatured);
    }

    switch (query.sort) {
      case 'newest':
        results.sort((a, b) => Number(b.isNewArrival) - Number(a.isNewArrival));
        break;
      case 'best-selling':
        results.sort((a, b) => Number(b.isBestSeller) - Number(a.isBestSeller));
        break;
      case 'price-asc':
        results.sort((a, b) => getEffectivePriceCents(a) - getEffectivePriceCents(b));
        break;
      case 'price-desc':
        results.sort((a, b) => getEffectivePriceCents(b) - getEffectivePriceCents(a));
        break;
      case 'name-asc':
        results.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'featured':
      default:
        results.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
        break;
    }

    return results;
  },
};
