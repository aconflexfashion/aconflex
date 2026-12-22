import { prisma } from '../config/database.js';

export async function getRecommendationConfig() {
  return prisma.recommendationSetting.upsert({
    where: { id: 'default' },
    update: {},
    create: { id: 'default' },
  });
}

function isInStock(p: {
  variants: { inventory: { quantityOnHand: number; quantityReserved: number } | null }[];
}): boolean {
  return p.variants.some(
    (v) => Math.max(0, (v.inventory?.quantityOnHand ?? 0) - (v.inventory?.quantityReserved ?? 0)) > 0
  );
}

function mapProductCard(p: {
  id: string;
  slug: string;
  skuPrefix: string;
  gender: 'MEN' | 'WOMEN' | 'UNISEX';
  name: string;
  subtitle: string | null;
  description: string | null;
  fabricDetails: string | null;
  careInstructions: string | null;
  fitType: string | null;
  season: string | null;
  countryOfOrigin: string | null;
  priceCents: number;
  compareAtPriceCents: number | null;
  currency: string;
  status: string;
  isFeatured: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
  createdAt: Date;
  category: { slug: string; name: string };
  collections: { collection: { slug: string } }[];
  images: { url: string; colorName: string | null; isPrimary: boolean; sortOrder: number }[];
  variants: {
    id: string;
    sku: string;
    size: string;
    colorName: string;
    colorHex: string | null;
    priceCents: number | null;
    salePriceCents: number | null;
    inventory: { quantityOnHand: number; quantityReserved: number } | null;
  }[];
  reviews?: {
    id: string;
    authorName: string;
    rating: number;
    title: string | null;
    body: string | null;
    isVerified: boolean;
    createdAt: Date;
  }[];
}) {
  const hasSale = p.compareAtPriceCents != null && p.compareAtPriceCents > p.priceCents;
  const regularPrice = hasSale ? p.compareAtPriceCents! : p.priceCents;
  const salePrice = hasSale ? p.priceCents : null;

  return {
    id: p.id,
    slug: p.slug,
    skuPrefix: p.skuPrefix,
    gender: p.gender,
    name: p.name,
    subtitle: p.subtitle ?? '',
    description: p.description ?? '',
    fabricDetails: p.fabricDetails ?? '',
    fitType: p.fitType ?? '',
    season: p.season ?? '',
    countryOfOrigin: p.countryOfOrigin ?? '',
    careInstructions: p.careInstructions ?? '',
    priceCents: regularPrice,
    salePriceCents: salePrice,
    currency: p.currency,
    categorySlug: p.category.slug,
    categoryName: p.category.name,
    collectionSlugs: p.collections.map((c) => c.collection.slug),
    images: [...p.images]
      .sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary) || a.sortOrder - b.sortOrder)
      .map((i) => i.url),
    variants: p.variants.map((v) => ({
      id: v.id,
      sku: v.sku,
      size: v.size,
      colorName: v.colorName,
      colorHex: v.colorHex ?? '#171717',
      priceCents: v.salePriceCents ?? v.priceCents,
      stockQuantity: Math.max(
        0,
        (v.inventory?.quantityOnHand ?? 0) - (v.inventory?.quantityReserved ?? 0)
      ),
    })),
    badges: [
      ...(p.isNewArrival ? (['NEW'] as const) : []),
      ...(hasSale ? (['SALE'] as const) : []),
      ...(p.isBestSeller ? (['BEST_SELLER'] as const) : []),
    ],
    status: p.status,
    isFeatured: p.isFeatured,
    isNewArrival: p.isNewArrival,
    isBestSeller: p.isBestSeller,
    rating:
      (p.reviews?.length ?? 0) > 0
        ? Math.round(
            ((p.reviews ?? []).reduce((s, r) => s + r.rating, 0) / (p.reviews?.length ?? 1)) * 10
          ) / 10
        : 5,
    reviewCount: p.reviews?.length ?? 0,
    reviews: [],
    keywords: [p.name, p.category.name, p.gender, p.subtitle ?? ''].filter(Boolean),
  };
}

async function fetchActiveCatalog(excludedIds: string[]) {
  const products = await prisma.product.findMany({
    where: {
      status: 'ACTIVE',
      deletedAt: null,
      ...(excludedIds.length > 0 ? { id: { notIn: excludedIds } } : {}),
    },
    include: {
      category: { select: { slug: true, name: true } },
      collections: { include: { collection: { select: { slug: true } } } },
      images: true,
      variants: { include: { inventory: true } },
      reviews: { where: { isPublished: true }, select: { id: true, authorName: true, rating: true, title: true, body: true, isVerified: true, createdAt: true } },
    },
  });

  // Prioritize in-stock items first
  return products.sort((a, b) => Number(isInStock(b)) - Number(isInStock(a)));
}

export async function getHomeRecommendations(params: {
  sessionId?: string;
  customerId?: string;
}) {
  const cfg = await getRecommendationConfig();
  if (!cfg.enabled) {
    return {
      enabled: false,
      config: cfg,
      sections: {
        recommendedForYou: [],
        trending: [],
        bestSellers: [],
        recentlyAdded: [],
        frequentlyBoughtTogether: [],
        similarProducts: [],
      },
    };
  }

  const excludedIds = Array.isArray(cfg.excludedProductIdsJson)
    ? (cfg.excludedProductIdsJson as string[])
    : [];
  const featuredIds = Array.isArray(cfg.featuredProductIdsJson)
    ? (cfg.featuredProductIdsJson as string[])
    : [];
  const limit = Math.max(1, Math.min(12, cfg.maxItemsPerSection));

  const catalog = await fetchActiveCatalog(excludedIds);
  const inStockCatalog = catalog.filter(isInStock);
  const pool = inStockCatalog.length > 0 ? inStockCatalog : catalog;

  // Gather customer / guest signals
  const [viewEvents, wishlistItems, pastOrders] = await Promise.all([
    params.sessionId || params.customerId
      ? prisma.productViewEvent.findMany({
          where: {
            OR: [
              ...(params.customerId ? [{ customerId: params.customerId }] : []),
              ...(params.sessionId ? [{ sessionId: params.sessionId }] : []),
            ],
          },
          orderBy: { createdAt: 'desc' },
          take: 30,
        })
      : Promise.resolve([]),
    params.customerId
      ? prisma.wishlistItem.findMany({ where: { customerId: params.customerId } })
      : Promise.resolve([]),
    params.customerId
      ? prisma.order.findMany({
          where: { customerId: params.customerId, status: { not: 'CANCELLED' } },
          include: { items: { include: { variant: { select: { productId: true } } } } },
          take: 10,
        })
      : Promise.resolve([]),
  ]);

  const signalProductIds = new Set<string>([
    ...viewEvents.map((v) => v.productId),
    ...wishlistItems.map((w) => w.productId),
    ...pastOrders.flatMap((o) =>
      o.items.map((i) => i.variant?.productId).filter((x): x is string => Boolean(x))
    ),
  ]);

  const signalProducts = catalog.filter((p) => signalProductIds.has(p.id));
  const preferredCats = new Set(signalProducts.map((p) => p.categoryId));
  const preferredGenders = new Set(signalProducts.map((p) => p.gender));
  const avgSignalPrice =
    signalProducts.length > 0
      ? signalProducts.reduce((s, p) => s + p.priceCents, 0) / signalProducts.length
      : null;

  const usedIds = new Set<string>();
  const pickDistinct = (list: typeof pool, count: number, allowReuse = false) => {
    const out: typeof pool = [];
    for (const item of list) {
      if (!allowReuse && usedIds.has(item.id)) continue;
      out.push(item);
      usedIds.add(item.id);
      if (out.length >= count) break;
    }
    if (out.length < count && !allowReuse) {
      for (const item of list) {
        if (out.some((x) => x.id === item.id)) continue;
        out.push(item);
        if (out.length >= count) break;
      }
    }
    return out.map(mapProductCard);
  };

  // 1. Recommended For You
  const scoredForYou = [...pool].sort((a, b) => {
    const score = (p: (typeof pool)[number]) => {
      let s = 0;
      if (featuredIds.includes(p.id)) s += 50;
      if (preferredCats.has(p.id ? p.categoryId : '')) s += 25;
      if (preferredGenders.has(p.gender)) s += 15;
      if (avgSignalPrice) {
        const diffRatio = Math.abs(p.priceCents - avgSignalPrice) / avgSignalPrice;
        s += Math.max(0, 12 - diffRatio * 10);
      }
      if (p.isFeatured) s += 8;
      if (isInStock(p)) s += 10;
      return s;
    };
    return score(b) - score(a);
  });
  const recommendedForYou = cfg.showRecommendedForYou ? pickDistinct(scoredForYou, limit) : [];

  // 2. Trending (views + clicks in window)
  const trendSince = new Date(Date.now() - cfg.trendingWindowDays * 24 * 60 * 60 * 1000);
  const recentViews = await prisma.productViewEvent.groupBy({
    by: ['productId'],
    where: { createdAt: { gte: trendSince } },
    _count: { productId: true },
  });
  const viewCountMap = new Map(recentViews.map((r) => [r.productId, r._count.productId]));
  const trendingSorted = [...pool].sort(
    (a, b) =>
      (viewCountMap.get(b.id) ?? 0) + (b.isFeatured ? 2 : 0) -
      ((viewCountMap.get(a.id) ?? 0) + (a.isFeatured ? 2 : 0))
  );
  const trending = cfg.showTrending ? pickDistinct(trendingSorted, limit) : [];

  // 3. Best Sellers (real order item counts + isBestSeller)
  const bestSince = new Date(Date.now() - cfg.bestSellerWindowDays * 24 * 60 * 60 * 1000);
  const soldItems = await prisma.orderItem.findMany({
    where: { order: { placedAt: { gte: bestSince }, status: { not: 'CANCELLED' } } },
    include: { variant: { select: { productId: true } } },
  });
  const soldMap = new Map<string, number>();
  for (const it of soldItems) {
    if (it.variant?.productId) {
      soldMap.set(it.variant.productId, (soldMap.get(it.variant.productId) ?? 0) + it.quantity);
    }
  }
  const bestSorted = [...pool].sort(
    (a, b) =>
      (soldMap.get(b.id) ?? 0) + (b.isBestSeller ? 5 : 0) -
      ((soldMap.get(a.id) ?? 0) + (a.isBestSeller ? 5 : 0))
  );
  const bestSellers = cfg.showBestSellers ? pickDistinct(bestSorted, limit) : [];

  // 4. Recently Added
  const newestSorted = [...pool].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  const recentlyAdded = cfg.showRecentlyAdded ? pickDistinct(newestSorted, limit) : [];

  // 5. Frequently Bought Together (complementary categories)
  const anchor = signalProducts[0] ?? pool[0];
  const fbtSorted = [...pool].filter((p) => !anchor || p.id !== anchor.id);
  const frequentlyBoughtTogether = cfg.showFrequentlyBought ? pickDistinct(fbtSorted, limit, true) : [];

  // 6. Similar Products
  const similarSorted = [...pool].filter(
    (p) => !anchor || (p.id !== anchor.id && (p.categoryId === anchor.categoryId || p.gender === anchor.gender))
  );
  const similarProducts = cfg.showSimilar
    ? pickDistinct(similarSorted.length > 0 ? similarSorted : pool, limit, true)
    : [];

  return {
    enabled: true,
    config: cfg,
    sections: {
      recommendedForYou,
      trending,
      bestSellers,
      recentlyAdded,
      frequentlyBoughtTogether,
      similarProducts,
    },
  };
}

export async function getProductRecommendations(
  slug: string,
  params: { sessionId?: string; customerId?: string }
) {
  const cfg = await getRecommendationConfig();
  const excludedIds = Array.isArray(cfg.excludedProductIdsJson)
    ? (cfg.excludedProductIdsJson as string[])
    : [];
  const limit = Math.max(1, Math.min(8, cfg.maxItemsPerSection));

  const target = await prisma.product.findFirst({
    where: { slug, status: 'ACTIVE', deletedAt: null },
    select: { id: true, categoryId: true, gender: true, priceCents: true },
  });

  if (!target) {
    return {
      similarProducts: [],
      frequentlyBoughtTogether: [],
      customersAlsoViewed: [],
      relatedProducts: [],
    };
  }

  const catalog = await fetchActiveCatalog([...excludedIds, target.id]);
  const pool = catalog.filter(isInStock).length > 0 ? catalog.filter(isInStock) : catalog;

  // Similar products: same gender + category or closest price
  const similarRaw = [...pool].sort((a, b) => {
    const score = (p: (typeof pool)[number]) => {
      let s = 0;
      if (p.categoryId === target.categoryId) s += 30;
      if (p.gender === target.gender || p.gender === 'UNISEX') s += 20;
      const priceDiff = Math.abs(p.priceCents - target.priceCents) / Math.max(1, target.priceCents);
      s += Math.max(0, 15 - priceDiff * 15);
      return s;
    };
    return score(b) - score(a);
  });

  // Frequently bought together: co-ordered in orders, or complementary category in same gender
  const fbtRaw = pool.filter(
    (p) =>
      p.categoryId !== target.categoryId &&
      (p.gender === target.gender || p.gender === 'UNISEX' || target.gender === 'UNISEX')
  );

  // Customers also viewed: co-viewed in sessions that viewed target.id
  const coSessions = await prisma.productViewEvent.findMany({
    where: { productId: target.id },
    select: { sessionId: true },
    take: 50,
  });
  const sessionIds = coSessions.map((s) => s.sessionId);
  const coViews =
    sessionIds.length > 0
      ? await prisma.productViewEvent.groupBy({
          by: ['productId'],
          where: { sessionId: { in: sessionIds }, productId: { not: target.id } },
          _count: { productId: true },
          orderBy: { _count: { productId: 'desc' } },
          take: limit,
        })
      : [];
  const coViewIds = new Set(coViews.map((c) => c.productId));
  const alsoViewedRaw =
    coViewIds.size > 0
      ? pool.filter((p) => coViewIds.has(p.id))
      : [...pool].sort((a, b) => Number(b.isBestSeller) - Number(a.isBestSeller));

  const relatedRaw = pool.filter((p) => p.categoryId === target.categoryId);

  return {
    similarProducts: similarRaw.slice(0, limit).map(mapProductCard),
    frequentlyBoughtTogether: (fbtRaw.length > 0 ? fbtRaw : pool).slice(0, limit).map(mapProductCard),
    customersAlsoViewed: alsoViewedRaw.slice(0, limit).map(mapProductCard),
    relatedProducts: (relatedRaw.length > 0 ? relatedRaw : similarRaw).slice(0, limit).map(mapProductCard),
    hasBrowsingHistory: Boolean(params.sessionId || params.customerId),
  };
}

export async function getRecommendationAnalytics() {
  const [impressions, clicks, conversions, revenueAgg, bySection] = await Promise.all([
    prisma.recommendationEvent.count({ where: { eventType: 'IMPRESSION' } }),
    prisma.recommendationEvent.count({ where: { eventType: 'CLICK' } }),
    prisma.recommendationEvent.count({ where: { eventType: 'CONVERSION' } }),
    prisma.recommendationEvent.aggregate({
      where: { eventType: 'CONVERSION' },
      _sum: { revenueCents: true },
    }),
    prisma.recommendationEvent.groupBy({
      by: ['section', 'eventType'],
      _count: { id: true },
      _sum: { revenueCents: true },
    }),
  ]);

  const ctrPercent = impressions > 0 ? Math.round((clicks / impressions) * 1000) / 10 : 0;
  const conversionRatePercent = clicks > 0 ? Math.round((conversions / clicks) * 1000) / 10 : 0;

  return {
    impressions,
    clicks,
    conversions,
    ctrPercent,
    conversionRatePercent,
    revenueCents: revenueAgg._sum.revenueCents ?? 0,
    bySection: bySection.map((row) => ({
      section: row.section,
      eventType: row.eventType,
      count: row._count.id,
      revenueCents: row._sum.revenueCents ?? 0,
    })),
  };
}
