import type { AdminProfile, ApiResponse, HealthStatus } from '@fashion-store/shared';
import { adminConfig } from '../config/admin';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const isFormData = init?.body instanceof FormData;
  const response = await fetch(`${adminConfig.apiBaseUrl}${path}`, {
    ...init,
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      Accept: 'application/json',
      ...init?.headers,
    },
    credentials: 'include',
  });

  const payload = (await response.json()) as ApiResponse<T>;
  if (!response.ok || !payload.success) {
    const message = !payload.success ? payload.error.message : 'Request failed.';
    throw new Error(message);
  }

  return payload.data;
}

export interface DashboardResponse {
  kpis: {
    totalOrders: number;
    totalRevenueCents: number;
    todayRevenueCents: number;
    weeklyRevenueCents: number;
    monthlyRevenueCents: number;
    pendingOrders: number;
    completedOrders: number;
    cancelledOrders: number;
    totalCustomers: number;
    totalProducts: number;
    averageOrderValueCents: number;
    outOfStockCount: number;
  };
  salesSeries: { label: string; revenue: number; orders: number }[];
  genderSales: { gender: string; revenueCents: number }[];
  topCategories: { name: string; revenueCents: number }[];
  orderStatusCounts: { status: string; count: number }[];
  bestSellingProducts: { name: string; unitsSold: number; revenueCents: number }[];
  recentOrders: {
    id: string;
    orderNumber: string;
    customerEmail: string;
    status: string;
    totalCents: number;
    placedAt: string;
  }[];
  recentCustomers: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    createdAt: string;
  }[];
  lowStockItems: {
    id: string;
    quantityOnHand: number;
    variant: {
      sku: string;
      size: string;
      colorName: string;
      product: { name: string; gender: string };
    };
  }[];
}

export interface AdminInventoryItem {
  id: string;
  variantId: string;
  quantityOnHand: number;
  quantityReserved: number;
  lowStockThreshold: number;
  variant: {
    id: string;
    sku: string;
    size: string;
    colorName: string;
    colorHex: string | null;
    product: { id: string; name: string; gender: string; status: string };
  };
}

export interface AdminInventoryMovement {
  id: string;
  type: string;
  quantityDelta: number;
  note: string | null;
  createdAt: string;
  inventoryItem: {
    variant: { sku: string; size: string; colorName: string; product: { name: string } };
  };
}

export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  gender: 'MEN' | 'WOMEN' | 'UNISEX';
  description?: string | null;
  imageUrl?: string | null;
  isActive?: boolean;
  sortOrder?: number;
}

export interface AdminProduct {
  id: string;
  name: string;
  slug: string;
  gender: 'MEN' | 'WOMEN' | 'UNISEX';
  subtitle: string | null;
  priceCents: number;
  compareAtPriceCents: number | null;
  status: 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
  isFeatured: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
  category: AdminCategory;
  images: { id: string; url: string }[];
  variants: {
    id: string;
    sku: string;
    size: string;
    colorName: string;
    inventory: { quantityOnHand: number } | null;
  }[];
}

export interface AdminCollection {
  id: string;
  name: string;
  slug: string;
  gender: 'MEN' | 'WOMEN' | 'UNISEX';
  season: string | null;
  description: string | null;
  heroImageUrl: string | null;
  isActive: boolean;
  isFeatured: boolean;
  _count?: { products: number };
}

export interface AdminOrder {
  id: string;
  orderNumber: string;
  customerEmail: string;
  status: string;
  totalCents: number;
  placedAt: string;
  shippingAddressJson: {
    fullName?: string;
    phone?: string;
    address?: string;
    city?: string;
  };
  items: {
    id: string;
    productNameSnapshot: string;
    sizeSnapshot: string;
    colorSnapshot: string;
    quantity: number;
    totalPriceCents: number;
  }[];
  shipment: { carrier: string | null; trackingNumber: string | null } | null;
}

export interface AdminCustomerAddress {
  id: string;
  label: string | null;
  recipientName: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  province: string | null;
  postalCode: string | null;
  country: string;
  isDefault: boolean;
}

export interface AdminCustomer {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  createdAt: string;
  addresses?: AdminCustomerAddress[];
  orders: {
    id: string;
    orderNumber: string;
    totalCents: number;
    status: string;
    placedAt?: string;
    shippingAddressJson?: {
      fullName?: string;
      phone?: string;
      address?: string;
      city?: string;
      postalCode?: string;
    };
    items?: {
      id: string;
      productNameSnapshot: string;
      sizeSnapshot: string;
      colorSnapshot: string;
      quantity: number;
      totalPriceCents: number;
    }[];
    payments?: {
      method: string;
      status: string;
    }[];
  }[];
}

export interface AdminBanner {
  id: string;
  targetGender: 'MEN' | 'WOMEN' | 'UNISEX' | null;
  eyebrow: string | null;
  title: string;
  subtitle: string | null;
  ctaLabel: string | null;
  ctaUrl: string | null;
  imageUrl: string;
  mobileImageUrl: string | null;
  placement: string;
  sortOrder: number;
  isActive: boolean;
}

export interface AdminCoupon {
  id: string;
  code: string;
  description: string | null;
  type: 'PERCENTAGE' | 'FIXED_AMOUNT' | 'FREE_SHIPPING';
  value: number;
  minOrderCents: number | null;
  maxDiscountCents: number | null;
  usageLimit: number | null;
  usageCount: number;
  startsAt: string | null;
  endsAt: string | null;
  isActive: boolean;
}

export interface AdminSettings {
  storeName: string;
  logoUrl?: string | null;
  contactEmail: string;
  contactPhone: string;
  whatsappNumber: string;
  storeAddress?: string | null;
  returnAddress?: string | null;
  businessHours?: string | null;
  deliveryChargeCents: number;
  freeShippingOverCents: number;
  taxRatePercent?: number;
  defaultParcelLayout?: string;
  barcodeFormat?: string;
  codEnabled: boolean;
  bankTransferEnabled: boolean;
  bankDetails: string | null;
  shippingPolicyText: string | null;
  returnPolicyText: string | null;
  instagramUrl: string | null;
  pinterestUrl: string | null;
}

export interface AdminParcelOrder {
  id: string;
  orderNumber: string;
  parcelBarcode: string | null;
  customerEmail: string;
  status: string;
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  totalCents: number;
  placedAt: string;
  customerNotes: string | null;
  internalNotes: string | null;
  shippingAddressJson: {
    fullName?: string;
    phone?: string;
    address?: string;
    city?: string;
    postalCode?: string;
  };
  items: {
    id: string;
    productNameSnapshot: string;
    skuSnapshot: string;
    sizeSnapshot: string;
    colorSnapshot: string;
    unitPriceCents: number;
    quantity: number;
    totalPriceCents: number;
  }[];
  payments: {
    id: string;
    method: string;
    status: string;
    amountCents: number;
  }[];
  shipment: {
    id: string;
    parcelCode: string | null;
    carrier: string | null;
    trackingNumber: string | null;
    shippingNotes: string | null;
    status: string;
    shippedAt: string | null;
    deliveredAt: string | null;
  } | null;
}

export interface AdminGiftCard {
  id: string;
  code: string;
  initialBalanceCents: number;
  currentBalanceCents: number;
  currency: string;
  recipientName: string | null;
  recipientEmail: string | null;
  senderName: string | null;
  message: string | null;
  isActive: boolean;
  expiresAt: string | null;
  createdAt: string;
  transactions: {
    id: string;
    type: string;
    amountCents: number;
    balanceAfterCents: number;
    note: string | null;
    createdAt: string;
  }[];
}

export interface AdminCmsPage {
  id: string;
  slug: string;
  title: string;
  status: 'DRAFT' | 'PUBLISHED';
  contentJson: Record<string, unknown>;
  seoTitle: string | null;
  seoDescription: string | null;
  ogImageUrl: string | null;
  publishedAt: string | null;
  updatedAt: string;
}

export interface AdminFaqItem {
  id: string;
  category: string;
  question: string;
  answer: string;
  sortOrder: number;
  isPublished: boolean;
}

export interface AdminNotificationItem {
  id: string;
  channel: string;
  status: string;
  recipient: string;
  subject: string | null;
  body: string;
  readAt: string | null;
  createdAt: string;
}

export interface AdminRecommendationConfig {
  id: string;
  enabled: boolean;
  showRecommendedForYou: boolean;
  showTrending: boolean;
  showBestSellers: boolean;
  showRecentlyAdded: boolean;
  showFrequentlyBought: boolean;
  showSimilar: boolean;
  maxItemsPerSection: number;
  refreshIntervalMinutes: number;
  trendingWindowDays: number;
  bestSellerWindowDays: number;
  featuredProductIdsJson: string[] | null;
  excludedProductIdsJson: string[] | null;
}

export interface AdminRecommendationAnalytics {
  impressions: number;
  clicks: number;
  conversions: number;
  ctrPercent: number;
  conversionRatePercent: number;
  revenueCents: number;
  bySection: { section: string; eventType: string; count: number; revenueCents: number }[];
}

export interface AdminAbandonedCartConfig {
  enabled: boolean;
  abandonmentMinutes: number;
  firstReminderDelayMinutes: number;
  secondReminderDelayMinutes: number;
  finalReminderDelayMinutes: number;
  maxReminders: number;
  expirationDays: number;
  minCartValueCents: number;
  finalReminderCouponCode: string | null;
  smtpConfigured: boolean;
  whatsappConfigured: boolean;
}

export interface AdminShoppingCartRow {
  id: string;
  sessionId: string;
  customerEmail: string | null;
  customerName: string | null;
  whatsappNumber: string | null;
  marketingOptOut: boolean;
  recoveryToken: string;
  status: string;
  resolvedReason: string | null;
  itemsJson: {
    productId: string;
    productName: string;
    size: string;
    colorName: string;
    quantity: number;
    unitPriceCents: number;
  }[];
  subtotalCents: number;
  reminderCount: number;
  lastActivityAt: string;
  abandonedAt: string | null;
  recoveredAt: string | null;
  logs: {
    id: string;
    channel: string;
    sequenceStep: number;
    status: string;
    errorMessage: string | null;
    sentAt: string | null;
    createdAt: string;
  }[];
}

export interface AdminUserAccount {
  id: string;
  email: string;
  fullName: string;
  role: 'SUPER_ADMIN' | 'ADMIN' | 'MANAGER' | 'STAFF';
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface AdminSessionRow {
  id: string;
  ipAddress: string | null;
  userAgent: string | null;
  expiresAt: string;
  createdAt: string;
  adminUser: { email: string; fullName: string; role: string };
}

export interface AdminAuditLogRow {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  createdAt: string;
  adminUser: { email: string; fullName: string } | null;
}

export interface AdminAiConfig {
  enabled: boolean;
  provider: 'OLLAMA';
  model: string;
  visionModel: string;
  embedModel: string;
  enableVisualSearch: boolean;
  minMatchScore: number;
  assistantName: string;
  personality: string;
  welcomeMessage: string;
  customInstructions: string | null;
  supportedLanguages: string;
  allowMenRecommendations: boolean;
  allowWomenRecommendations: boolean;
  faqKnowledgeText: string | null;
  providerConfigured: boolean;
}

export interface AdminAiHealth {
  reachable: boolean;
  installedModels: string[];
  chatModel: string;
  visionModel: string;
  embedModel: string;
  chatModelReady: boolean;
  visionModelReady: boolean;
  embedModelReady: boolean;
  embeddingCacheCount?: number;
  hardware: {
    totalRamGb: number;
    freeRamGb: number;
    cpuModel: string;
    cpuCores: number;
  };
  error?: string;
}

export interface AdminKnowledgeEntry {
  id: string;
  category: string;
  title: string;
  content: string;
  isActive: boolean;
}

export interface AdminMediaAsset {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
  altText: string | null;
  folder: string;
  createdAt: string;
}

export interface AdminAiAnalytics {
  metrics: {
    totalConversations: number;
    imageSearchCount: number;
    unansweredCount: number;
    positiveFeedback: number;
    negativeFeedback: number;
  };
  errorLogs: { id: string; userMessage: string; errorMessage: string | null; createdAt: string }[];
  recentConversations: {
    id: string;
    language: string;
    userMessage: string;
    assistantReply: string;
    feedback: string | null;
    createdAt: string;
  }[];
}

export const adminApi = {
  getHealth: () => request<HealthStatus>('/health/db'),
  getMe: () => request<{ admin: AdminProfile }>('/admin/auth/me'),
  login: (email: string, password: string) =>
    request<{ admin: AdminProfile }>('/admin/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  logout: () =>
    request<{ loggedOut: boolean }>('/admin/auth/logout', { method: 'POST' }),

  getDashboard: (range = '30d') =>
    request<DashboardResponse>(`/admin/dashboard?range=${encodeURIComponent(range)}`),
  uploadImage: (file: File, folder = 'general') => {
    const form = new FormData();
    form.append('image', file);
    return request<{ url: string; asset: AdminMediaAsset }>(
      `/admin/upload?folder=${encodeURIComponent(folder)}`,
      { method: 'POST', body: form }
    );
  },
  uploadMultipleImages: (files: File[], folder = 'products') => {
    const form = new FormData();
    for (const f of files) form.append('images', f);
    return request<{ urls: string[]; assets: AdminMediaAsset[] }>(
      `/admin/upload/multiple?folder=${encodeURIComponent(folder)}`,
      { method: 'POST', body: form }
    );
  },
  getMedia: (params?: { folder?: string; search?: string }) => {
    const qs = new URLSearchParams();
    if (params?.folder && params.folder !== 'ALL') qs.set('folder', params.folder);
    if (params?.search) qs.set('search', params.search);
    const q = qs.toString() ? `?${qs.toString()}` : '';
    return request<{ assets: AdminMediaAsset[] }>(`/admin/media${q}`);
  },
  updateMedia: (id: string, data: { altText?: string | null; folder?: string }) =>
    request<{ asset: AdminMediaAsset }>(`/admin/media/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  deleteMedia: (id: string) =>
    request<{ deleted: boolean }>(`/admin/media/${id}`, { method: 'DELETE' }),

  getCategories: () => request<{ categories: AdminCategory[] }>('/admin/categories'),
  createCategory: (data: { name: string; gender: 'MEN' | 'WOMEN' | 'UNISEX'; description?: string; imageUrl?: string }) =>
    request<{ category: AdminCategory }>('/admin/categories', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateCategory: (
    id: string,
    data: Partial<{
      name: string;
      gender: 'MEN' | 'WOMEN' | 'UNISEX';
      description: string | null;
      imageUrl: string | null;
      isActive: boolean;
      sortOrder: number;
    }>
  ) =>
    request<{ category: AdminCategory }>(`/admin/categories/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  deleteCategory: (id: string) =>
    request<{ deleted: boolean }>(`/admin/categories/${id}`, { method: 'DELETE' }),

  getProducts: (gender?: string) =>
    request<{ products: AdminProduct[] }>(
      gender && gender !== 'ALL' ? `/admin/products?gender=${gender}` : '/admin/products'
    ),
  createProduct: (data: unknown) =>
    request<{ product: AdminProduct }>('/admin/products', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateProduct: (id: string, data: unknown) =>
    request<{ product: AdminProduct }>(`/admin/products/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  deleteProduct: (id: string) =>
    request<{ deleted: boolean }>(`/admin/products/${id}`, { method: 'DELETE' }),
  bulkProducts: (productIds: string[], action: 'PUBLISH' | 'DRAFT' | 'ARCHIVE' | 'DELETE') =>
    request<{ updatedCount: number }>('/admin/products/bulk', {
      method: 'POST',
      body: JSON.stringify({ productIds, action }),
    }),
  duplicateProduct: (id: string) =>
    request<{ product: AdminProduct }>(`/admin/products/${id}/duplicate`, { method: 'POST' }),

  getInventory: (filter: 'ALL' | 'LOW' | 'OUT' = 'ALL') =>
    request<{ items: AdminInventoryItem[]; movements: AdminInventoryMovement[] }>(
      `/admin/inventory?filter=${filter}`
    ),
  adjustInventory: (data: {
    inventoryItemId: string;
    quantityDelta: number;
    type: 'RESTOCK' | 'MANUAL_ADJUSTMENT' | 'DAMAGE_WRITE_OFF' | 'RETURN_RESTOCK';
    note?: string;
  }) =>
    request<{ item: AdminInventoryItem }>('/admin/inventory/adjust', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getCollections: () => request<{ collections: AdminCollection[] }>('/admin/collections'),
  createCollection: (data: unknown) =>
    request<{ collection: AdminCollection }>('/admin/collections', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateCollection: (id: string, data: unknown) =>
    request<{ collection: AdminCollection }>(`/admin/collections/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  deleteCollection: (id: string) =>
    request<{ deleted: boolean }>(`/admin/collections/${id}`, { method: 'DELETE' }),

  getOrders: (params?: { status?: string; search?: string }) => {
    const qs = new URLSearchParams();
    if (params?.status && params.status !== 'ALL') qs.set('status', params.status);
    if (params?.search) qs.set('search', params.search);
    const q = qs.toString() ? `?${qs.toString()}` : '';
    return request<{ orders: AdminOrder[] }>(`/admin/orders${q}`);
  },
  updateOrder: (
    id: string,
    data: { status?: string; paymentStatus?: string; carrier?: string; trackingNumber?: string }
  ) =>
    request<{ order: AdminOrder }>(`/admin/orders/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  getCustomers: () => request<{ customers: AdminCustomer[] }>('/admin/customers'),

  getBanners: () => request<{ banners: AdminBanner[] }>('/admin/banners'),
  createBanner: (data: unknown) =>
    request<{ banner: AdminBanner }>('/admin/banners', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateBanner: (id: string, data: unknown) =>
    request<{ banner: AdminBanner }>(`/admin/banners/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  deleteBanner: (id: string) =>
    request<{ deleted: boolean }>(`/admin/banners/${id}`, { method: 'DELETE' }),

  getCoupons: () => request<{ coupons: AdminCoupon[] }>('/admin/coupons'),
  createCoupon: (data: unknown) =>
    request<{ coupon: AdminCoupon }>('/admin/coupons', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  toggleCoupon: (id: string, isActive: boolean) =>
    request<{ coupon: AdminCoupon }>(`/admin/coupons/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    }),
  updateCoupon: (id: string, data: unknown) =>
    request<{ coupon: AdminCoupon }>(`/admin/coupons/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  getSettings: () => request<{ settings: AdminSettings }>('/admin/settings'),
  updateSettings: (data: AdminSettings) =>
    request<{ settings: AdminSettings }>('/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  getAiHealth: () => request<AdminAiHealth>('/admin/ai/health'),
  getAiConfig: () => request<{ config: AdminAiConfig; health?: AdminAiHealth }>('/admin/ai/config'),
  updateAiConfig: (data: Omit<AdminAiConfig, 'providerConfigured'>) =>
    request<{ config: AdminAiConfig; health?: AdminAiHealth }>('/admin/ai/config', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  getAiKnowledge: () => request<{ entries: AdminKnowledgeEntry[] }>('/admin/ai/knowledge'),
  createAiKnowledge: (data: Omit<AdminKnowledgeEntry, 'id'>) =>
    request<{ entry: AdminKnowledgeEntry }>('/admin/ai/knowledge', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateAiKnowledge: (id: string, data: Partial<Omit<AdminKnowledgeEntry, 'id'>>) =>
    request<{ entry: AdminKnowledgeEntry }>(`/admin/ai/knowledge/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  deleteAiKnowledge: (id: string) =>
    request<{ deleted: boolean }>(`/admin/ai/knowledge/${id}`, { method: 'DELETE' }),
  getAiAnalytics: () => request<AdminAiAnalytics>('/admin/ai/analytics'),

  getReviews: () =>
    request<{
      reviews: {
        id: string;
        authorName: string;
        rating: number;
        title: string | null;
        body: string | null;
        isPublished: boolean;
        isVerified: boolean;
        createdAt: string;
        product: { id: string; name: string; slug: string };
      }[];
    }>('/admin/reviews'),
  updateReview: (id: string, data: { isPublished?: boolean; isVerified?: boolean }) =>
    request<{ review: { id: string; isPublished: boolean; isVerified: boolean } }>(
      `/admin/reviews/${id}`,
      { method: 'PATCH', body: JSON.stringify(data) }
    ),
  deleteReview: (id: string) =>
    request<{ deleted: boolean }>(`/admin/reviews/${id}`, { method: 'DELETE' }),

  // Parcels & Barcode System
  getParcels: (params?: { status?: string; search?: string }) => {
    const qs = new URLSearchParams();
    if (params?.status && params.status !== 'ALL') qs.set('status', params.status);
    if (params?.search) qs.set('search', params.search);
    const q = qs.toString() ? `?${qs.toString()}` : '';
    return request<{ parcels: AdminParcelOrder[] }>(`/admin/parcels${q}`);
  },
  lookupParcelByCode: (code: string) =>
    request<{ parcel: AdminParcelOrder }>(`/admin/parcels/lookup?code=${encodeURIComponent(code)}`),
  updateParcel: (
    orderId: string,
    data: {
      shipmentStatus?: string;
      carrier?: string | null;
      trackingNumber?: string | null;
      shippingNotes?: string | null;
    }
  ) =>
    request<{ parcel: AdminParcelOrder }>(`/admin/parcels/${orderId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  // Excel Import / Export
  parseExcelFile: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return request<{ headers: string[]; rows: Record<string, unknown>[]; totalRows: number }>(
      '/admin/excel/parse',
      { method: 'POST', body: form }
    );
  },
  importCustomersExcel: (rows: unknown[], skipDuplicates = true) =>
    request<{ created: number; skipped: number; errors: { email: string; reason: string }[] }>(
      '/admin/excel/import/customers',
      { method: 'POST', body: JSON.stringify({ rows, skipDuplicates }) }
    ),
  importInventoryExcel: (rows: unknown[]) =>
    request<{ updated: number; errors: { sku: string; reason: string }[] }>(
      '/admin/excel/import/inventory',
      { method: 'POST', body: JSON.stringify({ rows }) }
    ),
  importProductsExcel: (rows: unknown[]) =>
    request<{ created: number; skipped: number; errors: { sku: string; reason: string }[] }>(
      '/admin/excel/import/products',
      { method: 'POST', body: JSON.stringify({ rows }) }
    ),

  // Gift Cards
  getGiftCards: () => request<{ giftCards: AdminGiftCard[] }>('/admin/gift-cards'),
  createGiftCard: (data: {
    amountPkr: number;
    recipientName?: string;
    recipientEmail?: string;
    senderName?: string;
    message?: string;
    expiresAt?: string | null;
  }) =>
    request<{ giftCard: AdminGiftCard }>('/admin/gift-cards', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateGiftCard: (
    id: string,
    data: { isActive?: boolean; adjustAmountPkr?: number; note?: string }
  ) =>
    request<{ giftCard: AdminGiftCard }>(`/admin/gift-cards/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  // CMS Pages & FAQs
  getCmsPages: () => request<{ pages: AdminCmsPage[] }>('/admin/cms/pages'),
  saveCmsPage: (
    slug: string,
    data: {
      title: string;
      status: 'DRAFT' | 'PUBLISHED';
      contentJson: Record<string, unknown>;
      seoTitle?: string | null;
      seoDescription?: string | null;
      ogImageUrl?: string | null;
    }
  ) =>
    request<{ page: AdminCmsPage }>(`/admin/cms/pages/${encodeURIComponent(slug)}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  deleteCmsPage: (slug: string) =>
    request<{ deleted: boolean }>(`/admin/cms/pages/${encodeURIComponent(slug)}`, {
      method: 'DELETE',
    }),
  getFaqs: () => request<{ faqs: AdminFaqItem[] }>('/admin/cms/faqs'),
  createFaq: (data: Omit<AdminFaqItem, 'id'>) =>
    request<{ faq: AdminFaqItem }>('/admin/cms/faqs', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateFaq: (id: string, data: Partial<Omit<AdminFaqItem, 'id'>>) =>
    request<{ faq: AdminFaqItem }>(`/admin/cms/faqs/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  deleteFaq: (id: string) =>
    request<{ deleted: boolean }>(`/admin/cms/faqs/${id}`, { method: 'DELETE' }),

  // Notifications & Customer Edit & Security
  getNotifications: () =>
    request<{ notifications: AdminNotificationItem[]; unreadCount: number }>('/admin/notifications'),
  markNotificationRead: (id: string) =>
    request<{ notification: AdminNotificationItem }>(`/admin/notifications/${id}/read`, {
      method: 'PATCH',
    }),
  markAllNotificationsRead: () =>
    request<{ updated: boolean }>('/admin/notifications/read-all', { method: 'POST' }),
  updateCustomer: (
    id: string,
    data: {
      firstName?: string;
      lastName?: string;
      phone?: string | null;
      notes?: string | null;
      acceptsMarketing?: boolean;
    }
  ) =>
    request<{ customer: AdminCustomer }>(`/admin/customers/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  changeAdminPassword: (currentPassword: string, newPassword: string) =>
    request<{ updated: boolean }>('/admin/security/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),
  deleteCoupon: (id: string) =>
    request<{ deleted: boolean }>(`/admin/coupons/${id}`, { method: 'DELETE' }),

  // Recommendations Management
  getRecommendationSettings: () =>
    request<{ config: AdminRecommendationConfig; analytics: AdminRecommendationAnalytics }>(
      '/admin/recommendations/config'
    ),
  updateRecommendationSettings: (data: Partial<AdminRecommendationConfig>) =>
    request<{ config: AdminRecommendationConfig }>('/admin/recommendations/config', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  // Abandoned Cart Recovery
  getAbandonedCarts: (status = 'ALL') =>
    request<{
      config: AdminAbandonedCartConfig;
      metrics: {
        totalAbandoned: number;
        totalAbandonedValueCents: number;
        recoveredCount: number;
        recoveryRevenueCents: number;
        conversionRatePercent: number;
        pendingReminders: number;
        failedNotifications: number;
      };
      carts: AdminShoppingCartRow[];
    }>(`/admin/abandoned-carts?status=${encodeURIComponent(status)}`),
  updateAbandonedCartConfig: (data: Partial<AdminAbandonedCartConfig>) =>
    request<{ config: AdminAbandonedCartConfig }>('/admin/abandoned-carts/config', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  runAbandonedCartSweep: () =>
    request<{ markedAbandoned: number; markedExpired: number; remindersProcessed: number }>(
      '/admin/abandoned-carts/sweep',
      { method: 'POST' }
    ),
  sendManualCartReminder: (cartId: string, channel: 'EMAIL' | 'WHATSAPP', sequenceStep = 1) =>
    request<{ log: AdminShoppingCartRow['logs'][number] }>(
      `/admin/abandoned-carts/${cartId}/remind`,
      { method: 'POST', body: JSON.stringify({ channel, sequenceStep }) }
    ),
  updateAbandonedCartStatus: (cartId: string, status: string, resolvedReason?: string) =>
    request<{ cart: AdminShoppingCartRow }>(`/admin/abandoned-carts/${cartId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, resolvedReason }),
    }),

  // RBAC Users, Sessions & Audit Logs
  getAdminUsers: () =>
    request<{
      users: AdminUserAccount[];
      sessions: AdminSessionRow[];
      auditLogs: AdminAuditLogRow[];
    }>('/admin/users'),
  createAdminUser: (data: {
    email: string;
    fullName: string;
    role: 'SUPER_ADMIN' | 'ADMIN' | 'MANAGER' | 'STAFF';
    password: string;
  }) =>
    request<{ user: AdminUserAccount }>('/admin/users', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateAdminUser: (id: string, data: { role?: string; isActive?: boolean }) =>
    request<{ user: AdminUserAccount }>(`/admin/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  revokeAdminSession: (id: string) =>
    request<{ revoked: boolean }>(`/admin/sessions/${id}`, { method: 'DELETE' }),
};
