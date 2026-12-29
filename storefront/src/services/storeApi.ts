import type { ApiResponse, ProductGender } from '@fashion-store/shared';
import type { HeroSlideItem } from '../components/home/HeroSlider';
import { siteConfig } from '../config/site';
import type {
  ProductFilterQuery,
  ProductReview,
  StoreCategory,
  StoreCollection,
  StoreProduct,
} from '../types/storefront';
import { catalogService } from './catalogService';

export interface StorePublicSettings {
  storeName: string;
  contactEmail: string;
  contactPhone: string;
  whatsappNumber: string;
  deliveryChargeCents: number;
  freeShippingOverCents: number;
  codEnabled: boolean;
  bankTransferEnabled: boolean;
  bankDetails?: string | null;
}

export interface StoreCmsPageDto {
  slug: string;
  title: string;
  contentJson: Record<string, unknown>;
  seoTitle?: string | null;
  seoDescription?: string | null;
  ogImageUrl?: string | null;
}

export interface StorePromoBanner {
  id: string;
  placement: 'HOME_HERO' | 'HOME_EDITORIAL' | 'COLLECTION_TOP' | 'ANNOUNCEMENT_BAR';
  gender: ProductGender | 'ALL';
  eyebrow?: string | null;
  title: string;
  subtitle?: string | null;
  ctaLabel?: string | null;
  ctaUrl?: string | null;
  imageUrl: string;
  mobileImageUrl?: string | null;
}

export interface BootstrapPayload {
  heroSlides: HeroSlideItem[];
  promoBanners: StorePromoBanner[];
  categories: StoreCategory[];
  collections: StoreCollection[];
  cmsPages: StoreCmsPageDto[];
  settings: StorePublicSettings;
}

export interface CreateOrderPayload {
  fullName: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  postalCode?: string;
  paymentMethod: 'CASH_ON_DELIVERY' | 'BANK_TRANSFER';
  couponCode?: string;
  sessionId?: string;
  customerNotes?: string;
  items: { variantId: string; quantity: number }[];
}

export interface OrderConfirmationData {
  orderNumber: string;
  status: string;
  totalCents: number;
  currency: string;
  placedAt: string;
}

export const storeApi = {
  async getBootstrap(gender?: ProductGender): Promise<BootstrapPayload | null> {
    try {
      const qs = gender ? `?gender=${gender}` : '';
      const res = await fetch(`${siteConfig.apiBaseUrl}/store/bootstrap${qs}`);
      if (!res.ok) return null;
      const json = (await res.json()) as ApiResponse<{
        heroSlides: {
          id: string;
          eyebrow?: string | null;
          title: string;
          subtitle?: string | null;
          ctaLabel?: string | null;
          ctaUrl?: string | null;
          imageUrl: string;
          mobileImageUrl?: string | null;
        }[];
        promoBanners?: StorePromoBanner[];
        categories: {
          id: string;
          slug: string;
          name: string;
          gender: ProductGender;
          description?: string | null;
          imageUrl?: string | null;
        }[];
        collections: {
          id: string;
          slug: string;
          name: string;
          gender: ProductGender;
          season?: string | null;
          description?: string | null;
          heroImageUrl?: string | null;
          isFeatured: boolean;
        }[];
        cmsPages?: StoreCmsPageDto[];
        settings: StorePublicSettings;
      }>;
      if (!json.success) return null;

      return {
        heroSlides: json.data.heroSlides.map((s) => ({
          id: s.id,
          eyebrow: s.eyebrow || 'SEASONAL CAMPAIGN',
          headline: s.title,
          description: s.subtitle || '',
          ctaLabel: s.ctaLabel || 'EXPLORE COLLECTION',
          ctaTo: s.ctaUrl || '/collections',
          imageUrl: s.imageUrl,
          mobileImageUrl: s.mobileImageUrl,
          alt: s.title,
        })),
        promoBanners: json.data.promoBanners ?? [],
        categories: json.data.categories.map((c) => ({
          id: c.id,
          slug: c.slug,
          name: c.name,
          gender: c.gender,
          description: c.description || '',
          imageUrl: c.imageUrl || '',
        })),
        collections: json.data.collections.map((col) => ({
          id: col.id,
          slug: col.slug,
          name: col.name,
          gender: col.gender,
          season: col.season || '',
          description: col.description || '',
          coverImageUrl: col.heroImageUrl || '',
          isFeatured: col.isFeatured,
        })),
        cmsPages: json.data.cmsPages ?? [],
        settings: json.data.settings,
      };
    } catch {
      return null;
    }
  },

  async getProducts(query: ProductFilterQuery = {}): Promise<StoreProduct[]> {
    try {
      const params = new URLSearchParams();
      if (query.gender && query.gender !== 'ALL') params.set('gender', query.gender);
      if (query.category && query.category !== 'all') params.set('category', query.category);
      if (query.collection && query.collection !== 'all') params.set('collection', query.collection);
      if (query.search) params.set('search', query.search);
      if (query.size) params.set('size', query.size);
      if (query.color) params.set('color', query.color);
      if (query.minPriceCents != null) params.set('minPrice', String(query.minPriceCents));
      if (query.maxPriceCents != null) params.set('maxPrice', String(query.maxPriceCents));
      if (query.inStockOnly) params.set('inStock', '1');
      if (query.onSaleOnly) params.set('onSale', '1');
      if (query.isNewOnly) params.set('isNew', '1');
      if (query.isFeaturedOnly) params.set('isFeatured', '1');
      if (query.sort) params.set('sort', query.sort);

      const qs = params.toString() ? `?${params.toString()}` : '';
      const res = await fetch(`${siteConfig.apiBaseUrl}/store/products${qs}`);
      if (!res.ok) return catalogService.queryProducts(query);
      const json = (await res.json()) as ApiResponse<{ products: StoreProduct[] }>;
      if (json.success && json.data.products.length > 0) {
        return json.data.products;
      }
      return catalogService.queryProducts(query);
    } catch {
      return catalogService.queryProducts(query);
    }
  },

  async validateCoupon(
    code: string,
    subtotalCents: number
  ): Promise<{ code: string; discountCents: number; freeShipping: boolean } | null> {
    try {
      const res = await fetch(`${siteConfig.apiBaseUrl}/store/coupons/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, subtotalCents }),
      });
      const json = (await res.json()) as ApiResponse<{
        code: string;
        discountCents: number;
        freeShipping: boolean;
      }>;
      if (res.ok && json.success) return json.data;
      return null;
    } catch {
      return null;
    }
  },

  async getProductBySlug(slug: string): Promise<StoreProduct | null> {
    try {
      const res = await fetch(`${siteConfig.apiBaseUrl}/store/products/${encodeURIComponent(slug)}`);
      if (!res.ok) return catalogService.getProductBySlug(slug) ?? null;
      const json = (await res.json()) as ApiResponse<{ product: StoreProduct }>;
      if (json.success && json.data.product) return json.data.product;
      return catalogService.getProductBySlug(slug) ?? null;
    } catch {
      return catalogService.getProductBySlug(slug) ?? null;
    }
  },

  async registerCustomer(payload: {
    name: string;
    email: string;
    phone?: string;
    password: string;
  }): Promise<{ customer: { id: string; name: string; email: string; phone?: string | null; createdAt: string }; token: string }> {
    const res = await fetch(`${siteConfig.apiBaseUrl}/store/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    const json = (await res.json()) as ApiResponse<{
      customer: { id: string; name: string; email: string; phone?: string | null; createdAt: string };
      token: string;
    }>;
    if (!res.ok || !json.success) {
      throw new Error(!json.success ? json.error.message : 'Registration failed.');
    }
    return json.data;
  },

  async loginCustomer(payload: {
    email: string;
    password: string;
  }): Promise<{ customer: { id: string; name: string; email: string; phone?: string | null; createdAt: string }; token: string }> {
    const res = await fetch(`${siteConfig.apiBaseUrl}/store/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    const json = (await res.json()) as ApiResponse<{
      customer: { id: string; name: string; email: string; phone?: string | null; createdAt: string };
      token: string;
    }>;
    if (!res.ok || !json.success) {
      throw new Error(!json.success ? json.error.message : 'Invalid email or password.');
    }
    return json.data;
  },

  async getCustomerOrders(token?: string | null) {
    try {
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch(`${siteConfig.apiBaseUrl}/store/account/orders`, {
        headers,
        credentials: 'include',
      });
      if (!res.ok) return null;
      const json = (await res.json()) as ApiResponse<{
        orders: {
          id: string;
          orderNumber: string;
          status: string;
          totalCents: number;
          placedAt: string;
          items: { id: string; productNameSnapshot: string; quantity: number; sizeSnapshot: string; colorSnapshot: string }[];
        }[];
      }>;
      return json.success ? json.data.orders : null;
    } catch {
      return null;
    }
  },

  async resetCustomerPassword(payload: {
    email: string;
    phone?: string;
    newPassword: string;
  }): Promise<boolean> {
    const res = await fetch(`${siteConfig.apiBaseUrl}/store/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = (await res.json()) as ApiResponse<{ reset: boolean }>;
    if (!res.ok || !json.success) {
      throw new Error(!json.success ? json.error.message : 'Unable to reset password.');
    }
    return true;
  },

  async getCustomerAddresses(token?: string | null) {
    try {
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch(`${siteConfig.apiBaseUrl}/store/account/addresses`, {
        headers,
        credentials: 'include',
      });
      if (!res.ok) return null;
      const json = (await res.json()) as ApiResponse<{
        addresses: {
          id: string;
          label?: string | null;
          recipientName: string;
          phone: string;
          line1: string;
          city: string;
          postalCode: string;
          isDefault: boolean;
        }[];
      }>;
      return json.success ? json.data.addresses : null;
    } catch {
      return null;
    }
  },

  async saveCustomerAddress(
    payload: {
      label?: string;
      recipientName: string;
      phone: string;
      line1: string;
      city: string;
      postalCode?: string;
      isDefault?: boolean;
    },
    token?: string | null
  ) {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${siteConfig.apiBaseUrl}/store/account/addresses`, {
      method: 'POST',
      headers,
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    const json = (await res.json()) as ApiResponse<{
      address: {
        id: string;
        label?: string | null;
        recipientName: string;
        phone: string;
        line1: string;
        city: string;
        postalCode: string;
        isDefault: boolean;
      };
    }>;
    if (!res.ok || !json.success) {
      throw new Error(!json.success ? json.error.message : 'Failed to save address.');
    }
    return json.data.address;
  },

  async deleteCustomerAddress(id: string, token?: string | null): Promise<boolean> {
    try {
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch(`${siteConfig.apiBaseUrl}/store/account/addresses/${id}`, {
        method: 'DELETE',
        headers,
        credentials: 'include',
      });
      return res.ok;
    } catch {
      return false;
    }
  },

  async submitContact(payload: { name: string; email: string; message: string }): Promise<boolean> {
    try {
      const res = await fetch(`${siteConfig.apiBaseUrl}/store/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      return res.ok;
    } catch {
      return false;
    }
  },

  async createOrder(payload: CreateOrderPayload): Promise<OrderConfirmationData> {
    const res = await fetch(`${siteConfig.apiBaseUrl}/store/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const json = (await res.json()) as ApiResponse<OrderConfirmationData>;
    if (!res.ok || !json.success) {
      const message = !json.success ? json.error.message : 'Unable to place order.';
      throw new Error(message);
    }

    return json.data;
  },

  async submitProductReview(
    slug: string,
    payload: { authorName: string; rating: number; title: string; body: string }
  ): Promise<ProductReview | null> {
    try {
      const res = await fetch(`${siteConfig.apiBaseUrl}/store/products/${slug}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) return null;
      const json = (await res.json()) as ApiResponse<{ review: ProductReview }>;
      if (!json.success) return null;
      return json.data.review;
    } catch {
      return null;
    }
  },

  async subscribeNewsletter(email: string): Promise<boolean> {
    try {
      const res = await fetch(`${siteConfig.apiBaseUrl}/store/newsletter`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      return res.ok;
    } catch {
      return false;
    }
  },

  async getHomeRecommendations(sessionId: string): Promise<{
    enabled: boolean;
    sections: {
      recommendedForYou: StoreProduct[];
      trending: StoreProduct[];
      bestSellers: StoreProduct[];
      recentlyAdded: StoreProduct[];
      frequentlyBoughtTogether: StoreProduct[];
      similarProducts: StoreProduct[];
    };
  } | null> {
    try {
      const res = await fetch(
        `${siteConfig.apiBaseUrl}/store/recommendations/home?sessionId=${encodeURIComponent(sessionId)}`,
        { credentials: 'include' }
      );
      if (!res.ok) return null;
      const json = (await res.json()) as ApiResponse<{
        enabled: boolean;
        sections: {
          recommendedForYou: StoreProduct[];
          trending: StoreProduct[];
          bestSellers: StoreProduct[];
          recentlyAdded: StoreProduct[];
          frequentlyBoughtTogether: StoreProduct[];
          similarProducts: StoreProduct[];
        };
      }>;
      return json.success ? json.data : null;
    } catch {
      return null;
    }
  },

  async getProductRecommendations(
    slug: string,
    sessionId: string
  ): Promise<{
    similarProducts: StoreProduct[];
    frequentlyBoughtTogether: StoreProduct[];
    customersAlsoViewed: StoreProduct[];
    relatedProducts: StoreProduct[];
  } | null> {
    try {
      const res = await fetch(
        `${siteConfig.apiBaseUrl}/store/recommendations/product/${encodeURIComponent(slug)}?sessionId=${encodeURIComponent(sessionId)}`,
        { credentials: 'include' }
      );
      if (!res.ok) return null;
      const json = (await res.json()) as ApiResponse<{
        similarProducts: StoreProduct[];
        frequentlyBoughtTogether: StoreProduct[];
        customersAlsoViewed: StoreProduct[];
        relatedProducts: StoreProduct[];
      }>;
      return json.success ? json.data : null;
    } catch {
      return null;
    }
  },

  trackRecommendationEvent(payload: {
    sessionId: string;
    productId: string;
    eventType: 'VIEW' | 'IMPRESSION' | 'CLICK' | 'CONVERSION';
    section?: string;
    orderId?: string;
    revenueCents?: number;
  }) {
    void fetch(`${siteConfig.apiBaseUrl}/store/recommendations/track`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    }).catch(() => {});
  },

  async syncCartToBackend(payload: {
    sessionId: string;
    customerEmail?: string;
    customerName?: string;
    items: {
      productId: string;
      productSlug: string;
      productName: string;
      variantId: string;
      sku: string;
      size: string;
      colorName: string;
      unitPriceCents: number;
      imageUrl: string | null;
      quantity: number;
    }[];
  }): Promise<{ cartId: string; recoveryToken: string } | null> {
    try {
      const res = await fetch(`${siteConfig.apiBaseUrl}/store/carts/sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });
      if (!res.ok) return null;
      const json = (await res.json()) as ApiResponse<{ cartId: string; recoveryToken: string }>;
      return json.success ? json.data : null;
    } catch {
      return null;
    }
  },

  async restoreCartByToken(token: string): Promise<{
    restoredItems: {
      productId: string;
      productSlug: string;
      productName: string;
      variantId: string;
      sku: string;
      size: string;
      colorName: string;
      colorHex: string;
      unitPriceCents: number;
      currency: string;
      imageUrl: string | null;
      quantity: number;
      maxStock: number;
    }[];
    warnings: string[];
  } | null> {
    try {
      const res = await fetch(
        `${siteConfig.apiBaseUrl}/store/carts/restore/${encodeURIComponent(token)}`,
        { credentials: 'include' }
      );
      if (!res.ok) return null;
      const json = (await res.json()) as ApiResponse<{
        restoredItems: {
          productId: string;
          productSlug: string;
          productName: string;
          variantId: string;
          sku: string;
          size: string;
          colorName: string;
          colorHex: string;
          unitPriceCents: number;
          currency: string;
          imageUrl: string | null;
          quantity: number;
          maxStock: number;
        }[];
        warnings: string[];
      }>;
      return json.success ? json.data : null;
    } catch {
      return null;
    }
  },
};
