import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { Router } from 'express';
import multer from 'multer';
import * as XLSX from 'xlsx';
import { z } from 'zod';
import { slugify } from '@fashion-store/shared';
import { prisma } from '../config/database.js';
import { requireAdminRole, type AuthenticatedAdminRequest } from '../middleware/auth.js';
import {
  dispatchCartReminder,
  getAbandonedCartConfig,
  runAbandonedCartSweep,
} from '../services/abandonedCartService.js';
import {
  getRecommendationAnalytics,
  getRecommendationConfig,
} from '../services/recommendationService.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

const excelUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

function generateBarcode(seed = ''): string {
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  const tail = seed.replace(/[^A-Z0-9]/gi, '').slice(-4).toUpperCase();
  return `ACX${Date.now().toString(36).toUpperCase()}${tail}${rand}`;
}

// ============================================================================
// 1. PARCEL & SHIPPING MANAGEMENT + BARCODE LOOKUP
// ============================================================================

router.get(
  '/parcels',
  asyncHandler(async (req, res) => {
    const status = typeof req.query.status === 'string' ? req.query.status : 'ALL';
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

    // Ensure every order has a permanent unique parcelBarcode
    const missingBarcodeOrders = await prisma.order.findMany({
      where: { parcelBarcode: null },
      select: { id: true, orderNumber: true },
    });
    for (const o of missingBarcodeOrders) {
      const code = generateBarcode(o.orderNumber);
      await prisma.order.update({
        where: { id: o.id },
        data: { parcelBarcode: code },
      });
      await prisma.shipment.upsert({
        where: { orderId: o.id },
        update: { parcelCode: code },
        create: { orderId: o.id, parcelCode: code, status: 'AWAITING_PACKING' },
      });
    }

    const orders = await prisma.order.findMany({
      where: {
        ...(search
          ? {
              OR: [
                { orderNumber: { contains: search } },
                { parcelBarcode: { contains: search } },
                { customerEmail: { contains: search } },
                { shipment: { trackingNumber: { contains: search } } },
              ],
            }
          : {}),
      },
      orderBy: { placedAt: 'desc' },
      include: {
        items: true,
        payments: true,
        shipment: true,
        customer: { select: { id: true, firstName: true, lastName: true, phone: true, email: true } },
      },
    });

    const filtered =
      status === 'ALL'
        ? orders
        : orders.filter((o) => {
            const shipStatus = o.shipment?.status ?? 'AWAITING_PACKING';
            return shipStatus === status || o.status === status;
          });

    res.json({ success: true, data: { parcels: filtered } });
  })
);

router.get(
  '/parcels/lookup',
  asyncHandler(async (req, res) => {
    const code = typeof req.query.code === 'string' ? req.query.code.trim() : '';
    if (!code) {
      throw new AppError(400, 'BARCODE_REQUIRED', 'Please scan or enter a parcel barcode or order number.');
    }

    const order = await prisma.order.findFirst({
      where: {
        OR: [
          { parcelBarcode: code },
          { orderNumber: code },
          { shipment: { parcelCode: code } },
          { shipment: { trackingNumber: code } },
        ],
      },
      include: {
        items: true,
        payments: true,
        shipment: true,
        customer: { select: { id: true, firstName: true, lastName: true, phone: true, email: true } },
      },
    });

    if (!order) {
      throw new AppError(404, 'PARCEL_NOT_FOUND', `No order found for barcode "${code}".`);
    }

    res.json({ success: true, data: { parcel: order } });
  })
);

router.patch(
  '/parcels/:orderId',
  asyncHandler(async (req: AuthenticatedAdminRequest, res) => {
    const body = z
      .object({
        shipmentStatus: z
          .enum([
            'PENDING',
            'AWAITING_PACKING',
            'PACKED',
            'READY_TO_SHIP',
            'LABEL_CREATED',
            'IN_TRANSIT',
            'SHIPPED',
            'OUT_FOR_DELIVERY',
            'DELIVERED',
            'CANCELLED',
            'RETURNED',
          ])
          .optional(),
        carrier: z.string().max(80).nullable().optional(),
        trackingNumber: z.string().max(120).nullable().optional(),
        shippingNotes: z.string().max(1000).nullable().optional(),
      })
      .parse(req.body);

    const existing = await prisma.order.findUnique({
      where: { id: req.params.orderId },
      include: { shipment: true },
    });
    if (!existing) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found.');

    const barcode = existing.parcelBarcode || generateBarcode(existing.orderNumber);
    const nextShipStatus = body.shipmentStatus ?? existing.shipment?.status ?? 'AWAITING_PACKING';

    const mappedOrderStatus =
      nextShipStatus === 'PACKED'
        ? 'PACKED'
        : nextShipStatus === 'READY_TO_SHIP'
          ? 'READY_TO_SHIP'
          : nextShipStatus === 'SHIPPED' || nextShipStatus === 'IN_TRANSIT' || nextShipStatus === 'OUT_FOR_DELIVERY'
            ? 'SHIPPED'
            : nextShipStatus === 'DELIVERED'
              ? 'DELIVERED'
              : nextShipStatus === 'CANCELLED'
                ? 'CANCELLED'
                : nextShipStatus === 'RETURNED'
                  ? 'RETURNED'
                  : undefined;

    await prisma.$transaction(async (tx) => {
      await tx.shipment.upsert({
        where: { orderId: existing.id },
        update: {
          parcelCode: barcode,
          status: nextShipStatus,
          ...(body.carrier !== undefined ? { carrier: body.carrier } : {}),
          ...(body.trackingNumber !== undefined ? { trackingNumber: body.trackingNumber } : {}),
          ...(body.shippingNotes !== undefined ? { shippingNotes: body.shippingNotes } : {}),
          ...(nextShipStatus === 'SHIPPED' || nextShipStatus === 'IN_TRANSIT'
            ? { shippedAt: existing.shipment?.shippedAt ?? new Date() }
            : {}),
          ...(nextShipStatus === 'DELIVERED'
            ? { deliveredAt: existing.shipment?.deliveredAt ?? new Date() }
            : {}),
        },
        create: {
          orderId: existing.id,
          parcelCode: barcode,
          status: nextShipStatus,
          carrier: body.carrier ?? null,
          trackingNumber: body.trackingNumber ?? null,
          shippingNotes: body.shippingNotes ?? null,
        },
      });

      await tx.order.update({
        where: { id: existing.id },
        data: {
          parcelBarcode: barcode,
          ...(mappedOrderStatus ? { status: mappedOrderStatus } : {}),
        },
      });

      await tx.auditLog.create({
        data: {
          adminUserId: req.admin?.sub ?? null,
          action: 'PARCEL_UPDATED',
          entityType: 'Order',
          entityId: existing.id,
          afterJson: body,
        },
      });
    });

    const updated = await prisma.order.findUnique({
      where: { id: existing.id },
      include: { items: true, payments: true, shipment: true, customer: true },
    });

    res.json({ success: true, data: { parcel: updated } });
  })
);

// ============================================================================
// 2. EXCEL XLSX EXPORT & IMPORT WIZARD (CUSTOMERS, ORDERS, PRODUCTS, INVENTORY)
// ============================================================================

router.get(
  '/excel/export/:entity',
  asyncHandler(async (req, res) => {
    const entity = req.params.entity;
    const wb = XLSX.utils.book_new();
    let filename = `aconflex-${entity}-${new Date().toISOString().slice(0, 10)}.xlsx`;

    if (entity === 'customers') {
      const customers = await prisma.customer.findMany({
        where: { deletedAt: null },
        orderBy: { createdAt: 'desc' },
        include: { addresses: { orderBy: { isDefault: 'desc' } }, orders: true },
      });
      const rows = customers.map((c) => {
        const addr = c.addresses[0];
        const spendPkr = Math.round(c.orders.reduce((s, o) => s + o.totalCents, 0) / 100);
        return {
          'Customer ID': c.id,
          'Full Name': `${c.firstName} ${c.lastName}`.trim(),
          Email: c.email,
          Phone: c.phone || addr?.phone || '',
          Address: addr ? [addr.line1, addr.line2].filter(Boolean).join(', ') : '',
          City: addr?.city || '',
          'Total Orders': c.orders.length,
          'Total Spending (PKR)': spendPkr,
          'Registration Date': c.createdAt.toISOString().slice(0, 10),
        };
      });
      const ws = XLSX.utils.json_to_sheet(rows);
      ws['!cols'] = [{ wch: 24 }, { wch: 22 }, { wch: 28 }, { wch: 16 }, { wch: 36 }, { wch: 16 }, { wch: 14 }, { wch: 20 }, { wch: 16 }];
      XLSX.utils.book_append_sheet(wb, ws, 'Customers');
    } else if (entity === 'orders') {
      const orders = await prisma.order.findMany({
        orderBy: { placedAt: 'desc' },
        include: { items: true, payments: true, shipment: true },
      });
      const rows = orders.map((o) => {
        const ship = (o.shippingAddressJson ?? {}) as Record<string, string>;
        return {
          'Order ID': o.orderNumber,
          'Parcel Barcode': o.parcelBarcode || '',
          'Customer Name': ship.fullName || '',
          Email: o.customerEmail,
          Phone: ship.phone || '',
          'Shipping Address': ship.address || '',
          City: ship.city || '',
          Items: o.items.map((i) => `${i.productNameSnapshot} (${i.sizeSnapshot}/${i.colorSnapshot}) x${i.quantity}`).join('; '),
          'Subtotal (PKR)': Math.round(o.subtotalCents / 100),
          'Discount (PKR)': Math.round(o.discountCents / 100),
          'Shipping (PKR)': Math.round(o.shippingCents / 100),
          'Total (PKR)': Math.round(o.totalCents / 100),
          'Payment Method': o.payments[0]?.method || 'CASH_ON_DELIVERY',
          'Payment Status': o.payments[0]?.status || 'PENDING',
          'Order Status': o.status,
          'Tracking Number': o.shipment?.trackingNumber || '',
          'Order Date': o.placedAt.toISOString().slice(0, 10),
        };
      });
      const ws = XLSX.utils.json_to_sheet(rows);
      ws['!cols'] = [{ wch: 14 }, { wch: 22 }, { wch: 20 }, { wch: 26 }, { wch: 16 }, { wch: 32 }, { wch: 14 }, { wch: 40 }, { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 18 }, { wch: 15 }, { wch: 15 }, { wch: 18 }, { wch: 14 }];
      XLSX.utils.book_append_sheet(wb, ws, 'Orders');
    } else if (entity === 'products') {
      const products = await prisma.product.findMany({
        where: { deletedAt: null },
        include: { category: true, collections: { include: { collection: true } }, variants: { include: { inventory: true } } },
        orderBy: { createdAt: 'desc' },
      });
      const rows = products.flatMap((p) => {
        const regularPkr = Math.round((p.compareAtPriceCents ?? p.priceCents) / 100);
        const salePkr = p.compareAtPriceCents && p.compareAtPriceCents > p.priceCents ? Math.round(p.priceCents / 100) : '';
        if (p.variants.length === 0) {
          return [{
            'Product ID': p.id,
            'Product Name': p.name,
            SKU: p.skuPrefix,
            Category: p.category.name,
            Collection: p.collections.map((c) => c.collection.name).join(', '),
            Gender: p.gender,
            'Price (PKR)': regularPkr,
            'Sale Price (PKR)': salePkr,
            Size: '',
            Color: '',
            'Variant SKU': '',
            'Variant Stock': 0,
            Status: p.status,
          }];
        }
        return p.variants.map((v) => ({
          'Product ID': p.id,
          'Product Name': p.name,
          SKU: p.skuPrefix,
          Category: p.category.name,
          Collection: p.collections.map((c) => c.collection.name).join(', '),
          Gender: p.gender,
          'Price (PKR)': regularPkr,
          'Sale Price (PKR)': salePkr,
          Size: v.size,
          Color: v.colorName,
          'Variant SKU': v.sku,
          'Variant Stock': v.inventory?.quantityOnHand ?? 0,
          Status: p.status,
        }));
      });
      const ws = XLSX.utils.json_to_sheet(rows);
      ws['!cols'] = [{ wch: 22 }, { wch: 30 }, { wch: 16 }, { wch: 14 }, { wch: 22 }, { wch: 10 }, { wch: 12 }, { wch: 14 }, { wch: 8 }, { wch: 14 }, { wch: 20 }, { wch: 14 }, { wch: 12 }];
      XLSX.utils.book_append_sheet(wb, ws, 'Products');
    } else if (entity === 'inventory') {
      const variants = await prisma.productVariant.findMany({
        include: { product: { include: { category: true } }, inventory: true },
        orderBy: { sku: 'asc' },
      });
      const rows = variants.map((v) => ({
        'Variant SKU': v.sku,
        'Product Name': v.product.name,
        Category: v.product.category.name,
        Gender: v.product.gender,
        Size: v.size,
        Color: v.colorName,
        'Stock On Hand': v.inventory?.quantityOnHand ?? 0,
        'Reserved': v.inventory?.quantityReserved ?? 0,
        'Low Stock Threshold': v.inventory?.lowStockThreshold ?? 5,
      }));
      const ws = XLSX.utils.json_to_sheet(rows);
      ws['!cols'] = [{ wch: 22 }, { wch: 32 }, { wch: 16 }, { wch: 10 }, { wch: 8 }, { wch: 14 }, { wch: 14 }, { wch: 12 }, { wch: 18 }];
      XLSX.utils.book_append_sheet(wb, ws, 'Inventory');
    } else {
      throw new AppError(400, 'INVALID_EXPORT', 'Supported exports: customers, orders, products, inventory.');
    }

    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(buf);
  })
);

router.post(
  '/excel/parse',
  excelUpload.single('file'),
  asyncHandler(async (req, res) => {
    if (!req.file) throw new AppError(400, 'NO_FILE', 'Please attach an XLSX or CSV file.');
    const wb = XLSX.read(req.file.buffer, { type: 'buffer' });
    const firstSheet = wb.SheetNames[0];
    if (!firstSheet) throw new AppError(400, 'EMPTY_SHEET', 'Spreadsheet has no sheets.');
    const sheet = wb.Sheets[firstSheet]!;
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
    const headers = rows.length > 0 ? Object.keys(rows[0]!) : [];
    res.json({ success: true, data: { headers, rows: rows.slice(0, 500), totalRows: rows.length } });
  })
);

router.post(
  '/excel/import/customers',
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        rows: z.array(
          z.object({
            fullName: z.string().trim().min(2),
            email: z.string().trim().email(),
            phone: z.string().trim().optional(),
            address: z.string().trim().optional(),
            city: z.string().trim().optional(),
          })
        ),
        skipDuplicates: z.boolean().default(true),
      })
      .parse(req.body);

    let created = 0;
    let skipped = 0;
    const errors: { email: string; reason: string }[] = [];

    for (const row of body.rows) {
      const email = row.email.toLowerCase();
      const existing = await prisma.customer.findUnique({ where: { email } });
      if (existing) {
        if (body.skipDuplicates) {
          skipped++;
          continue;
        }
        errors.push({ email, reason: 'Duplicate email already exists.' });
        continue;
      }

      const [firstName, ...rest] = row.fullName.split(/\s+/);
      const cust = await prisma.customer.create({
        data: {
          email,
          firstName: firstName || row.fullName,
          lastName: rest.join(' ') || '-',
          phone: row.phone || null,
          isGuest: false,
        },
      });
      if (row.address && row.city) {
        await prisma.customerAddress.create({
          data: {
            customerId: cust.id,
            recipientName: row.fullName,
            phone: row.phone || '',
            line1: row.address,
            city: row.city,
            postalCode: '',
            countryCode: 'PK',
            isDefault: true,
          },
        });
      }
      created++;
    }

    res.json({ success: true, data: { created, skipped, errors } });
  })
);

router.post(
  '/excel/import/inventory',
  asyncHandler(async (req: AuthenticatedAdminRequest, res) => {
    const body = z
      .object({
        rows: z.array(
          z.object({
            sku: z.string().trim().min(1),
            stockQuantity: z.number().int().min(0),
            note: z.string().trim().optional(),
          })
        ),
      })
      .parse(req.body);

    let updated = 0;
    const errors: { sku: string; reason: string }[] = [];

    for (const row of body.rows) {
      const variant = await prisma.productVariant.findUnique({
        where: { sku: row.sku },
        include: { inventory: true },
      });
      if (!variant) {
        errors.push({ sku: row.sku, reason: 'Variant SKU not found.' });
        continue;
      }
      const prev = variant.inventory?.quantityOnHand ?? 0;
      const delta = row.stockQuantity - prev;
      const invItem = await prisma.inventoryItem.upsert({
        where: { variantId: variant.id },
        update: { quantityOnHand: row.stockQuantity },
        create: { variantId: variant.id, quantityOnHand: row.stockQuantity },
      });
      if (delta !== 0) {
        await prisma.inventoryMovement.create({
          data: {
            inventoryItemId: invItem.id,
            type: 'MANUAL_ADJUSTMENT',
            quantityDelta: delta,
            referenceType: 'EXCEL_IMPORT',
            note: row.note || `Excel bulk import (prev: ${prev}, new: ${row.stockQuantity})`,
          },
        });
      }
      updated++;
    }

    res.json({ success: true, data: { updated, errors } });
  })
);

router.post(
  '/excel/import/products',
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        rows: z.array(
          z.object({
            name: z.string().trim().min(2),
            sku: z.string().trim().min(2),
            categoryName: z.string().trim().min(1),
            gender: z.enum(['MEN', 'WOMEN', 'UNISEX']).default('MEN'),
            pricePkr: z.number().positive(),
            salePricePkr: z.number().positive().nullable().optional(),
            size: z.string().trim().default('M'),
            colorName: z.string().trim().default('Obsidian'),
            stockQuantity: z.number().int().min(0).default(10),
          })
        ),
      })
      .parse(req.body);

    let created = 0;
    let skipped = 0;
    const errors: { sku: string; reason: string }[] = [];

    for (const row of body.rows) {
      const existingSku = await prisma.product.findUnique({ where: { skuPrefix: row.sku } });
      if (existingSku) {
        skipped++;
        continue;
      }
      const catSlug = `${row.gender.toLowerCase()}-${slugify(row.categoryName)}`;
      const category = await prisma.category.upsert({
        where: { slug: catSlug },
        update: {},
        create: {
          name: row.categoryName,
          slug: catSlug,
          gender: row.gender,
          isActive: true,
        },
      });
      const baseSlug = slugify(row.name);
      const uniqueSlug = `${baseSlug}-${crypto.randomBytes(2).toString('hex')}`;
      const regularCents = Math.round(row.pricePkr * 100);
      const hasSale = row.salePricePkr && row.salePricePkr < row.pricePkr;

      await prisma.product.create({
        data: {
          name: row.name,
          slug: uniqueSlug,
          skuPrefix: row.sku,
          categoryId: category.id,
          gender: row.gender,
          priceCents: hasSale ? Math.round(row.salePricePkr! * 100) : regularCents,
          compareAtPriceCents: hasSale ? regularCents : null,
          currency: 'PKR',
          status: 'ACTIVE',
          variants: {
            create: {
              sku: `${row.sku}-${row.size.toUpperCase()}`,
              size: row.size,
              colorName: row.colorName,
              colorHex: '#171717',
              inventory: { create: { quantityOnHand: row.stockQuantity } },
            },
          },
        },
      });
      created++;
    }

    res.json({ success: true, data: { created, skipped, errors } });
  })
);

// ============================================================================
// 3. GIFT CARD MANAGEMENT
// ============================================================================

router.get(
  '/gift-cards',
  asyncHandler(async (_req, res) => {
    const giftCards = await prisma.giftCard.findMany({
      orderBy: { createdAt: 'desc' },
      include: { transactions: { orderBy: { createdAt: 'desc' }, take: 10 } },
    });
    res.json({ success: true, data: { giftCards } });
  })
);

router.post(
  '/gift-cards',
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        amountPkr: z.number().int().min(500).max(1000000),
        recipientName: z.string().trim().max(160).optional(),
        recipientEmail: z.string().trim().email().optional().or(z.literal('')),
        senderName: z.string().trim().max(160).optional(),
        message: z.string().trim().max(500).optional(),
        expiresAt: z.string().datetime().optional().nullable(),
      })
      .parse(req.body);

    const code = `ACX-${crypto.randomBytes(2).toString('hex').toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const cents = body.amountPkr * 100;

    const card = await prisma.giftCard.create({
      data: {
        code,
        initialBalanceCents: cents,
        currentBalanceCents: cents,
        currency: 'PKR',
        recipientName: body.recipientName || null,
        recipientEmail: body.recipientEmail || null,
        senderName: body.senderName || 'ACONFLEX® Concierge',
        message: body.message || null,
        expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
        transactions: {
          create: {
            type: 'ISSUE',
            amountCents: cents,
            balanceAfterCents: cents,
            note: 'Issued by Super Admin',
          },
        },
      },
      include: { transactions: true },
    });

    res.status(201).json({ success: true, data: { giftCard: card } });
  })
);

router.patch(
  '/gift-cards/:id',
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        isActive: z.boolean().optional(),
        adjustAmountPkr: z.number().int().optional(),
        note: z.string().max(200).optional(),
      })
      .parse(req.body);

    const existing = await prisma.giftCard.findUnique({ where: { id: req.params.id } });
    if (!existing) throw new AppError(404, 'GIFT_CARD_NOT_FOUND', 'Gift card not found.');

    let nextBalance = existing.currentBalanceCents;
    if (body.adjustAmountPkr !== undefined && body.adjustAmountPkr !== 0) {
      nextBalance = Math.max(0, existing.currentBalanceCents + body.adjustAmountPkr * 100);
    }

    const updated = await prisma.giftCard.update({
      where: { id: existing.id },
      data: {
        ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
        currentBalanceCents: nextBalance,
        ...(body.adjustAmountPkr
          ? {
              transactions: {
                create: {
                  type: 'ADJUSTMENT',
                  amountCents: body.adjustAmountPkr * 100,
                  balanceAfterCents: nextBalance,
                  note: body.note || 'Manual admin adjustment',
                },
              },
            }
          : {}),
      },
      include: { transactions: { orderBy: { createdAt: 'desc' }, take: 10 } },
    });

    res.json({ success: true, data: { giftCard: updated } });
  })
);

// ============================================================================
// 4. CMS PAGES & FAQ MANAGEMENT
// ============================================================================

router.get(
  '/cms/pages',
  asyncHandler(async (_req, res) => {
    const pages = await prisma.cmsPage.findMany({ orderBy: { slug: 'asc' } });
    res.json({ success: true, data: { pages } });
  })
);

router.put(
  '/cms/pages/:slug',
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        title: z.string().min(1).max(180),
        status: z.enum(['DRAFT', 'PUBLISHED']).default('PUBLISHED'),
        contentJson: z.record(z.unknown()),
        seoTitle: z.string().max(180).nullable().optional(),
        seoDescription: z.string().max(320).nullable().optional(),
        ogImageUrl: z.string().max(512).nullable().optional(),
      })
      .parse(req.body);

    const page = await prisma.cmsPage.upsert({
      where: { slug: req.params.slug! },
      update: {
        ...body,
        contentJson: body.contentJson as never,
        publishedAt: body.status === 'PUBLISHED' ? new Date() : null,
      },
      create: {
        slug: req.params.slug!,
        ...body,
        contentJson: body.contentJson as never,
        publishedAt: body.status === 'PUBLISHED' ? new Date() : null,
      },
    });
    res.json({ success: true, data: { page } });
  })
);

router.delete(
  '/cms/pages/:slug',
  asyncHandler(async (req, res) => {
    await prisma.cmsPage.delete({ where: { slug: req.params.slug! } });
    res.json({ success: true, data: { deleted: true } });
  })
);

router.get(
  '/cms/faqs',
  asyncHandler(async (_req, res) => {
    const faqs = await prisma.faqItem.findMany({ orderBy: [{ category: 'asc' }, { sortOrder: 'asc' }] });
    res.json({ success: true, data: { faqs } });
  })
);

router.post(
  '/cms/faqs',
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        category: z.string().min(1).max(64),
        question: z.string().min(3).max(255),
        answer: z.string().min(3).max(4000),
        sortOrder: z.number().int().default(0),
        isPublished: z.boolean().default(true),
      })
      .parse(req.body);
    const faq = await prisma.faqItem.create({ data: body });
    res.status(201).json({ success: true, data: { faq } });
  })
);

router.patch(
  '/cms/faqs/:id',
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        category: z.string().min(1).max(64).optional(),
        question: z.string().min(3).max(255).optional(),
        answer: z.string().min(3).max(4000).optional(),
        sortOrder: z.number().int().optional(),
        isPublished: z.boolean().optional(),
      })
      .parse(req.body);
    const faq = await prisma.faqItem.update({ where: { id: req.params.id }, data: body });
    res.json({ success: true, data: { faq } });
  })
);

router.delete(
  '/cms/faqs/:id',
  asyncHandler(async (req, res) => {
    await prisma.faqItem.delete({ where: { id: req.params.id } });
    res.json({ success: true, data: { deleted: true } });
  })
);

// ============================================================================
// 5. NOTIFICATIONS CENTER, CUSTOMER CRM EDIT & SECURITY PASSWORD CHANGE
// ============================================================================

router.get(
  '/notifications',
  asyncHandler(async (_req, res) => {
    const [notifications, unreadCount] = await Promise.all([
      prisma.notification.findMany({ orderBy: { createdAt: 'desc' }, take: 80 }),
      prisma.notification.count({ where: { readAt: null } }),
    ]);
    res.json({ success: true, data: { notifications, unreadCount } });
  })
);

router.patch(
  '/notifications/:id/read',
  asyncHandler(async (req, res) => {
    const n = await prisma.notification.update({
      where: { id: req.params.id },
      data: { readAt: new Date(), status: 'READ' },
    });
    res.json({ success: true, data: { notification: n } });
  })
);

router.post(
  '/notifications/read-all',
  asyncHandler(async (_req, res) => {
    await prisma.notification.updateMany({
      where: { readAt: null },
      data: { readAt: new Date(), status: 'READ' },
    });
    res.json({ success: true, data: { updated: true } });
  })
);

router.patch(
  '/customers/:id',
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        firstName: z.string().trim().min(1).max(80).optional(),
        lastName: z.string().trim().min(1).max(80).optional(),
        phone: z.string().trim().max(32).nullable().optional(),
        notes: z.string().max(2000).nullable().optional(),
        acceptsMarketing: z.boolean().optional(),
      })
      .parse(req.body);
    const customer = await prisma.customer.update({
      where: { id: req.params.id },
      data: body,
    });
    res.json({ success: true, data: { customer } });
  })
);

router.post(
  '/security/change-password',
  asyncHandler(async (req: AuthenticatedAdminRequest, res) => {
    const body = z
      .object({
        currentPassword: z.string().min(6),
        newPassword: z
          .string()
          .min(8)
          .regex(/[A-Z]/, 'Password must include uppercase letter')
          .regex(/[a-z]/, 'Password must include lowercase letter')
          .regex(/\d/, 'Password must include a number'),
      })
      .parse(req.body);

    const admin = await prisma.adminUser.findUnique({ where: { id: req.admin?.sub } });
    if (!admin) throw new AppError(404, 'ADMIN_NOT_FOUND', 'Admin user not found.');
    const valid = await bcrypt.compare(body.currentPassword, admin.passwordHash);
    if (!valid) throw new AppError(401, 'INVALID_PASSWORD', 'Current password is incorrect.');

    const passwordHash = await bcrypt.hash(body.newPassword, 12);
    await prisma.adminUser.update({
      where: { id: admin.id },
      data: { passwordHash },
    });
    res.json({ success: true, data: { updated: true } });
  })
);

// ============================================================================
// 6. SMART RECOMMENDATIONS MANAGEMENT
// ============================================================================

router.get(
  '/recommendations/config',
  asyncHandler(async (_req, res) => {
    const [config, analytics] = await Promise.all([
      getRecommendationConfig(),
      getRecommendationAnalytics(),
    ]);
    res.json({ success: true, data: { config, analytics } });
  })
);

router.put(
  '/recommendations/config',
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        enabled: z.boolean().optional(),
        showRecommendedForYou: z.boolean().optional(),
        showTrending: z.boolean().optional(),
        showBestSellers: z.boolean().optional(),
        showRecentlyAdded: z.boolean().optional(),
        showFrequentlyBought: z.boolean().optional(),
        showSimilar: z.boolean().optional(),
        maxItemsPerSection: z.number().int().min(1).max(12).optional(),
        refreshIntervalMinutes: z.number().int().min(1).max(1440).optional(),
        trendingWindowDays: z.number().int().min(1).max(90).optional(),
        bestSellerWindowDays: z.number().int().min(1).max(365).optional(),
        featuredProductIdsJson: z.array(z.string()).optional(),
        excludedProductIdsJson: z.array(z.string()).optional(),
      })
      .parse(req.body);

    const config = await prisma.recommendationSetting.upsert({
      where: { id: 'default' },
      update: {
        ...body,
        ...(body.featuredProductIdsJson ? { featuredProductIdsJson: body.featuredProductIdsJson as never } : {}),
        ...(body.excludedProductIdsJson ? { excludedProductIdsJson: body.excludedProductIdsJson as never } : {}),
      },
      create: {
        id: 'default',
        ...body,
        ...(body.featuredProductIdsJson ? { featuredProductIdsJson: body.featuredProductIdsJson as never } : {}),
        ...(body.excludedProductIdsJson ? { excludedProductIdsJson: body.excludedProductIdsJson as never } : {}),
      },
    });
    res.json({ success: true, data: { config } });
  })
);

// ============================================================================
// 7. ABANDONED CART RECOVERY MANAGEMENT
// ============================================================================

router.get(
  '/abandoned-carts',
  asyncHandler(async (req, res) => {
    const status = typeof req.query.status === 'string' ? req.query.status : 'ALL';
    const [config, carts] = await Promise.all([
      getAbandonedCartConfig(),
      prisma.shoppingCart.findMany({
        where: status === 'ALL' ? {} : { status },
        orderBy: { lastActivityAt: 'desc' },
        include: { logs: { orderBy: { createdAt: 'desc' }, take: 10 } },
        take: 150,
      }),
    ]);

    const abandonedCarts = carts.filter((c) => c.status === 'ABANDONED');
    const recoveredCarts = carts.filter((c) => c.status === 'RECOVERED');
    const totalAbandonedValueCents = abandonedCarts.reduce((s, c) => s + c.subtotalCents, 0);
    const recoveryRevenueCents = recoveredCarts.reduce((s, c) => s + c.subtotalCents, 0);
    const denom = abandonedCarts.length + recoveredCarts.length;
    const conversionRatePercent = denom > 0 ? Math.round((recoveredCarts.length / denom) * 1000) / 10 : 0;
    const pendingReminders = abandonedCarts.filter((c) => c.reminderCount < config.maxReminders).length;
    const failedNotifications = carts.reduce(
      (s, c) => s + c.logs.filter((l) => l.status === 'FAILED').length,
      0
    );

    res.json({
      success: true,
      data: {
        config,
        metrics: {
          totalAbandoned: abandonedCarts.length,
          totalAbandonedValueCents,
          recoveredCount: recoveredCarts.length,
          recoveryRevenueCents,
          conversionRatePercent,
          pendingReminders,
          failedNotifications,
        },
        carts,
      },
    });
  })
);

router.put(
  '/abandoned-carts/config',
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        enabled: z.boolean().optional(),
        abandonmentMinutes: z.number().int().min(1).max(10080).optional(),
        firstReminderDelayMinutes: z.number().int().min(1).max(10080).optional(),
        secondReminderDelayMinutes: z.number().int().min(1).max(20160).optional(),
        finalReminderDelayMinutes: z.number().int().min(1).max(40320).optional(),
        maxReminders: z.number().int().min(1).max(5).optional(),
        expirationDays: z.number().int().min(1).max(90).optional(),
        minCartValueCents: z.number().int().min(0).optional(),
        finalReminderCouponCode: z.string().max(64).nullable().optional(),
      })
      .parse(req.body);

    const config = await prisma.abandonedCartConfig.upsert({
      where: { id: 'default' },
      update: body,
      create: { id: 'default', ...body },
    });
    res.json({ success: true, data: { config } });
  })
);

router.post(
  '/abandoned-carts/sweep',
  asyncHandler(async (_req, res) => {
    const result = await runAbandonedCartSweep();
    res.json({ success: true, data: result });
  })
);

router.post(
  '/abandoned-carts/:id/remind',
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        channel: z.enum(['EMAIL', 'WHATSAPP']),
        sequenceStep: z.number().int().min(1).max(3).default(1),
      })
      .parse(req.body);

    const log = await dispatchCartReminder({
      cartId: req.params.id!,
      channel: body.channel,
      sequenceStep: body.sequenceStep,
      isManual: true,
    });
    res.json({ success: true, data: { log } });
  })
);

router.patch(
  '/abandoned-carts/:id',
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        status: z.enum(['ACTIVE', 'ABANDONED', 'RECOVERED', 'EXPIRED', 'EXCLUDED', 'RESOLVED']),
        resolvedReason: z.string().max(255).nullable().optional(),
      })
      .parse(req.body);

    const cart = await prisma.shoppingCart.update({
      where: { id: req.params.id },
      data: body,
    });
    res.json({ success: true, data: { cart } });
  })
);

// ============================================================================
// 8. ADMIN RBAC USERS, SESSIONS & AUDIT LOGS
// ============================================================================

router.get(
  '/users',
  requireAdminRole(['SUPER_ADMIN', 'ADMIN']),
  asyncHandler(async (_req, res) => {
    const [users, sessions, auditLogs] = await Promise.all([
      prisma.adminUser.findMany({
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          isActive: true,
          lastLoginAt: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.adminSession.findMany({
        where: { revokedAt: null, expiresAt: { gt: new Date() } },
        orderBy: { createdAt: 'desc' },
        take: 30,
        include: { adminUser: { select: { email: true, fullName: true, role: true } } },
      }),
      prisma.auditLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 50,
        include: { adminUser: { select: { email: true, fullName: true } } },
      }),
    ]);
    res.json({ success: true, data: { users, sessions, auditLogs } });
  })
);

router.post(
  '/users',
  requireAdminRole(['SUPER_ADMIN']),
  asyncHandler(async (req: AuthenticatedAdminRequest, res) => {
    const body = z
      .object({
        email: z.string().trim().email(),
        fullName: z.string().trim().min(2).max(120),
        role: z.enum(['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'STAFF']),
        password: z.string().min(8),
      })
      .parse(req.body);

    const exists = await prisma.adminUser.findUnique({ where: { email: body.email.toLowerCase() } });
    if (exists) throw new AppError(409, 'EMAIL_EXISTS', 'Admin user with this email already exists.');

    const passwordHash = await bcrypt.hash(body.password, 12);
    const user = await prisma.adminUser.create({
      data: {
        email: body.email.toLowerCase(),
        fullName: body.fullName,
        role: body.role,
        passwordHash,
      },
      select: { id: true, email: true, fullName: true, role: true, isActive: true, createdAt: true },
    });

    await prisma.auditLog.create({
      data: {
        adminUserId: req.admin?.sub ?? null,
        action: 'ADMIN_USER_CREATED',
        entityType: 'AdminUser',
        entityId: user.id,
        afterJson: { email: user.email, role: user.role },
      },
    });

    res.status(201).json({ success: true, data: { user } });
  })
);

router.patch(
  '/users/:id',
  requireAdminRole(['SUPER_ADMIN']),
  asyncHandler(async (req: AuthenticatedAdminRequest, res) => {
    const body = z
      .object({
        role: z.enum(['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'STAFF']).optional(),
        isActive: z.boolean().optional(),
      })
      .parse(req.body);

    const user = await prisma.adminUser.update({
      where: { id: req.params.id },
      data: body,
      select: { id: true, email: true, fullName: true, role: true, isActive: true },
    });

    await prisma.auditLog.create({
      data: {
        adminUserId: req.admin?.sub ?? null,
        action: 'ADMIN_USER_UPDATED',
        entityType: 'AdminUser',
        entityId: user.id,
        afterJson: body,
      },
    });

    res.json({ success: true, data: { user } });
  })
);

router.delete(
  '/sessions/:id',
  requireAdminRole(['SUPER_ADMIN', 'ADMIN']),
  asyncHandler(async (req, res) => {
    await prisma.adminSession.update({
      where: { id: req.params.id },
      data: { revokedAt: new Date() },
    });
    res.json({ success: true, data: { revoked: true } });
  })
);

router.delete(
  '/coupons/:id',
  asyncHandler(async (req, res) => {
    await prisma.coupon.delete({ where: { id: req.params.id } });
    res.json({ success: true, data: { deleted: true } });
  })
);

export { router as adminExtendedRouter };
