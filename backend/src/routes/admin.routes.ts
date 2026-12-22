import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { slugify } from '@fashion-store/shared';
import { prisma } from '../config/database.js';
import { env } from '../config/env.js';
import { requireSuperAdmin } from '../middleware/auth.js';
import { DEFAULT_WELCOME_MESSAGE, getSafeAiConfig } from '../services/aiService.js';
import {
  createKnowledgeEntry,
  deleteKnowledgeEntry,
  listKnowledgeEntries,
  updateKnowledgeEntry,
} from '../services/knowledgeService.js';
import { getCatalogEmbeddingCacheSize } from '../services/matchingEngine.js';
import { checkOllamaHealth } from '../services/ollamaService.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { adminExtendedRouter } from './adminExtended.routes.js';

const router = Router();
router.use(requireSuperAdmin);

const storageRoot = path.resolve(process.cwd(), env.storageDir);
const productsUploadDir = path.join(storageRoot, 'products');
fs.mkdirSync(productsUploadDir, { recursive: true });

const ALLOWED_MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, productsUploadDir),
    filename: (_req, file, cb) => {
      const safeExt = ALLOWED_MIME_TO_EXT[file.mimetype] || '.jpg';
      cb(null, `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${safeExt}`);
    },
  }),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const mimeAllowed = Boolean(ALLOWED_MIME_TO_EXT[file.mimetype]);
    const extAllowed = ALLOWED_EXTENSIONS.has(ext);

    if (!mimeAllowed || !extAllowed) {
      cb(new AppError(400, 'INVALID_FILE_TYPE', 'Only JPEG, PNG, and WebP images are allowed.'));
      return;
    }
    cb(null, true);
  },
});

// 1. Dashboard Overview (Real DB Analytics with Date Filtering)
router.get(
  '/dashboard',
  asyncHandler(async (req, res) => {
    const range = typeof req.query.range === 'string' ? req.query.range : '30d';
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const startOfMonth = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    let rangeStart: Date | undefined;
    if (range === 'today') rangeStart = startOfToday;
    else if (range === '7d') rangeStart = startOfWeek;
    else if (range === '30d') rangeStart = startOfMonth;
    else if (range === '90d') rangeStart = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);

    const [
      totalOrders,
      pendingOrders,
      completedOrders,
      cancelledOrders,
      totalCustomers,
      totalProducts,
      revenueAgg,
      todayRevAgg,
      weekRevAgg,
      monthRevAgg,
      recentOrders,
      recentCustomers,
      lowStock,
      outOfStockCount,
      statusGroups,
      filteredOrders,
      orderItemsWithGender,
    ] = await Promise.all([
      prisma.order.count(),
      prisma.order.count({ where: { status: { in: ['PENDING', 'CONFIRMED', 'PROCESSING'] } } }),
      prisma.order.count({ where: { status: 'DELIVERED' } }),
      prisma.order.count({ where: { status: 'CANCELLED' } }),
      prisma.customer.count({ where: { deletedAt: null } }),
      prisma.product.count({ where: { deletedAt: null } }),
      prisma.order.aggregate({
        _sum: { totalCents: true },
        where: { status: { notIn: ['CANCELLED', 'REFUNDED'] } },
      }),
      prisma.order.aggregate({
        _sum: { totalCents: true },
        where: { status: { notIn: ['CANCELLED', 'REFUNDED'] }, placedAt: { gte: startOfToday } },
      }),
      prisma.order.aggregate({
        _sum: { totalCents: true },
        where: { status: { notIn: ['CANCELLED', 'REFUNDED'] }, placedAt: { gte: startOfWeek } },
      }),
      prisma.order.aggregate({
        _sum: { totalCents: true },
        where: { status: { notIn: ['CANCELLED', 'REFUNDED'] }, placedAt: { gte: startOfMonth } },
      }),
      prisma.order.findMany({
        take: 8,
        orderBy: { placedAt: 'desc' },
        include: { items: true, customer: true, payments: true },
      }),
      prisma.customer.findMany({
        where: { deletedAt: null },
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: { id: true, firstName: true, lastName: true, email: true, createdAt: true },
      }),
      prisma.inventoryItem.findMany({
        where: { quantityOnHand: { lte: 5 } },
        take: 10,
        orderBy: { quantityOnHand: 'asc' },
        include: {
          variant: { include: { product: { select: { name: true, slug: true, gender: true } } } },
        },
      }),
      prisma.inventoryItem.count({ where: { quantityOnHand: { lte: 0 } } }),
      prisma.order.groupBy({ by: ['status'], _count: { _all: true } }),
      prisma.order.findMany({
        where: {
          status: { notIn: ['CANCELLED', 'REFUNDED'] },
          ...(rangeStart ? { placedAt: { gte: rangeStart } } : {}),
        },
        select: { placedAt: true, totalCents: true },
        orderBy: { placedAt: 'asc' },
      }),
      prisma.orderItem.findMany({
        where: {
          order: {
            status: { notIn: ['CANCELLED', 'REFUNDED'] },
            ...(rangeStart ? { placedAt: { gte: rangeStart } } : {}),
          },
        },
        select: {
          productNameSnapshot: true,
          quantity: true,
          totalPriceCents: true,
          variant: {
            select: {
              product: { select: { gender: true, category: { select: { name: true } } } },
            },
          },
        },
      }),
    ]);

    const totalRevenueCents = revenueAgg._sum.totalCents ?? 0;
    const validOrderCount = await prisma.order.count({
      where: { status: { notIn: ['CANCELLED', 'REFUNDED'] } },
    });
    const averageOrderValueCents =
      validOrderCount > 0 ? Math.round(totalRevenueCents / validOrderCount) : 0;

    // Sales & Orders by Date
    const dateMap = new Map<string, { revenue: number; orders: number }>();
    for (const o of filteredOrders) {
      const label = o.placedAt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const prev = dateMap.get(label) ?? { revenue: 0, orders: 0 };
      dateMap.set(label, {
        revenue: prev.revenue + Math.round(o.totalCents / 100),
        orders: prev.orders + 1,
      });
    }
    const salesSeries = Array.from(dateMap.entries()).map(([label, v]) => ({
      label,
      revenue: v.revenue,
      orders: v.orders,
    }));

    // Men vs Women sales & Top categories & Bestsellers
    const genderSales: Record<'MEN' | 'WOMEN' | 'UNISEX', number> = {
      MEN: 0,
      WOMEN: 0,
      UNISEX: 0,
    };
    const categorySales = new Map<string, number>();
    const productSales = new Map<string, { unitsSold: number; revenueCents: number }>();

    for (const item of orderItemsWithGender) {
      const g = item.variant?.product.gender ?? 'MEN';
      genderSales[g] += item.totalPriceCents;

      const catName = item.variant?.product.category.name ?? 'Uncategorized';
      categorySales.set(catName, (categorySales.get(catName) ?? 0) + item.totalPriceCents);

      const pStat = productSales.get(item.productNameSnapshot) ?? { unitsSold: 0, revenueCents: 0 };
      productSales.set(item.productNameSnapshot, {
        unitsSold: pStat.unitsSold + item.quantity,
        revenueCents: pStat.revenueCents + item.totalPriceCents,
      });
    }

    const bestSellingProducts = Array.from(productSales.entries())
      .map(([name, s]) => ({ name, ...s }))
      .sort((a, b) => b.unitsSold - a.unitsSold)
      .slice(0, 5);

    const topCategories = Array.from(categorySales.entries())
      .map(([name, revenueCents]) => ({ name, revenueCents }))
      .sort((a, b) => b.revenueCents - a.revenueCents)
      .slice(0, 5);

    res.json({
      success: true,
      data: {
        kpis: {
          totalOrders,
          totalRevenueCents,
          todayRevenueCents: todayRevAgg._sum.totalCents ?? 0,
          weeklyRevenueCents: weekRevAgg._sum.totalCents ?? 0,
          monthlyRevenueCents: monthRevAgg._sum.totalCents ?? 0,
          pendingOrders,
          completedOrders,
          cancelledOrders,
          totalCustomers,
          totalProducts,
          averageOrderValueCents,
          outOfStockCount,
        },
        salesSeries,
        genderSales: [
          { gender: 'MEN', revenueCents: genderSales.MEN },
          { gender: 'WOMEN', revenueCents: genderSales.WOMEN },
          { gender: 'UNISEX', revenueCents: genderSales.UNISEX },
        ],
        topCategories,
        orderStatusCounts: statusGroups.map((g) => ({ status: g.status, count: g._count._all })),
        bestSellingProducts,
        recentOrders,
        recentCustomers,
        lowStockItems: lowStock,
      },
    });
  })
);

// 2. Single & Multiple Image Upload + Media Library
router.post(
  '/upload',
  upload.single('image'),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      throw new AppError(400, 'NO_FILE', 'Please attach an image file.');
    }
    const folder = typeof req.query.folder === 'string' ? req.query.folder.slice(0, 64) : 'general';
    const url = `/storage/products/${req.file.filename}`;
    const asset = await prisma.mediaAsset.create({
      data: {
        filename: req.file.filename,
        originalName: req.file.originalname.slice(0, 255),
        mimeType: req.file.mimetype,
        sizeBytes: req.file.size,
        url,
        folder,
      },
    });
    res.status(201).json({
      success: true,
      data: { url, asset },
    });
  })
);

router.post(
  '/upload/multiple',
  upload.array('images', 10),
  asyncHandler(async (req, res) => {
    const files = (req.files as Express.Multer.File[]) ?? [];
    if (files.length === 0) {
      throw new AppError(400, 'NO_FILES', 'Please attach at least one image file.');
    }
    const folder = typeof req.query.folder === 'string' ? req.query.folder.slice(0, 64) : 'products';
    const assets = await Promise.all(
      files.map((f) =>
        prisma.mediaAsset.create({
          data: {
            filename: f.filename,
            originalName: f.originalname.slice(0, 255),
            mimeType: f.mimetype,
            sizeBytes: f.size,
            url: `/storage/products/${f.filename}`,
            folder,
          },
        })
      )
    );
    res.status(201).json({
      success: true,
      data: {
        urls: assets.map((a) => a.url),
        assets,
      },
    });
  })
);

router.get(
  '/media',
  asyncHandler(async (req, res) => {
    const folder = typeof req.query.folder === 'string' && req.query.folder !== 'ALL' ? req.query.folder : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : undefined;

    const assets = await prisma.mediaAsset.findMany({
      where: {
        ...(folder ? { folder } : {}),
        ...(search ? { OR: [{ originalName: { contains: search } }, { altText: { contains: search } }] } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    res.json({ success: true, data: { assets } });
  })
);

router.patch(
  '/media/:id',
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        altText: z.string().max(255).nullable().optional(),
        folder: z.string().min(1).max(64).optional(),
      })
      .parse(req.body);

    const asset = await prisma.mediaAsset.update({
      where: { id: req.params.id },
      data: body,
    });
    res.json({ success: true, data: { asset } });
  })
);

router.delete(
  '/media/:id',
  asyncHandler(async (req, res) => {
    const asset = await prisma.mediaAsset.findUnique({ where: { id: req.params.id } });
    if (!asset) throw new AppError(404, 'MEDIA_NOT_FOUND', 'Media asset not found.');

    const [prodRef, colRef, catRef, bannerRef, settingRef, cmsRef] = await Promise.all([
      prisma.productImage.count({ where: { url: asset.url } }),
      prisma.collection.count({ where: { heroImageUrl: asset.url } }),
      prisma.category.count({ where: { imageUrl: asset.url } }),
      prisma.promotionalBanner.count({
        where: { OR: [{ imageUrl: asset.url }, { mobileImageUrl: asset.url }] },
      }),
      prisma.storeSetting.count({ where: { logoUrl: asset.url } }),
      prisma.cmsPage.count({ where: { ogImageUrl: asset.url } }),
    ]);

    if (prodRef + colRef + catRef + bannerRef + settingRef + cmsRef > 0) {
      throw new AppError(
        409,
        'MEDIA_IN_USE',
        'This image is currently used by a product, banner, collection, or CMS page. Remove references before deleting.'
      );
    }

    await prisma.mediaAsset.delete({ where: { id: asset.id } });
    const filePath = path.join(productsUploadDir, asset.filename);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    res.json({ success: true, data: { deleted: true } });
  })
);

// 3. Categories
router.get(
  '/categories',
  asyncHandler(async (req, res) => {
    const gender = typeof req.query.gender === 'string' ? req.query.gender.toUpperCase() : undefined;
    const categories = await prisma.category.findMany({
      where:
        gender === 'MEN' || gender === 'WOMEN' || gender === 'UNISEX' ? { gender } : undefined,
      orderBy: [{ gender: 'asc' }, { sortOrder: 'asc' }],
    });
    res.json({ success: true, data: { categories } });
  })
);

router.post(
  '/categories',
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        name: z.string().min(2).max(120),
        gender: z.enum(['MEN', 'WOMEN', 'UNISEX']).default('MEN'),
        parentId: z.string().nullable().optional(),
        description: z.string().optional(),
        imageUrl: z.string().optional(),
        sortOrder: z.number().int().default(0),
        isActive: z.boolean().default(true),
      })
      .parse(req.body);

    const category = await prisma.category.create({
      data: {
        name: body.name,
        slug: `${slugify(body.gender)}-${slugify(body.name)}-${Date.now().toString().slice(-3)}`,
        gender: body.gender,
        parentId: body.parentId ?? null,
        description: body.description ?? null,
        imageUrl: body.imageUrl ?? null,
        sortOrder: body.sortOrder,
        isActive: body.isActive,
      },
    });
    res.status(201).json({ success: true, data: { category } });
  })
);

router.patch(
  '/categories/:id',
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        name: z.string().min(2).max(120).optional(),
        gender: z.enum(['MEN', 'WOMEN', 'UNISEX']).optional(),
        description: z.string().nullable().optional(),
        isActive: z.boolean().optional(),
        sortOrder: z.number().int().optional(),
        imageUrl: z.string().nullable().optional(),
      })
      .parse(req.body);

    const category = await prisma.category.update({
      where: { id: req.params.id },
      data: body,
    });
    res.json({ success: true, data: { category } });
  })
);

router.delete(
  '/categories/:id',
  asyncHandler(async (req, res) => {
    const count = await prisma.product.count({
      where: { categoryId: req.params.id, deletedAt: null },
    });
    if (count > 0) {
      throw new AppError(
        409,
        'CATEGORY_IN_USE',
        `Cannot delete category while ${count} active product(s) belong to it. Move or archive those products first.`
      );
    }
    await prisma.category.delete({ where: { id: req.params.id } });
    res.json({ success: true, data: { deleted: true } });
  })
);

// 4. Products CRUD, Bulk Actions & Duplicate
router.get(
  '/products',
  asyncHandler(async (req, res) => {
    const gender = typeof req.query.gender === 'string' ? req.query.gender.toUpperCase() : undefined;
    const status = typeof req.query.status === 'string' ? req.query.status.toUpperCase() : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : undefined;

    const products = await prisma.product.findMany({
      where: {
        deletedAt: null,
        ...(gender === 'MEN' || gender === 'WOMEN' || gender === 'UNISEX' ? { gender } : {}),
        ...(status === 'DRAFT' || status === 'ACTIVE' || status === 'ARCHIVED' ? { status } : {}),
        ...(search
          ? {
              OR: [
                { name: { contains: search } },
                { skuPrefix: { contains: search } },
                { brand: { contains: search } },
              ],
            }
          : {}),
      },
      include: {
        category: true,
        images: { orderBy: { sortOrder: 'asc' } },
        variants: { include: { inventory: true } },
        collections: { include: { collection: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, data: { products } });
  })
);

const imageInputSchema = z.object({
  url: z.string().min(1),
  colorName: z.string().max(64).nullable().optional(),
  isPrimary: z.boolean().default(false),
  sortOrder: z.number().int().default(0),
});

const variantInputSchema = z.object({
  sku: z.string().min(2).max(80),
  barcode: z.string().max(80).nullable().optional(),
  size: z.string().min(1).max(32),
  colorName: z.string().min(1).max(64),
  colorHex: z.string().max(7).optional(),
  priceCents: z.number().int().positive().nullable().optional(),
  salePriceCents: z.number().int().positive().nullable().optional(),
  stockQuantity: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

const productCreateSchema = z.object({
  name: z.string().min(2).max(180),
  slug: z.string().min(2).max(200).optional(),
  skuPrefix: z.string().min(2).max(64).optional(),
  brand: z.string().max(120).optional(),
  productType: z.string().max(120).optional(),
  subtitle: z.string().max(255).optional(),
  description: z.string().optional(),
  fabricDetails: z.string().optional(),
  fitType: z.string().max(80).optional(),
  pattern: z.string().max(80).optional(),
  season: z.string().max(80).optional(),
  countryOfOrigin: z.string().max(80).optional(),
  weightGrams: z.number().int().positive().nullable().optional(),
  dimensions: z.string().max(120).optional(),
  careInstructions: z.string().optional(),
  gender: z.enum(['MEN', 'WOMEN', 'UNISEX']).default('MEN'),
  categoryId: z.string().min(1),
  priceCents: z.number().int().positive(),
  compareAtPriceCents: z.number().int().positive().nullable().optional(),
  costCents: z.number().int().nonnegative().nullable().optional(),
  saleStartsAt: z.string().nullable().optional(),
  saleEndsAt: z.string().nullable().optional(),
  status: z.enum(['DRAFT', 'ACTIVE', 'ARCHIVED']).default('ACTIVE'),
  isFeatured: z.boolean().default(false),
  isNewArrival: z.boolean().default(true),
  isBestSeller: z.boolean().default(false),
  metaTitle: z.string().max(180).optional(),
  metaDescription: z.string().max(320).optional(),
  searchKeywords: z.string().optional(),
  collectionIds: z.array(z.string()).default([]),
  images: z.array(imageInputSchema).optional(),
  imageUrls: z.array(z.string().min(1)).default([]),
  variants: z.array(variantInputSchema).min(1),
});

router.post(
  '/products',
  asyncHandler(async (req, res) => {
    const data = productCreateSchema.parse(req.body);
    const baseSlug = data.slug ? slugify(data.slug) : slugify(data.name);
    const existingSlug = await prisma.product.findUnique({ where: { slug: baseSlug } });
    const finalSlug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;
    const skuPrefix =
      data.skuPrefix || `ACX-${data.gender.slice(0, 1)}-${Date.now().toString().slice(-5)}`;

    // Deduplicate SKUs on server
    const skuSet = new Set<string>();
    for (const v of data.variants) {
      if (skuSet.has(v.sku)) {
        throw new AppError(400, 'DUPLICATE_SKU', `Duplicate variant SKU: ${v.sku}`);
      }
      skuSet.add(v.sku);
    }

    const imagesToCreate =
      data.images && data.images.length > 0
        ? data.images
        : data.imageUrls.map((url, idx) => ({
            url,
            colorName: null,
            isPrimary: idx === 0,
            sortOrder: idx,
          }));

    const product = await prisma.product.create({
      data: {
        name: data.name,
        slug: finalSlug,
        skuPrefix,
        brand: data.brand ?? 'ACONFLEX',
        productType: data.productType ?? null,
        gender: data.gender,
        subtitle: data.subtitle ?? null,
        description: data.description ?? null,
        fabricDetails: data.fabricDetails ?? null,
        fitType: data.fitType ?? null,
        pattern: data.pattern ?? null,
        season: data.season ?? null,
        countryOfOrigin: data.countryOfOrigin ?? null,
        weightGrams: data.weightGrams ?? null,
        dimensions: data.dimensions ?? null,
        careInstructions: data.careInstructions ?? null,
        categoryId: data.categoryId,
        priceCents: data.priceCents,
        compareAtPriceCents: data.compareAtPriceCents ?? null,
        costCents: data.costCents ?? null,
        saleStartsAt: data.saleStartsAt ? new Date(data.saleStartsAt) : null,
        saleEndsAt: data.saleEndsAt ? new Date(data.saleEndsAt) : null,
        currency: 'PKR',
        status: data.status,
        isFeatured: data.isFeatured,
        isNewArrival: data.isNewArrival,
        isBestSeller: data.isBestSeller,
        metaTitle: data.metaTitle ?? null,
        metaDescription: data.metaDescription ?? null,
        searchKeywords: data.searchKeywords ?? null,
        images: { create: imagesToCreate },
        collections: {
          create: data.collectionIds.map((collectionId) => ({ collectionId })),
        },
        variants: {
          create: data.variants.map((v) => ({
            sku: v.sku,
            barcode: v.barcode ?? null,
            size: v.size,
            colorName: v.colorName,
            colorHex: v.colorHex ?? '#171717',
            priceCents: v.priceCents ?? null,
            salePriceCents: v.salePriceCents ?? null,
            isActive: v.isActive,
            inventory: {
              create: {
                quantityOnHand: v.stockQuantity,
                quantityReserved: 0,
              },
            },
          })),
        },
      },
      include: { category: true, images: true, variants: { include: { inventory: true } } },
    });

    res.status(201).json({ success: true, data: { product } });
  })
);

router.patch(
  '/products/:id',
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        name: z.string().min(2).max(180).optional(),
        subtitle: z.string().max(255).nullable().optional(),
        description: z.string().nullable().optional(),
        gender: z.enum(['MEN', 'WOMEN', 'UNISEX']).optional(),
        categoryId: z.string().optional(),
        priceCents: z.number().int().positive().optional(),
        compareAtPriceCents: z.number().int().positive().nullable().optional(),
        costCents: z.number().int().nonnegative().nullable().optional(),
        status: z.enum(['DRAFT', 'ACTIVE', 'ARCHIVED']).optional(),
        isFeatured: z.boolean().optional(),
        isNewArrival: z.boolean().optional(),
        isBestSeller: z.boolean().optional(),
        stockUpdate: z
          .object({
            variantId: z.string(),
            quantityOnHand: z.number().int().min(0),
          })
          .optional(),
      })
      .parse(req.body);

    if (body.stockUpdate) {
      await prisma.inventoryItem.update({
        where: { variantId: body.stockUpdate.variantId },
        data: { quantityOnHand: body.stockUpdate.quantityOnHand },
      });
    }

    const product = await prisma.product.update({
      where: { id: req.params.id },
      data: {
        ...(body.name !== undefined ? { name: body.name } : {}),
        ...(body.subtitle !== undefined ? { subtitle: body.subtitle } : {}),
        ...(body.description !== undefined ? { description: body.description } : {}),
        ...(body.gender !== undefined ? { gender: body.gender } : {}),
        ...(body.categoryId !== undefined ? { categoryId: body.categoryId } : {}),
        ...(body.priceCents !== undefined ? { priceCents: body.priceCents } : {}),
        ...(body.compareAtPriceCents !== undefined
          ? { compareAtPriceCents: body.compareAtPriceCents }
          : {}),
        ...(body.costCents !== undefined ? { costCents: body.costCents } : {}),
        ...(body.status !== undefined ? { status: body.status } : {}),
        ...(body.isFeatured !== undefined ? { isFeatured: body.isFeatured } : {}),
        ...(body.isNewArrival !== undefined ? { isNewArrival: body.isNewArrival } : {}),
        ...(body.isBestSeller !== undefined ? { isBestSeller: body.isBestSeller } : {}),
      },
      include: { category: true, images: true, variants: { include: { inventory: true } } },
    });

    res.json({ success: true, data: { product } });
  })
);

router.post(
  '/products/bulk',
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        productIds: z.array(z.string().min(1)).min(1),
        action: z.enum(['PUBLISH', 'DRAFT', 'ARCHIVE', 'DELETE']),
      })
      .parse(req.body);

    if (body.action === 'DELETE') {
      await prisma.product.updateMany({
        where: { id: { in: body.productIds } },
        data: { deletedAt: new Date(), status: 'ARCHIVED' },
      });
    } else {
      const statusMap = { PUBLISH: 'ACTIVE', DRAFT: 'DRAFT', ARCHIVE: 'ARCHIVED' } as const;
      await prisma.product.updateMany({
        where: { id: { in: body.productIds } },
        data: { status: statusMap[body.action] },
      });
    }

    res.json({ success: true, data: { updatedCount: body.productIds.length } });
  })
);

router.post(
  '/products/:id/duplicate',
  asyncHandler(async (req, res) => {
    const source = await prisma.product.findUnique({
      where: { id: req.params.id },
      include: { images: true, variants: { include: { inventory: true } }, collections: true },
    });
    if (!source) throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');

    const suffix = Date.now().toString().slice(-5);
    const copy = await prisma.product.create({
      data: {
        name: `${source.name} (Copy)`,
        slug: `${source.slug}-copy-${suffix}`,
        skuPrefix: `${source.skuPrefix}-C${suffix}`,
        brand: source.brand,
        productType: source.productType,
        gender: source.gender,
        subtitle: source.subtitle,
        description: source.description,
        fabricDetails: source.fabricDetails,
        fitType: source.fitType,
        careInstructions: source.careInstructions,
        categoryId: source.categoryId,
        priceCents: source.priceCents,
        compareAtPriceCents: source.compareAtPriceCents,
        costCents: source.costCents,
        currency: source.currency,
        status: 'DRAFT',
        images: {
          create: source.images.map((i) => ({
            url: i.url,
            colorName: i.colorName,
            isPrimary: i.isPrimary,
            sortOrder: i.sortOrder,
          })),
        },
        collections: {
          create: source.collections.map((c) => ({ collectionId: c.collectionId })),
        },
        variants: {
          create: source.variants.map((v, idx) => ({
            sku: `${v.sku}-C${suffix}-${idx}`,
            size: v.size,
            colorName: v.colorName,
            colorHex: v.colorHex,
            priceCents: v.priceCents,
            salePriceCents: v.salePriceCents,
            inventory: {
              create: {
                quantityOnHand: v.inventory?.quantityOnHand ?? 0,
                quantityReserved: 0,
              },
            },
          })),
        },
      },
      include: { category: true, images: true, variants: { include: { inventory: true } } },
    });

    res.status(201).json({ success: true, data: { product: copy } });
  })
);

router.delete(
  '/products/:id',
  asyncHandler(async (req, res) => {
    await prisma.product.update({
      where: { id: req.params.id },
      data: { deletedAt: new Date(), status: 'ARCHIVED' },
    });
    res.json({ success: true, data: { deleted: true } });
  })
);

// 5. Dedicated Inventory Management
router.get(
  '/inventory',
  asyncHandler(async (req, res) => {
    const filter = typeof req.query.filter === 'string' ? req.query.filter : 'ALL';
    const items = await prisma.inventoryItem.findMany({
      where:
        filter === 'LOW'
          ? { quantityOnHand: { lte: 5, gt: 0 } }
          : filter === 'OUT'
            ? { quantityOnHand: { lte: 0 } }
            : undefined,
      include: {
        variant: {
          include: {
            product: { select: { id: true, name: true, gender: true, status: true } },
          },
        },
      },
      orderBy: { quantityOnHand: 'asc' },
    });

    const movements = await prisma.inventoryMovement.findMany({
      take: 25,
      orderBy: { createdAt: 'desc' },
      include: {
        inventoryItem: {
          include: {
            variant: {
              select: { sku: true, size: true, colorName: true, product: { select: { name: true } } },
            },
          },
        },
      },
    });

    res.json({ success: true, data: { items, movements } });
  })
);

router.post(
  '/inventory/adjust',
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        inventoryItemId: z.string().min(1),
        quantityDelta: z.number().int().refine((n) => n !== 0, 'Adjustment cannot be zero.'),
        type: z
          .enum(['RESTOCK', 'MANUAL_ADJUSTMENT', 'DAMAGE_WRITE_OFF', 'RETURN_RESTOCK'])
          .default('MANUAL_ADJUSTMENT'),
        note: z.string().max(255).optional(),
      })
      .parse(req.body);

    const updated = await prisma.$transaction(async (tx) => {
      const item = await tx.inventoryItem.findUnique({ where: { id: body.inventoryItemId } });
      if (!item) throw new AppError(404, 'INVENTORY_NOT_FOUND', 'Inventory item not found.');

      const nextQty = item.quantityOnHand + body.quantityDelta;
      if (nextQty < 0) {
        throw new AppError(400, 'NEGATIVE_STOCK', 'Stock quantity cannot become negative.');
      }

      const saved = await tx.inventoryItem.update({
        where: { id: item.id },
        data: { quantityOnHand: nextQty },
      });

      await tx.inventoryMovement.create({
        data: {
          inventoryItemId: item.id,
          type: body.type,
          quantityDelta: body.quantityDelta,
          note: body.note ?? null,
        },
      });

      return saved;
    });

    res.json({ success: true, data: { item: updated } });
  })
);

// 6. Collections CRUD
router.get(
  '/collections',
  asyncHandler(async (req, res) => {
    const gender = typeof req.query.gender === 'string' ? req.query.gender.toUpperCase() : undefined;
    const collections = await prisma.collection.findMany({
      where:
        gender === 'MEN' || gender === 'WOMEN' || gender === 'UNISEX' ? { gender } : undefined,
      orderBy: [{ gender: 'asc' }, { sortOrder: 'asc' }],
      include: { _count: { select: { products: true } } },
    });
    res.json({ success: true, data: { collections } });
  })
);

router.post(
  '/collections',
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        name: z.string().min(2).max(140),
        gender: z.enum(['MEN', 'WOMEN', 'UNISEX']).default('MEN'),
        season: z.string().max(80).optional(),
        description: z.string().optional(),
        heroImageUrl: z.string().optional(),
        isActive: z.boolean().default(true),
        isFeatured: z.boolean().default(false),
      })
      .parse(req.body);

    const collection = await prisma.collection.create({
      data: {
        name: body.name,
        slug: `${slugify(body.gender)}-${slugify(body.name)}`,
        gender: body.gender,
        season: body.season ?? null,
        description: body.description ?? null,
        heroImageUrl: body.heroImageUrl ?? null,
        isActive: body.isActive,
        isFeatured: body.isFeatured,
      },
    });
    res.status(201).json({ success: true, data: { collection } });
  })
);

router.patch(
  '/collections/:id',
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        name: z.string().min(2).max(140).optional(),
        gender: z.enum(['MEN', 'WOMEN', 'UNISEX']).optional(),
        season: z.string().max(80).nullable().optional(),
        description: z.string().nullable().optional(),
        heroImageUrl: z.string().nullable().optional(),
        isActive: z.boolean().optional(),
        isFeatured: z.boolean().optional(),
      })
      .parse(req.body);

    const collection = await prisma.collection.update({
      where: { id: req.params.id },
      data: body,
    });
    res.json({ success: true, data: { collection } });
  })
);

router.delete(
  '/collections/:id',
  asyncHandler(async (req, res) => {
    const count = await prisma.productCollection.count({
      where: { collectionId: req.params.id },
    });
    if (count > 0) {
      throw new AppError(
        409,
        'COLLECTION_IN_USE',
        `Cannot delete collection while ${count} product(s) are assigned to it.`
      );
    }
    await prisma.collection.delete({ where: { id: req.params.id } });
    res.json({ success: true, data: { deleted: true } });
  })
);

// 7. Orders Management
router.get(
  '/orders',
  asyncHandler(async (req, res) => {
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : undefined;

    const orders = await prisma.order.findMany({
      where: {
        ...(status && status !== 'ALL' ? { status: status as never } : {}),
        ...(search
          ? {
              OR: [
                { orderNumber: { contains: search } },
                { customerEmail: { contains: search } },
              ],
            }
          : {}),
      },
      orderBy: { placedAt: 'desc' },
      include: { items: true, payments: true, shipment: true, customer: true },
    });
    res.json({ success: true, data: { orders } });
  })
);

router.patch(
  '/orders/:id',
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        status: z
          .enum([
            'PENDING',
            'CONFIRMED',
            'PROCESSING',
            'PACKED',
            'READY_TO_SHIP',
            'SHIPPED',
            'DELIVERED',
            'CANCELLED',
            'RETURNED',
          ])
          .optional(),
        paymentStatus: z
          .enum(['PENDING', 'AUTHORIZED', 'CAPTURED', 'FAILED', 'REFUNDED'])
          .optional(),
        internalNotes: z.string().max(1000).optional(),
        carrier: z.string().max(80).optional(),
        trackingNumber: z.string().max(120).optional(),
      })
      .parse(req.body);

    if (body.paymentStatus) {
      await prisma.payment.updateMany({
        where: { orderId: req.params.id! },
        data: {
          status: body.paymentStatus,
          ...(body.paymentStatus === 'CAPTURED' ? { paidAt: new Date() } : {}),
        },
      });
    }

    if (body.carrier || body.trackingNumber) {
      await prisma.shipment.upsert({
        where: { orderId: req.params.id! },
        update: {
          ...(body.carrier ? { carrier: body.carrier } : {}),
          ...(body.trackingNumber ? { trackingNumber: body.trackingNumber } : {}),
          ...(body.status === 'SHIPPED' ? { status: 'IN_TRANSIT', shippedAt: new Date() } : {}),
          ...(body.status === 'DELIVERED' ? { status: 'DELIVERED', deliveredAt: new Date() } : {}),
        },
        create: {
          orderId: req.params.id!,
          carrier: body.carrier ?? null,
          trackingNumber: body.trackingNumber ?? null,
          status: body.status === 'SHIPPED' ? 'IN_TRANSIT' : 'PENDING',
        },
      });
    }

    const order = await prisma.order.update({
      where: { id: req.params.id },
      data: {
        ...(body.status ? { status: body.status } : {}),
        ...(body.internalNotes !== undefined ? { internalNotes: body.internalNotes } : {}),
      },
      include: { items: true, payments: true, shipment: true },
    });

    res.json({ success: true, data: { order } });
  })
);

// 8. Customers
router.get(
  '/customers',
  asyncHandler(async (req, res) => {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : undefined;
    const customers = await prisma.customer.findMany({
      where: {
        deletedAt: null,
        ...(search
          ? {
              OR: [
                { email: { contains: search } },
                { firstName: { contains: search } },
                { lastName: { contains: search } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: 'desc' },
      include: {
        addresses: {
          orderBy: { isDefault: 'desc' },
        },
        orders: {
          orderBy: { placedAt: 'desc' },
          include: {
            items: true,
            payments: true,
          },
        },
      },
    });
    res.json({ success: true, data: { customers } });
  })
);

// 9. Hero Slides & Promotional Banners
router.get(
  '/banners',
  asyncHandler(async (_req, res) => {
    const banners = await prisma.promotionalBanner.findMany({
      orderBy: [{ placement: 'asc' }, { sortOrder: 'asc' }],
    });
    res.json({ success: true, data: { banners } });
  })
);

router.post(
  '/banners',
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        targetGender: z.enum(['MEN', 'WOMEN', 'UNISEX']).nullable().optional(),
        eyebrow: z.string().max(120).optional(),
        title: z.string().min(2).max(160),
        subtitle: z.string().max(255).optional(),
        ctaLabel: z.string().max(64).optional(),
        ctaUrl: z.string().max(512).optional(),
        imageUrl: z.string().min(1).max(512),
        mobileImageUrl: z.string().max(512).optional(),
        placement: z
          .enum(['HOME_HERO', 'HOME_EDITORIAL', 'COLLECTION_TOP', 'ANNOUNCEMENT_BAR'])
          .default('HOME_HERO'),
        sortOrder: z.number().int().default(0),
        isActive: z.boolean().default(true),
      })
      .parse(req.body);

    const banner = await prisma.promotionalBanner.create({ data: body });
    res.status(201).json({ success: true, data: { banner } });
  })
);

router.patch(
  '/banners/:id',
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        targetGender: z.enum(['MEN', 'WOMEN', 'UNISEX']).nullable().optional(),
        eyebrow: z.string().max(120).optional(),
        title: z.string().min(2).max(160).optional(),
        subtitle: z.string().max(255).optional(),
        ctaLabel: z.string().max(64).optional(),
        ctaUrl: z.string().max(512).optional(),
        imageUrl: z.string().max(512).optional(),
        mobileImageUrl: z.string().max(512).optional(),
        isActive: z.boolean().optional(),
        sortOrder: z.number().int().optional(),
      })
      .parse(req.body);

    const banner = await prisma.promotionalBanner.update({
      where: { id: req.params.id },
      data: body,
    });
    res.json({ success: true, data: { banner } });
  })
);

router.delete(
  '/banners/:id',
  asyncHandler(async (req, res) => {
    await prisma.promotionalBanner.delete({ where: { id: req.params.id } });
    res.json({ success: true, data: { deleted: true } });
  })
);

// 10. Coupons / Discounts
router.get(
  '/coupons',
  asyncHandler(async (_req, res) => {
    const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } });
    res.json({ success: true, data: { coupons } });
  })
);

router.post(
  '/coupons',
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        code: z.string().min(2).max(64),
        description: z.string().max(255).optional(),
        type: z.enum(['PERCENTAGE', 'FIXED_AMOUNT', 'FREE_SHIPPING']),
        value: z.number().int().min(0),
        minOrderCents: z.number().int().min(0).nullable().optional(),
        maxDiscountCents: z.number().int().min(0).nullable().optional(),
        usageLimit: z.number().int().positive().nullable().optional(),
        startsAt: z.string().nullable().optional(),
        endsAt: z.string().nullable().optional(),
        isActive: z.boolean().default(true),
      })
      .parse(req.body);

    const coupon = await prisma.coupon.create({
      data: {
        code: body.code.trim().toUpperCase(),
        description: body.description ?? null,
        type: body.type,
        value: body.value,
        minOrderCents: body.minOrderCents ?? null,
        maxDiscountCents: body.maxDiscountCents ?? null,
        usageLimit: body.usageLimit ?? null,
        startsAt: body.startsAt ? new Date(body.startsAt) : null,
        endsAt: body.endsAt ? new Date(body.endsAt) : null,
        isActive: body.isActive,
      },
    });
    res.status(201).json({ success: true, data: { coupon } });
  })
);

router.patch(
  '/coupons/:id',
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        code: z.string().min(2).max(64).optional(),
        description: z.string().max(255).nullable().optional(),
        type: z.enum(['PERCENTAGE', 'FIXED_AMOUNT', 'FREE_SHIPPING']).optional(),
        value: z.number().int().min(0).optional(),
        minOrderCents: z.number().int().min(0).nullable().optional(),
        maxDiscountCents: z.number().int().min(0).nullable().optional(),
        usageLimit: z.number().int().positive().nullable().optional(),
        startsAt: z.string().nullable().optional(),
        endsAt: z.string().nullable().optional(),
        isActive: z.boolean().optional(),
      })
      .parse(req.body);

    const coupon = await prisma.coupon.update({
      where: { id: req.params.id },
      data: {
        ...(body.code !== undefined ? { code: body.code.trim().toUpperCase() } : {}),
        ...(body.description !== undefined ? { description: body.description } : {}),
        ...(body.type !== undefined ? { type: body.type } : {}),
        ...(body.value !== undefined ? { value: body.value } : {}),
        ...(body.minOrderCents !== undefined ? { minOrderCents: body.minOrderCents } : {}),
        ...(body.maxDiscountCents !== undefined ? { maxDiscountCents: body.maxDiscountCents } : {}),
        ...(body.usageLimit !== undefined ? { usageLimit: body.usageLimit } : {}),
        ...(body.startsAt !== undefined
          ? { startsAt: body.startsAt ? new Date(body.startsAt) : null }
          : {}),
        ...(body.endsAt !== undefined ? { endsAt: body.endsAt ? new Date(body.endsAt) : null } : {}),
        ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
      },
    });
    res.json({ success: true, data: { coupon } });
  })
);

// 11. Store Settings
router.get(
  '/settings',
  asyncHandler(async (_req, res) => {
    const settings = await prisma.storeSetting.upsert({
      where: { id: 'default' },
      update: {},
      create: { id: 'default' },
    });
    res.json({ success: true, data: { settings } });
  })
);

router.put(
  '/settings',
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        storeName: z.string().min(1).max(120),
        contactEmail: z.string().email(),
        contactPhone: z.string().max(40).default(''),
        whatsappNumber: z.string().max(40).default(''),
        deliveryChargeCents: z.number().int().min(0),
        freeShippingOverCents: z.number().int().min(0),
        codEnabled: z.boolean(),
        bankTransferEnabled: z.boolean(),
        bankDetails: z.string().nullable().optional(),
        shippingPolicyText: z.string().nullable().optional(),
        returnPolicyText: z.string().nullable().optional(),
        instagramUrl: z.string().nullable().optional(),
        pinterestUrl: z.string().nullable().optional(),
      })
      .parse(req.body);

    const settings = await prisma.storeSetting.upsert({
      where: { id: 'default' },
      update: body,
      create: { id: 'default', ...body },
    });

    res.json({ success: true, data: { settings } });
  })
);

// 12. Admin AI Control Center (100% Local Ollama + Knowledge Base)
router.get(
  '/ai/health',
  asyncHandler(async (_req, res) => {
    const cfg = await getSafeAiConfig();
    const health = await checkOllamaHealth(cfg.model, cfg.visionModel, cfg.embedModel);
    res.json({
      success: true,
      data: {
        ...health,
        embeddingCacheCount: getCatalogEmbeddingCacheSize(),
      },
    });
  })
);

router.get(
  '/ai/config',
  asyncHandler(async (_req, res) => {
    const config = await prisma.aiConfig.upsert({
      where: { id: 'default' },
      update: {},
      create: {
        id: 'default',
        provider: 'OLLAMA',
        model: env.ollamaChatModel,
        visionModel: env.ollamaVisionModel,
        embedModel: env.ollamaEmbedModel,
        welcomeMessage: DEFAULT_WELCOME_MESSAGE,
      },
    });
    const health = await checkOllamaHealth(config.model, config.visionModel, config.embedModel);
    res.json({
      success: true,
      data: {
        config: {
          ...config,
          providerConfigured: health.reachable && health.chatModelReady,
        },
        health,
      },
    });
  })
);

router.put(
  '/ai/config',
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        enabled: z.boolean(),
        provider: z.enum(['OLLAMA']).default('OLLAMA'),
        model: z.string().min(2).max(80),
        visionModel: z.string().min(2).max(80),
        embedModel: z.string().min(2).max(80),
        enableVisualSearch: z.boolean(),
        minMatchScore: z.number().min(0.1).max(0.95),
        assistantName: z.string().min(2).max(80),
        personality: z.string().min(2).max(255),
        welcomeMessage: z.string().min(2).max(1000),
        customInstructions: z.string().max(2000).nullable().optional(),
        supportedLanguages: z.string().min(2).max(64),
        allowMenRecommendations: z.boolean(),
        allowWomenRecommendations: z.boolean(),
        faqKnowledgeText: z.string().max(4000).nullable().optional(),
      })
      .parse(req.body);

    const config = await prisma.aiConfig.upsert({
      where: { id: 'default' },
      update: body,
      create: { id: 'default', ...body },
    });
    const health = await checkOllamaHealth(config.model, config.visionModel, config.embedModel);

    res.json({
      success: true,
      data: {
        config: {
          ...config,
          providerConfigured: health.reachable && health.chatModelReady,
        },
        health,
      },
    });
  })
);

router.get(
  '/ai/knowledge',
  asyncHandler(async (_req, res) => {
    const entries = await listKnowledgeEntries(false);
    res.json({ success: true, data: { entries } });
  })
);

router.post(
  '/ai/knowledge',
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        category: z.string().trim().min(2).max(64),
        title: z.string().trim().min(2).max(160),
        content: z.string().trim().min(4).max(3000),
        isActive: z.boolean().optional(),
      })
      .parse(req.body);
    const entry = await createKnowledgeEntry(body);
    res.status(201).json({ success: true, data: { entry } });
  })
);

router.put(
  '/ai/knowledge/:id',
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        category: z.string().trim().min(2).max(64).optional(),
        title: z.string().trim().min(2).max(160).optional(),
        content: z.string().trim().min(4).max(3000).optional(),
        isActive: z.boolean().optional(),
      })
      .parse(req.body);
    const entry = await updateKnowledgeEntry(String(req.params.id), body);
    if (!entry) throw new AppError(404, 'KB_NOT_FOUND', 'Knowledge entry not found.');
    res.json({ success: true, data: { entry } });
  })
);

router.delete(
  '/ai/knowledge/:id',
  asyncHandler(async (req, res) => {
    const deleted = await deleteKnowledgeEntry(String(req.params.id));
    if (!deleted) throw new AppError(404, 'KB_NOT_FOUND', 'Knowledge entry not found.');
    res.json({ success: true, data: { deleted: true } });
  })
);

router.get(
  '/ai/analytics',
  asyncHandler(async (_req, res) => {
    const [
      totalConversations,
      imageSearchCount,
      unansweredCount,
      positiveFeedback,
      negativeFeedback,
      errorLogs,
      recentConversations,
    ] = await Promise.all([
      prisma.aiConversation.count(),
      prisma.aiConversation.count({ where: { usedImageSearch: true } }),
      prisma.aiConversation.count({ where: { unanswered: true } }),
      prisma.aiConversation.count({ where: { feedback: 'UP' } }),
      prisma.aiConversation.count({ where: { feedback: 'DOWN' } }),
      prisma.aiConversation.findMany({
        where: { errorMessage: { not: null } },
        take: 15,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.aiConversation.findMany({
        take: 25,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    res.json({
      success: true,
      data: {
        metrics: {
          totalConversations,
          imageSearchCount,
          unansweredCount,
          positiveFeedback,
          negativeFeedback,
        },
        errorLogs,
        recentConversations,
      },
    });
  })
);

// 13. Client Reviews Moderation
router.get(
  '/reviews',
  asyncHandler(async (_req, res) => {
    const reviews = await prisma.review.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        product: { select: { id: true, name: true, slug: true } },
      },
    });
    res.json({ success: true, data: { reviews } });
  })
);

router.patch(
  '/reviews/:id',
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        isPublished: z.boolean().optional(),
        isVerified: z.boolean().optional(),
      })
      .parse(req.body);

    const review = await prisma.review.update({
      where: { id: req.params.id },
      data: body,
      include: { product: { select: { id: true, name: true, slug: true } } },
    });
    res.json({ success: true, data: { review } });
  })
);

router.delete(
  '/reviews/:id',
  asyncHandler(async (req, res) => {
    await prisma.review.delete({ where: { id: req.params.id } });
    res.json({ success: true, data: { deleted: true } });
  })
);

router.use(adminExtendedRouter);

export { router as adminRouter };
