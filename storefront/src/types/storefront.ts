import type { ProductGender, ProductStatus } from '@fashion-store/shared';

export type ProductBadge = 'NEW' | 'SALE' | 'BEST_SELLER';

export interface StoreCategory {
  id: string;
  slug: string;
  name: string;
  gender: ProductGender;
  description: string;
  imageUrl: string;
}

export interface StoreCollection {
  id: string;
  slug: string;
  name: string;
  gender: ProductGender;
  season: string;
  description: string;
  coverImageUrl: string;
  isFeatured: boolean;
}

export interface ProductVariantOption {
  id: string;
  sku: string;
  size: string;
  colorName: string;
  colorHex: string;
  priceCents: number | null;
  stockQuantity: number;
}

export interface ProductReview {
  id: string;
  authorName: string;
  rating: number;
  title: string;
  body: string;
  imageUrl?: string | null;
  dateLabel: string;
  verified: boolean;
}

export interface StoreProduct {
  id: string;
  slug: string;
  skuPrefix: string;
  gender: ProductGender;
  name: string;
  subtitle: string;
  description: string;
  fabricDetails: string;
  careInstructions: string;
  priceCents: number;
  salePriceCents: number | null;
  currency: string;
  categorySlug: string;
  categoryName: string;
  collectionSlugs: string[];
  images: string[];
  colorImages?: { colorName: string; url: string }[];
  fitType?: string;
  season?: string;
  countryOfOrigin?: string;
  variants: ProductVariantOption[];
  badges: ProductBadge[];
  status: ProductStatus;
  isFeatured: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
  rating: number;
  reviewCount: number;
  reviews: ProductReview[];
  keywords: string[];
}

export interface PromotionalBannerItem {
  id: string;
  targetGender?: ProductGender | null;
  eyebrow: string;
  title: string;
  description: string;
  ctaLabel: string;
  ctaTo: string;
  imageUrl: string;
  mobileImageUrl?: string | null;
  placement: 'HERO' | 'PROMO_PRIMARY' | 'PROMO_SECONDARY';
}

export interface ProductFilterQuery {
  gender?: 'MEN' | 'WOMEN' | 'UNISEX' | 'ALL';
  category?: string;
  collection?: string;
  search?: string;
  minPriceCents?: number;
  maxPriceCents?: number;
  size?: string;
  color?: string;
  inStockOnly?: boolean;
  onSaleOnly?: boolean;
  isNewOnly?: boolean;
  isFeaturedOnly?: boolean;
  sort?: 'featured' | 'newest' | 'best-selling' | 'price-asc' | 'price-desc' | 'name-asc';
}
