import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { Router, type Request } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { prisma } from '../config/database.js';
import { env } from '../config/env.js';
import {
  markCartRecovered,
  restoreCartByToken,
  syncShoppingCart,
} from '../services/abandonedCartService.js';
import {
  getHomeRecommendations,
  getProductRecommendations,
} from '../services/recommendationService.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const CUSTOMER_COOKIE_NAME = 'acx_customer_token';

function extractCustomerId(req: Request): string | null {
  const authHeader = req.headers.authorization;
  const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined;
  const cookieToken = req.cookies?.[CUSTOMER_COOKIE_NAME] as string | undefined;
  const token = bearer || cookieToken;
  if (!token) return null;
  try {
    const payload = jwt.verify(token, env.jwtSecret) as { customerId?: string; role?: string };
    if (payload.role !== 'CUSTOMER' || !payload.customerId) return null;
    return payload.customerId;
  } catch {
    return null;
  }
}

const router = Router();

function parseGenderFilter(raw?: unknown): ('MEN' | 'WOMEN' | 'UNISEX')[] | undefined {
  if (typeof raw !== 'string') return undefined;
  const upper = raw.toUpperCase();
  if (upper === 'MEN') return ['MEN', 'UNISEX'];
  if (upper === 'WOMEN') return ['WOMEN', 'UNISEX'];
  if (upper === 'UNISEX') return ['UNISEX'];
  return undefined;
}

function mapProductToStoreDto(p: {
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
    isActive: boolean;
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
    images: p.images
      .slice()
      .sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary) || a.sortOrder - b.sortOrder)
      .map((img) => img.url),
    colorImages: p.images
      .filter((img) => img.colorName)
      .map((img) => ({ colorName: img.colorName!, url: img.url })),
    variants: p.variants
      .filter((v) => v.isActive)
      .map((v) => ({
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
            ((p.reviews ?? []).reduce((sum, r) => sum + r.rating, 0) / (p.reviews?.length ?? 1)) * 10
          ) / 10
        : 0,
    reviewCount: p.reviews?.length ?? 0,
    reviews: (p.reviews ?? []).map((r) => ({
      id: r.id,
      authorName: r.authorName,
      rating: r.rating,
      title: r.title ?? '',
      body: r.body ?? '',
      dateLabel: r.createdAt.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
      verified: r.isVerified,
    })),
    keywords: [p.name, p.category.name, p.gender, p.subtitle ?? ''].filter(Boolean),
  };
}

router.get(
  '/bootstrap',
  asyncHandler(async (req, res) => {
    const genderFilter = parseGenderFilter(req.query.gender);

    const [banners, categories, collections, settings, cmsPages, faqs] = await Promise.all([
      prisma.promotionalBanner.findMany({
        where: {
          isActive: true,
          ...(genderFilter
            ? { OR: [{ targetGender: { in: genderFilter } }, { targetGender: null }] }
            : {}),
        },
        orderBy: [{ placement: 'asc' }, { sortOrder: 'asc' }],
      }),
      prisma.category.findMany({
        where: {
          isActive: true,
          ...(genderFilter ? { gender: { in: genderFilter } } : {}),
        },
        orderBy: { sortOrder: 'asc' },
      }),
      prisma.collection.findMany({
        where: {
          isActive: true,
          ...(genderFilter ? { gender: { in: genderFilter } } : {}),
        },
        orderBy: { sortOrder: 'asc' },
      }),
      prisma.storeSetting.findUnique({ where: { id: 'default' } }),
      prisma.cmsPage.findMany({
        where: { status: 'PUBLISHED' },
        orderBy: { slug: 'asc' },
      }),
      prisma.faqItem.findMany({
        where: { isPublished: true },
        orderBy: [{ category: 'asc' }, { sortOrder: 'asc' }],
      }),
    ]);

    res.json({
      success: true,
      data: {
        heroSlides: banners.filter((b) => b.placement === 'HOME_HERO'),
        promoBanners: banners.filter((b) => b.placement !== 'HOME_HERO'),
        categories,
        collections,
        cmsPages,
        faqs,
        settings: settings ?? {
          storeName: 'ACONFLEX',
          contactEmail: 'concierge@aconflex.com',
          contactPhone: '',
          whatsappNumber: '',
          deliveryChargeCents: 50000,
          freeShippingOverCents: 2500000,
          codEnabled: true,
          bankTransferEnabled: true,
          bankDetails: null,
          shippingPolicyText: null,
          returnPolicyText: null,
          instagramUrl: null,
          pinterestUrl: null,
        },
      },
    });
  })
);

router.get(
  '/products',
  asyncHandler(async (req, res) => {
    const genderFilter = parseGenderFilter(req.query.gender);
    const category = typeof req.query.category === 'string' ? req.query.category : undefined;
    const collection = typeof req.query.collection === 'string' ? req.query.collection : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : undefined;
    const size = typeof req.query.size === 'string' ? req.query.size : undefined;
    const color = typeof req.query.color === 'string' ? req.query.color : undefined;
    const minPrice = typeof req.query.minPrice === 'string' ? Number(req.query.minPrice) : undefined;
    const maxPrice = typeof req.query.maxPrice === 'string' ? Number(req.query.maxPrice) : undefined;
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'featured';
    const inStockOnly = req.query.inStock === '1';
    const onSaleOnly = req.query.onSale === '1';
    const isNewOnly = req.query.isNew === '1';
    const isFeaturedOnly = req.query.isFeatured === '1';

    const products = await prisma.product.findMany({
      where: {
        status: 'ACTIVE',
        deletedAt: null,
        ...(genderFilter ? { gender: { in: genderFilter } } : {}),
        ...(category && category !== 'all' ? { category: { slug: category } } : {}),
        ...(collection && collection !== 'all'
          ? { collections: { some: { collection: { slug: collection } } } }
          : {}),
        ...(isNewOnly ? { isNewArrival: true } : {}),
        ...(isFeaturedOnly ? { isFeatured: true } : {}),
        ...(onSaleOnly ? { compareAtPriceCents: { not: null } } : {}),
        ...(minPrice != null && !Number.isNaN(minPrice) ? { priceCents: { gte: minPrice } } : {}),
        ...(maxPrice != null && !Number.isNaN(maxPrice) ? { priceCents: { lte: maxPrice } } : {}),
        ...(search
          ? {
              OR: [
                { name: { contains: search } },
                { subtitle: { contains: search } },
                { searchKeywords: { contains: search } },
                { category: { name: { contains: search } } },
              ],
            }
          : {}),
      },
      include: {
        category: { select: { slug: true, name: true } },
        collections: { include: { collection: { select: { slug: true } } } },
        images: true,
        variants: { include: { inventory: true } },
        reviews: { where: { isPublished: true }, orderBy: { createdAt: 'desc' } },
      },
      orderBy:
        sort === 'newest'
          ? [{ isNewArrival: 'desc' }, { createdAt: 'desc' }]
          : sort === 'best-selling'
            ? [{ isBestSeller: 'desc' }, { createdAt: 'desc' }]
            : sort === 'price-asc'
              ? { priceCents: 'asc' }
              : sort === 'price-desc'
                ? { priceCents: 'desc' }
                : sort === 'name-asc'
                  ? { name: 'asc' }
                  : [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
    });

    let mapped = products.map(mapProductToStoreDto);

    if (size) {
      mapped = mapped.filter((p) => p.variants.some((v) => v.size === size && v.stockQuantity > 0));
    }
    if (color) {
      const targetColor = color.toLowerCase();
      mapped = mapped.filter((p) =>
        p.variants.some((v) => v.colorName.toLowerCase() === targetColor)
      );
    }
    if (inStockOnly) {
      mapped = mapped.filter((p) => p.variants.some((v) => v.stockQuantity > 0));
    }
    if (onSaleOnly) {
      mapped = mapped.filter((p) => p.salePriceCents != null);
    }

    res.json({ success: true, data: { products: mapped } });
  })
);

router.get(
  '/products/:slug',
  asyncHandler(async (req, res) => {
    const product = await prisma.product.findFirst({
      where: { slug: req.params.slug, status: 'ACTIVE', deletedAt: null },
      include: {
        category: { select: { slug: true, name: true } },
        collections: { include: { collection: { select: { slug: true } } } },
        images: true,
        variants: { include: { inventory: true } },
        reviews: { where: { isPublished: true }, orderBy: { createdAt: 'desc' } },
      },
    });

    if (!product) {
      throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
    }

    const related = await prisma.product.findMany({
      where: {
        id: { not: product.id },
        status: 'ACTIVE',
        deletedAt: null,
        gender: { in: product.gender === 'UNISEX' ? ['MEN', 'WOMEN', 'UNISEX'] : [product.gender, 'UNISEX'] },
      },
      take: 4,
      include: {
        category: { select: { slug: true, name: true } },
        collections: { include: { collection: { select: { slug: true } } } },
        images: true,
        variants: { include: { inventory: true } },
        reviews: { where: { isPublished: true }, orderBy: { createdAt: 'desc' } },
      },
    });

    res.json({
      success: true,
      data: {
        product: mapProductToStoreDto(product),
        related: related.map(mapProductToStoreDto),
      },
    });
  })
);

const createReviewSchema = z.object({
  authorName: z.string().trim().min(2, 'Name is required').max(120),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(2, 'Title is required').max(160),
  body: z.string().trim().min(4, 'Review comment is required').max(2000),
});

router.post(
  '/products/:slug/reviews',
  asyncHandler(async (req, res) => {
    const input = createReviewSchema.parse(req.body);
    const product = await prisma.product.findFirst({
      where: { slug: req.params.slug, status: 'ACTIVE', deletedAt: null },
      select: { id: true },
    });

    if (!product) {
      throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
    }

    const review = await prisma.review.create({
      data: {
        productId: product.id,
        authorName: input.authorName,
        rating: input.rating,
        title: input.title,
        body: input.body,
        isPublished: true,
        isVerified: false,
      },
    });

    res.status(201).json({
      success: true,
      data: {
        review: {
          id: review.id,
          authorName: review.authorName,
          rating: review.rating,
          title: review.title ?? '',
          body: review.body ?? '',
          dateLabel: review.createdAt.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
          verified: review.isVerified,
        },
      },
    });
  })
);

router.get(
  '/collections',
  asyncHandler(async (req, res) => {
    const genderFilter = parseGenderFilter(req.query.gender);
    const collections = await prisma.collection.findMany({
      where: {
        isActive: true,
        ...(genderFilter ? { gender: { in: genderFilter } } : {}),
      },
      orderBy: { sortOrder: 'asc' },
    });
    res.json({ success: true, data: { collections } });
  })
);

const couponValidateSchema = z.object({
  code: z.string().min(1).max(64),
  subtotalCents: z.number().int().nonnegative(),
});

router.post(
  '/coupons/validate',
  asyncHandler(async (req, res) => {
    const { code, subtotalCents } = couponValidateSchema.parse(req.body);
    const coupon = await prisma.coupon.findUnique({
      where: { code: code.trim().toUpperCase() },
    });

    if (!coupon || !coupon.isActive) {
      throw new AppError(400, 'INVALID_COUPON', 'This promotional code is invalid or inactive.');
    }

    const now = new Date();
    if ((coupon.startsAt && coupon.startsAt > now) || (coupon.endsAt && coupon.endsAt < now)) {
      throw new AppError(400, 'COUPON_EXPIRED', 'This promotional code has expired.');
    }

    if (coupon.usageLimit != null && coupon.usageCount >= coupon.usageLimit) {
      throw new AppError(400, 'COUPON_EXHAUSTED', 'This promotional code has reached its usage limit.');
    }

    if (coupon.minOrderCents != null && subtotalCents < coupon.minOrderCents) {
      throw new AppError(400, 'MIN_ORDER_NOT_MET', 'Minimum order amount not met for this code.');
    }

    let discountCents = 0;
    if (coupon.type === 'PERCENTAGE') {
      discountCents = Math.round((subtotalCents * coupon.value) / 100);
      if (coupon.maxDiscountCents != null) {
        discountCents = Math.min(discountCents, coupon.maxDiscountCents);
      }
    } else if (coupon.type === 'FIXED_AMOUNT') {
      discountCents = Math.min(coupon.value, subtotalCents);
    }

    res.json({
      success: true,
      data: {
        code: coupon.code,
        type: coupon.type,
        discountCents,
        freeShipping: coupon.type === 'FREE_SHIPPING',
      },
    });
  })
);

const createOrderSchema = z.object({
  fullName: z.string().trim().min(2).max(160),
  phone: z
    .string()
    .trim()
    .regex(/^(\+92|0)?3\d{9}$/, 'Enter a valid Pakistani mobile number (e.g. +923001234567).'),
  email: z.string().trim().email(),
  address: z.string().trim().min(5).max(255),
  city: z.string().trim().min(2).max(100),
  postalCode: z.string().trim().max(32).optional(),
  paymentMethod: z.enum(['CASH_ON_DELIVERY', 'BANK_TRANSFER']),
  couponCode: z.string().trim().max(64).optional(),
  giftCardCode: z.string().trim().max(64).optional(),
  sessionId: z.string().trim().max(80).optional(),
  customerNotes: z.string().trim().max(500).optional(),
  items: z
    .array(
      z.object({
        variantId: z.string().min(1),
        quantity: z.number().int().min(1).max(20),
      })
    )
    .min(1),
});

router.post(
  '/orders',
  asyncHandler(async (req, res) => {
    const input = createOrderSchema.parse(req.body);

    const created = await prisma.$transaction(async (tx) => {
      const settings = await tx.storeSetting.findUnique({ where: { id: 'default' } });
      const deliveryChargeCents = settings?.deliveryChargeCents ?? 50000;
      const freeOverCents = settings?.freeShippingOverCents ?? 2500000;

      const variants = await tx.productVariant.findMany({
        where: { id: { in: input.items.map((i) => i.variantId) }, isActive: true },
        include: { product: true, inventory: true },
      });

      const variantMap = new Map(variants.map((v) => [v.id, v]));
      let subtotalCents = 0;

      const orderItemsData = input.items.map((reqItem) => {
        const variant = variantMap.get(reqItem.variantId);
        if (!variant || variant.product.status !== 'ACTIVE') {
          throw new AppError(400, 'VARIANT_UNAVAILABLE', 'One or more selected items are unavailable.');
        }

        const available =
          (variant.inventory?.quantityOnHand ?? 0) - (variant.inventory?.quantityReserved ?? 0);
        if (available < reqItem.quantity) {
          throw new AppError(
            400,
            'INSUFFICIENT_STOCK',
            `Insufficient stock for ${variant.product.name} (${variant.size}).`
          );
        }

        const unitPriceCents = variant.priceCents ?? variant.product.priceCents;
        const lineTotal = unitPriceCents * reqItem.quantity;
        subtotalCents += lineTotal;

        return {
          variant,
          quantity: reqItem.quantity,
          unitPriceCents,
          totalPriceCents: lineTotal,
        };
      });

      let discountCents = 0;
      let freeShipping = false;
      let couponId: string | null = null;

      if (input.couponCode) {
        const coupon = await tx.coupon.findUnique({
          where: { code: input.couponCode.toUpperCase() },
        });
        if (coupon && coupon.isActive) {
          couponId = coupon.id;
          if (coupon.type === 'PERCENTAGE') {
            discountCents = Math.round((subtotalCents * coupon.value) / 100);
          } else if (coupon.type === 'FIXED_AMOUNT') {
            discountCents = Math.min(coupon.value, subtotalCents);
          } else if (coupon.type === 'FREE_SHIPPING') {
            freeShipping = true;
          }
          await tx.coupon.update({
            where: { id: coupon.id },
            data: { usageCount: { increment: 1 } },
          });
        }
      }

      const afterDiscount = Math.max(0, subtotalCents - discountCents);
      const shippingCents = freeShipping || afterDiscount >= freeOverCents ? 0 : deliveryChargeCents;
      let giftCardCents = 0;
      let appliedGiftCardCode: string | null = null;
      const preGiftTotal = afterDiscount + shippingCents;

      if (input.giftCardCode) {
        const gc = await tx.giftCard.findUnique({
          where: { code: input.giftCardCode.trim().toUpperCase() },
        });
        if (!gc || !gc.isActive) {
          throw new AppError(400, 'INVALID_GIFT_CARD', 'Gift card code is invalid or inactive.');
        }
        if (gc.expiresAt && gc.expiresAt < new Date()) {
          throw new AppError(400, 'EXPIRED_GIFT_CARD', 'This gift card has expired.');
        }
        if (gc.currentBalanceCents <= 0) {
          throw new AppError(400, 'EMPTY_GIFT_CARD', 'This gift card has zero remaining balance.');
        }
        giftCardCents = Math.min(gc.currentBalanceCents, preGiftTotal);
        appliedGiftCardCode = gc.code;
        const nextBalance = gc.currentBalanceCents - giftCardCents;
        await tx.giftCard.update({
          where: { id: gc.id },
          data: {
            currentBalanceCents: nextBalance,
            transactions: {
              create: {
                type: 'REDEMPTION',
                amountCents: -giftCardCents,
                balanceAfterCents: nextBalance,
                note: `Redeemed at checkout`,
              },
            },
          },
        });
      }

      const totalCents = Math.max(0, preGiftTotal - giftCardCents);

      const [firstName, ...restName] = input.fullName.split(' ');
      const customer = await tx.customer.upsert({
        where: { email: input.email.toLowerCase() },
        update: { phone: input.phone },
        create: {
          email: input.email.toLowerCase(),
          firstName: firstName || input.fullName,
          lastName: restName.join(' ') || '-',
          phone: input.phone,
          isGuest: true,
        },
      });

      const orderNumber = `ACX-${Date.now().toString().slice(-6)}`;
      const parcelBarcode = `ACXPKG${Date.now().toString(36).toUpperCase()}${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

      const order = await tx.order.create({
        data: {
          orderNumber,
          parcelBarcode,
          customerId: customer.id,
          customerEmail: input.email.toLowerCase(),
          couponId,
          giftCardCode: appliedGiftCardCode,
          giftCardCents,
          status: 'PENDING',
          currency: 'PKR',
          subtotalCents,
          discountCents,
          shippingCents,
          totalCents,
          customerNotes: input.customerNotes ?? null,
          shippingAddressJson: {
            fullName: input.fullName,
            phone: input.phone,
            address: input.address,
            city: input.city,
            postalCode: input.postalCode ?? '',
            country: 'PK',
          },
          items: {
            create: orderItemsData.map((item) => ({
              variantId: item.variant.id,
              productNameSnapshot: item.variant.product.name,
              skuSnapshot: item.variant.sku,
              sizeSnapshot: item.variant.size,
              colorSnapshot: item.variant.colorName,
              unitPriceCents: item.unitPriceCents,
              quantity: item.quantity,
              totalPriceCents: item.totalPriceCents,
            })),
          },
          payments: {
            create: {
              provider: input.paymentMethod === 'CASH_ON_DELIVERY' ? 'cod' : 'bank_transfer',
              method: input.paymentMethod,
              status: 'PENDING',
              amountCents: totalCents,
              currency: 'PKR',
            },
          },
          shipment: {
            create: {
              parcelCode: parcelBarcode,
              status: 'AWAITING_PACKING',
            },
          },
        },
        include: { items: true, payments: true, shipment: true },
      });

      await tx.notification.create({
        data: {
          customerId: customer.id,
          channel: 'IN_APP',
          status: 'PENDING',
          recipient: 'ADMIN',
          subject: `New Order ${orderNumber} (${Math.round(totalCents / 100).toLocaleString('en-PK')} PKR)`,
          body: `${input.fullName} (${input.city}) placed order ${orderNumber} with ${orderItemsData.length} item(s). Barcode: ${parcelBarcode}`,
          metadataJson: { type: 'NEW_ORDER', orderId: order.id, orderNumber, parcelBarcode },
        },
      });

      for (const item of orderItemsData) {
        if (item.variant.inventory) {
          await tx.inventoryItem.update({
            where: { id: item.variant.inventory.id },
            data: { quantityOnHand: { decrement: item.quantity } },
          });
          await tx.inventoryMovement.create({
            data: {
              inventoryItemId: item.variant.inventory.id,
              type: 'SALE_DEDUCTION',
              quantityDelta: -item.quantity,
              referenceType: 'ORDER',
              referenceId: order.id,
              note: `Order ${orderNumber}`,
            },
          });
        }
      }

      return order;
    });

    await markCartRecovered({
      sessionId: input.sessionId ?? null,
      customerId: created.customerId,
      customerEmail: input.email,
      orderId: created.id,
    });

    res.status(201).json({
      success: true,
      data: {
        orderNumber: created.orderNumber,
        status: created.status,
        totalCents: created.totalCents,
        currency: created.currency,
        placedAt: created.placedAt,
      },
    });
  })
);

router.get(
  '/orders/:orderNumber',
  asyncHandler(async (req, res) => {
    const order = await prisma.order.findUnique({
      where: { orderNumber: req.params.orderNumber },
      include: { items: true, shipment: true, payments: true },
    });

    if (!order) {
      throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found.');
    }

    res.json({ success: true, data: { order } });
  })
);

const strongPasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters.')
  .max(128)
  .regex(/[A-Z]/, 'Password must include at least one uppercase letter.')
  .regex(/[a-z]/, 'Password must include at least one lowercase letter.')
  .regex(/\d/, 'Password must include at least one number.')
  .regex(/[^A-Za-z0-9]/, 'Password must include at least one special character.');

// Customer Auth & Account Portal
router.post(
  '/auth/register',
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        name: z.string().trim().min(2).max(120),
        email: z.string().trim().email(),
        phone: z.string().trim().max(32).optional(),
        password: strongPasswordSchema,
      })
      .parse(req.body);

    const email = body.email.toLowerCase();
    const parts = body.name.split(/\s+/);
    const firstName = parts[0] || body.name;
    const lastName = parts.slice(1).join(' ') || '-';

    const existing = await prisma.customer.findUnique({ where: { email } });
    if (existing && !existing.isGuest && existing.passwordHash) {
      throw new AppError(409, 'EMAIL_EXISTS', 'An account with this email already exists.');
    }

    const passwordHash = await bcrypt.hash(body.password, 12);
    const customer = existing
      ? await prisma.customer.update({
          where: { id: existing.id },
          data: {
            firstName,
            lastName,
            phone: body.phone || existing.phone,
            passwordHash,
            isGuest: false,
            isActive: true,
          },
        })
      : await prisma.customer.create({
          data: {
            email,
            firstName,
            lastName,
            phone: body.phone || null,
            passwordHash,
            isGuest: false,
            isActive: true,
          },
        });

    const token = jwt.sign({ customerId: customer.id, role: 'CUSTOMER' }, env.jwtSecret, {
      expiresIn: '7d',
    });
    res.cookie(CUSTOMER_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.isProduction,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.status(201).json({
      success: true,
      data: {
        customer: {
          id: customer.id,
          name: `${customer.firstName} ${customer.lastName}`.replace(/\s+-$/, '').trim(),
          email: customer.email,
          phone: customer.phone,
          createdAt: customer.createdAt,
        },
        token,
      },
    });
  })
);

router.post(
  '/auth/login',
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        email: z.string().trim().email(),
        password: z.string().min(6).max(128),
      })
      .parse(req.body);

    const customer = await prisma.customer.findUnique({
      where: { email: body.email.toLowerCase() },
    });
    if (!customer || !customer.passwordHash || !customer.isActive) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }

    const valid = await bcrypt.compare(body.password, customer.passwordHash);
    if (!valid) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }

    const token = jwt.sign({ customerId: customer.id, role: 'CUSTOMER' }, env.jwtSecret, {
      expiresIn: '7d',
    });
    res.cookie(CUSTOMER_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.isProduction,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.json({
      success: true,
      data: {
        customer: {
          id: customer.id,
          name: `${customer.firstName} ${customer.lastName}`.replace(/\s+-$/, '').trim(),
          email: customer.email,
          phone: customer.phone,
          createdAt: customer.createdAt,
        },
        token,
      },
    });
  })
);

router.post(
  '/auth/logout',
  asyncHandler(async (_req, res) => {
    res.clearCookie(CUSTOMER_COOKIE_NAME);
    res.json({ success: true, data: { loggedOut: true } });
  })
);

router.get(
  '/auth/me',
  asyncHandler(async (req, res) => {
    const customerId = extractCustomerId(req);
    if (!customerId) throw new AppError(401, 'UNAUTHORIZED', 'Not signed in.');

    const customer = await prisma.customer.findUnique({ where: { id: customerId } });
    if (!customer || !customer.isActive) throw new AppError(401, 'UNAUTHORIZED', 'Not signed in.');

    res.json({
      success: true,
      data: {
        customer: {
          id: customer.id,
          name: `${customer.firstName} ${customer.lastName}`.replace(/\s+-$/, '').trim(),
          email: customer.email,
          phone: customer.phone,
          createdAt: customer.createdAt,
        },
      },
    });
  })
);

router.get(
  '/account/orders',
  asyncHandler(async (req, res) => {
    const customerId = extractCustomerId(req);
    if (!customerId) throw new AppError(401, 'UNAUTHORIZED', 'Sign in required.');

    const orders = await prisma.order.findMany({
      where: { customerId },
      include: { items: true, shipment: true },
      orderBy: { placedAt: 'desc' },
      take: 30,
    });

    res.json({ success: true, data: { orders } });
  })
);

router.post(
  '/auth/reset-password',
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        email: z.string().trim().email(),
        phone: z.string().trim().optional(),
        newPassword: strongPasswordSchema,
      })
      .parse(req.body);

    const customer = await prisma.customer.findUnique({
      where: { email: body.email.toLowerCase() },
    });
    if (!customer || !customer.isActive || customer.isGuest) {
      throw new AppError(404, 'ACCOUNT_NOT_FOUND', 'No registered customer account found for this email.');
    }

    if (customer.phone && body.phone) {
      const normDb = customer.phone.replace(/[^\d]/g, '').slice(-10);
      const normIn = body.phone.replace(/[^\d]/g, '').slice(-10);
      if (normDb && normIn && normDb !== normIn) {
        throw new AppError(400, 'PHONE_MISMATCH', 'Registered phone number does not match this account.');
      }
    }

    const passwordHash = await bcrypt.hash(body.newPassword, 12);
    await prisma.customer.update({
      where: { id: customer.id },
      data: { passwordHash },
    });

    res.json({ success: true, data: { reset: true } });
  })
);

router.get(
  '/account/addresses',
  asyncHandler(async (req, res) => {
    const customerId = extractCustomerId(req);
    if (!customerId) throw new AppError(401, 'UNAUTHORIZED', 'Sign in required.');

    const addresses = await prisma.customerAddress.findMany({
      where: { customerId },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
    res.json({ success: true, data: { addresses } });
  })
);

router.post(
  '/account/addresses',
  asyncHandler(async (req, res) => {
    const customerId = extractCustomerId(req);
    if (!customerId) throw new AppError(401, 'UNAUTHORIZED', 'Sign in required.');

    const body = z
      .object({
        label: z.string().trim().max(60).optional(),
        recipientName: z.string().trim().min(2).max(160),
        phone: z.string().trim().min(7).max(32),
        line1: z.string().trim().min(5).max(255),
        city: z.string().trim().min(2).max(100),
        postalCode: z.string().trim().max(32).default('00000'),
        isDefault: z.boolean().optional(),
      })
      .parse(req.body);

    if (body.isDefault) {
      await prisma.customerAddress.updateMany({
        where: { customerId },
        data: { isDefault: false },
      });
    }

    const address = await prisma.customerAddress.create({
      data: {
        customerId,
        label: body.label || 'Home',
        recipientName: body.recipientName,
        phone: body.phone,
        line1: body.line1,
        city: body.city,
        postalCode: body.postalCode || '00000',
        countryCode: 'PK',
        isDefault: body.isDefault ?? true,
      },
    });
    res.status(201).json({ success: true, data: { address } });
  })
);

router.delete(
  '/account/addresses/:id',
  asyncHandler(async (req, res) => {
    const customerId = extractCustomerId(req);
    if (!customerId) throw new AppError(401, 'UNAUTHORIZED', 'Sign in required.');

    await prisma.customerAddress.deleteMany({
      where: { id: String(req.params.id), customerId },
    });
    res.json({ success: true, data: { deleted: true } });
  })
);

router.post(
  '/contact',
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        name: z.string().trim().min(2).max(120),
        email: z.string().trim().email(),
        message: z.string().trim().min(5).max(3000),
      })
      .parse(req.body);

    const saved = await prisma.notification.create({
      data: {
        channel: 'IN_APP',
        status: 'PENDING',
        recipient: 'aconflexfashionapparel@gmail.com',
        subject: `Contact Inquiry from ${body.name} (${body.email})`,
        body: body.message,
        metadataJson: { senderName: body.name, senderEmail: body.email },
      },
    });

    res.status(201).json({
      success: true,
      data: { inquiryId: saved.id, recorded: true },
    });
  })
);

router.post(
  '/newsletter',
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        email: z.string().trim().email('Please enter a valid email address.'),
      })
      .parse(req.body);

    const saved = await prisma.notification.create({
      data: {
        channel: 'EMAIL',
        status: 'PENDING',
        recipient: body.email.toLowerCase(),
        subject: 'ACONFLEX Newsletter Subscription',
        body: `Subscriber: ${body.email.toLowerCase()}`,
        metadataJson: { type: 'NEWSLETTER', email: body.email.toLowerCase() },
      },
    });

    res.status(201).json({
      success: true,
      data: { subscriptionId: saved.id, subscribed: true },
    });
  })
);

// ============================================================================
// SMART RECOMMENDATIONS & RECENTLY VIEWED
// ============================================================================

router.get(
  '/recommendations/home',
  asyncHandler(async (req, res) => {
    const sessionId = typeof req.query.sessionId === 'string' ? req.query.sessionId : undefined;
    const customerId = extractCustomerId(req) ?? undefined;
    const result = await getHomeRecommendations({ sessionId, customerId });
    res.json({ success: true, data: result });
  })
);

router.get(
  '/recommendations/product/:slug',
  asyncHandler(async (req, res) => {
    const sessionId = typeof req.query.sessionId === 'string' ? req.query.sessionId : undefined;
    const customerId = extractCustomerId(req) ?? undefined;
    const result = await getProductRecommendations(req.params.slug!, { sessionId, customerId });
    res.json({ success: true, data: result });
  })
);

router.post(
  '/recommendations/track',
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        sessionId: z.string().trim().min(1).max(80),
        productId: z.string().trim().min(1).max(64),
        eventType: z.enum(['VIEW', 'IMPRESSION', 'CLICK', 'CONVERSION']),
        section: z.string().trim().max(64).optional(),
        orderId: z.string().trim().max(64).optional(),
        revenueCents: z.number().int().min(0).optional(),
      })
      .parse(req.body);

    const customerId = extractCustomerId(req);

    const productExists = await prisma.product.findUnique({
      where: { id: body.productId },
      select: { id: true },
    });
    if (!productExists) {
      res.json({ success: true, data: { tracked: false } });
      return;
    }

    if (body.eventType === 'VIEW') {
      await prisma.productViewEvent.create({
        data: {
          sessionId: body.sessionId,
          customerId,
          productId: body.productId,
          source: body.section ?? 'pdp',
        },
      });
    } else {
      await prisma.recommendationEvent.create({
        data: {
          sessionId: body.sessionId,
          customerId,
          productId: body.productId,
          section: body.section ?? 'general',
          eventType: body.eventType,
          orderId: body.orderId ?? null,
          revenueCents: body.revenueCents ?? 0,
        },
      });
    }

    res.json({ success: true, data: { tracked: true } });
  })
);

router.post(
  '/recommendations/merge-guest',
  asyncHandler(async (req, res) => {
    const customerId = extractCustomerId(req);
    if (!customerId) throw new AppError(401, 'UNAUTHORIZED', 'Sign in required.');
    const body = z.object({ sessionId: z.string().trim().min(1).max(80) }).parse(req.body);

    await Promise.all([
      prisma.productViewEvent.updateMany({
        where: { sessionId: body.sessionId, customerId: null },
        data: { customerId },
      }),
      prisma.shoppingCart.updateMany({
        where: { sessionId: body.sessionId, customerId: null, status: { in: ['ACTIVE', 'ABANDONED'] } },
        data: { customerId },
      }),
    ]);

    res.json({ success: true, data: { merged: true } });
  })
);

// ============================================================================
// ABANDONED CART SYNC & RESTORE
// ============================================================================

router.post(
  '/carts/sync',
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        sessionId: z.string().trim().min(1).max(80),
        customerEmail: z.string().trim().email().optional().or(z.literal('')),
        customerName: z.string().trim().max(160).optional(),
        whatsappNumber: z.string().trim().max(32).optional(),
        items: z.array(
          z.object({
            productId: z.string(),
            productSlug: z.string(),
            productName: z.string(),
            variantId: z.string(),
            sku: z.string(),
            size: z.string(),
            colorName: z.string(),
            unitPriceCents: z.number().int().min(0),
            imageUrl: z.string().nullable(),
            quantity: z.number().int().min(1),
          })
        ),
      })
      .parse(req.body);

    const customerId = extractCustomerId(req);
    const cart = await syncShoppingCart({
      sessionId: body.sessionId,
      customerId,
      customerEmail: body.customerEmail || null,
      customerName: body.customerName || null,
      whatsappNumber: body.whatsappNumber || null,
      items: body.items,
    });

    res.json({
      success: true,
      data: { cartId: cart.id, recoveryToken: cart.recoveryToken },
    });
  })
);

router.get(
  '/carts/restore/:token',
  asyncHandler(async (req, res) => {
    const restored = await restoreCartByToken(req.params.token!);
    if (!restored) {
      throw new AppError(404, 'CART_NOT_FOUND', 'Recovery link is invalid or expired.');
    }
    res.json({ success: true, data: restored });
  })
);

router.post(
  '/carts/opt-out',
  asyncHandler(async (req, res) => {
    const body = z.object({ token: z.string().trim().min(1) }).parse(req.body);
    await prisma.shoppingCart.updateMany({
      where: { recoveryToken: body.token },
      data: { marketingOptOut: true, status: 'EXCLUDED' },
    });
    res.json({ success: true, data: { optedOut: true } });
  })
);

export { router as storeRouter };
