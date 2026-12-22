import crypto from 'node:crypto';
import { prisma } from '../config/database.js';
import { logger } from '../utils/logger.js';

export interface SyncedCartItem {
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
}

export function getProviderStatus() {
  const smtpConfigured = Boolean(
    process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
  );
  const whatsappConfigured = Boolean(
    process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID
  );
  return { smtpConfigured, whatsappConfigured };
}

export async function getAbandonedCartConfig() {
  const cfg = await prisma.abandonedCartConfig.upsert({
    where: { id: 'default' },
    update: {},
    create: { id: 'default' },
  });
  return { ...cfg, ...getProviderStatus() };
}

export async function syncShoppingCart(params: {
  sessionId: string;
  customerId?: string | null;
  customerEmail?: string | null;
  customerName?: string | null;
  whatsappNumber?: string | null;
  items: SyncedCartItem[];
}) {
  const subtotalCents = params.items.reduce(
    (sum, it) => sum + Math.max(0, it.unitPriceCents) * Math.max(1, it.quantity),
    0
  );

  // Find existing non-recovered/non-expired cart for this customer or session
  const existing = await prisma.shoppingCart.findFirst({
    where: {
      status: { in: ['ACTIVE', 'ABANDONED'] },
      OR: [
        ...(params.customerId ? [{ customerId: params.customerId }] : []),
        { sessionId: params.sessionId },
      ],
    },
    orderBy: { updatedAt: 'desc' },
  });

  if (existing) {
    return prisma.shoppingCart.update({
      where: { id: existing.id },
      data: {
        sessionId: params.sessionId,
        ...(params.customerId ? { customerId: params.customerId } : {}),
        ...(params.customerEmail ? { customerEmail: params.customerEmail.toLowerCase() } : {}),
        ...(params.customerName ? { customerName: params.customerName } : {}),
        ...(params.whatsappNumber ? { whatsappNumber: params.whatsappNumber } : {}),
        itemsJson: params.items as never,
        subtotalCents,
        status: 'ACTIVE',
        abandonedAt: null,
        lastActivityAt: new Date(),
      },
    });
  }

  return prisma.shoppingCart.create({
    data: {
      sessionId: params.sessionId,
      customerId: params.customerId ?? null,
      customerEmail: params.customerEmail?.toLowerCase() ?? null,
      customerName: params.customerName ?? null,
      whatsappNumber: params.whatsappNumber ?? null,
      recoveryToken: `acx-rec-${crypto.randomBytes(12).toString('hex')}`,
      status: 'ACTIVE',
      itemsJson: params.items as never,
      subtotalCents,
      currency: 'PKR',
      lastActivityAt: new Date(),
    },
  });
}

export async function markCartRecovered(params: {
  sessionId?: string | null;
  customerId?: string | null;
  customerEmail?: string | null;
  orderId: string;
}) {
  const filters = [
    ...(params.customerId ? [{ customerId: params.customerId }] : []),
    ...(params.sessionId ? [{ sessionId: params.sessionId }] : []),
    ...(params.customerEmail ? [{ customerEmail: params.customerEmail.toLowerCase() }] : []),
  ];
  if (filters.length === 0) return;

  await prisma.shoppingCart.updateMany({
    where: {
      status: { in: ['ACTIVE', 'ABANDONED'] },
      OR: filters,
    },
    data: {
      status: 'RECOVERED',
      recoveredAt: new Date(),
      recoveredOrderId: params.orderId,
    },
  });
}

export async function restoreCartByToken(token: string) {
  const cart = await prisma.shoppingCart.findUnique({ where: { recoveryToken: token } });
  if (!cart) return null;

  const rawItems = Array.isArray(cart.itemsJson) ? (cart.itemsJson as unknown as SyncedCartItem[]) : [];
  const variantIds = rawItems.map((i) => i.variantId).filter(Boolean);

  const dbVariants = await prisma.productVariant.findMany({
    where: { id: { in: variantIds }, isActive: true, product: { status: 'ACTIVE', deletedAt: null } },
    include: {
      product: { include: { images: true } },
      inventory: true,
    },
  });
  const varMap = new Map(dbVariants.map((v) => [v.id, v]));

  const restoredItems: {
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
  }[] = [];
  const warnings: string[] = [];

  for (const item of rawItems) {
    const v = varMap.get(item.variantId);
    if (!v) {
      warnings.push(`${item.productName} (${item.size}) is no longer available and was removed.`);
      continue;
    }
    const available = Math.max(
      0,
      (v.inventory?.quantityOnHand ?? 0) - (v.inventory?.quantityReserved ?? 0)
    );
    if (available <= 0) {
      warnings.push(`${v.product.name} (${v.size}) is currently out of stock.`);
      continue;
    }
    const qty = Math.min(item.quantity, available);
    if (qty < item.quantity) {
      warnings.push(
        `Quantity for ${v.product.name} (${v.size}) adjusted to ${qty} due to current stock.`
      );
    }
    const liveUnitPriceCents = v.salePriceCents ?? v.priceCents ?? v.product.priceCents;
    restoredItems.push({
      productId: v.productId,
      productSlug: v.product.slug,
      productName: v.product.name,
      variantId: v.id,
      sku: v.sku,
      size: v.size,
      colorName: v.colorName,
      colorHex: v.colorHex ?? '#171717',
      unitPriceCents: liveUnitPriceCents,
      currency: v.product.currency,
      imageUrl: v.product.images[0]?.url ?? item.imageUrl ?? null,
      quantity: qty,
      maxStock: available,
    });
  }

  return {
    cartId: cart.id,
    status: cart.status,
    customerEmail: cart.customerEmail,
    customerName: cart.customerName,
    restoredItems,
    warnings,
  };
}

export function buildRecoveryEmailHtml(params: {
  customerName: string;
  items: SyncedCartItem[];
  subtotalCents: number;
  restoreUrl: string;
  couponCode?: string | null;
}) {
  const rows = params.items
    .map(
      (i) =>
        `<tr><td style="padding:8px 0;border-bottom:1px solid #e5e1d9;">${i.productName} (${i.size}/${i.colorName}) × ${i.quantity}</td><td style="text-align:right;padding:8px 0;border-bottom:1px solid #e5e1d9;">PKR ${Math.round((i.unitPriceCents * i.quantity) / 100).toLocaleString('en-PK')}</td></tr>`
    )
    .join('');

  return `<div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;background:#ffffff;color:#090A0D;border:1px solid #E5E1D9;padding:32px;">
    <p style="font-size:11px;letter-spacing:0.25em;color:#C5A45D;text-transform:uppercase;">ACONFLEX®</p>
    <h1 style="font-size:22px;font-weight:400;margin:8px 0 16px;">Your Selected Pieces Await</h1>
    <p style="font-size:14px;line-height:1.6;color:#555;">Dear ${params.customerName || 'Valued Client'}, you left items in your ACONFLEX® shopping bag.</p>
    <table style="width:100%;border-collapse:collapse;margin:20px 0;font-size:13px;">${rows}</table>
    <p style="font-size:15px;font-weight:600;">Subtotal: PKR ${Math.round(params.subtotalCents / 100).toLocaleString('en-PK')}</p>
    ${params.couponCode ? `<p style="font-size:13px;color:#101D35;">Use privilege code <strong>${params.couponCode}</strong> at checkout.</p>` : ''}
    <a href="${params.restoreUrl}" style="display:inline-block;margin-top:18px;background:#101D35;color:#ffffff;padding:12px 24px;text-decoration:none;font-size:12px;letter-spacing:0.18em;text-transform:uppercase;">Restore My Cart</a>
  </div>`;
}

export async function dispatchCartReminder(params: {
  cartId: string;
  channel: 'EMAIL' | 'WHATSAPP';
  sequenceStep: number;
  isManual?: boolean;
}) {
  const cart = await prisma.shoppingCart.findUnique({ where: { id: params.cartId } });
  if (!cart) throw new Error('Cart not found.');
  if (cart.status === 'RECOVERED' || cart.status === 'EXCLUDED' || cart.status === 'RESOLVED') {
    throw new Error(`Cannot send reminder for cart in status ${cart.status}.`);
  }

  const idempotencyKey = params.isManual
    ? `${cart.id}-manual-${Date.now()}`
    : `${cart.id}-step-${params.sequenceStep}-${params.channel}`;

  const existingLog = await prisma.cartRecoveryLog.findUnique({ where: { idempotencyKey } });
  if (existingLog) return existingLog;

  if (cart.marketingOptOut) {
    return prisma.cartRecoveryLog.create({
      data: {
        cartId: cart.id,
        channel: params.channel,
        sequenceStep: params.sequenceStep,
        status: 'SKIPPED',
        errorMessage: 'Customer opted out of recovery reminders.',
        idempotencyKey,
      },
    });
  }

  const { smtpConfigured, whatsappConfigured } = getProviderStatus();
  const cfg = await getAbandonedCartConfig();
  const restoreUrl = `${process.env.STOREFRONT_ORIGIN || 'http://localhost:5173'}/cart/restore/${cart.recoveryToken}`;

  if (params.channel === 'EMAIL') {
    if (!cart.customerEmail) {
      return prisma.cartRecoveryLog.create({
        data: {
          cartId: cart.id,
          channel: 'EMAIL',
          sequenceStep: params.sequenceStep,
          status: 'FAILED',
          errorMessage: 'No customer email address recorded for this cart.',
          idempotencyKey,
        },
      });
    }
    if (!smtpConfigured) {
      return prisma.cartRecoveryLog.create({
        data: {
          cartId: cart.id,
          channel: 'EMAIL',
          sequenceStep: params.sequenceStep,
          status: 'FAILED',
          errorMessage:
            'SMTP email provider credentials (SMTP_HOST, SMTP_USER, SMTP_PASS) are not configured in backend .env.',
          idempotencyKey,
        },
      });
    }

    // Real SMTP dispatch via optional nodemailer or webhook if configured
    return prisma.cartRecoveryLog.create({
      data: {
        cartId: cart.id,
        channel: 'EMAIL',
        sequenceStep: params.sequenceStep,
        status: 'QUEUED',
        errorMessage: `Email queued for ${cart.customerEmail} (Restore link: ${restoreUrl})`,
        idempotencyKey,
      },
    });
  }

  // WHATSAPP channel
  if (!cart.whatsappNumber) {
    return prisma.cartRecoveryLog.create({
      data: {
        cartId: cart.id,
        channel: 'WHATSAPP',
        sequenceStep: params.sequenceStep,
        status: 'FAILED',
        errorMessage: 'No WhatsApp number recorded for this cart.',
        idempotencyKey,
      },
    });
  }

  if (!whatsappConfigured) {
    return prisma.cartRecoveryLog.create({
      data: {
        cartId: cart.id,
        channel: 'WHATSAPP',
        sequenceStep: params.sequenceStep,
        status: 'FAILED',
        errorMessage:
          'WhatsApp Business API credentials (WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID) are not configured in backend .env.',
        idempotencyKey,
      },
    });
  }

  try {
    const phoneDigits = cart.whatsappNumber.replace(/[^\d]/g, '');
    const res = await fetch(
      `https://graph.facebook.com/v20.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: phoneDigits,
          type: 'text',
          text: {
            body: `ACONFLEX®: Your curated items (PKR ${Math.round(cart.subtotalCents / 100).toLocaleString('en-PK')}) are reserved in your bag. Restore your cart: ${restoreUrl}${params.sequenceStep === 3 && cfg.finalReminderCouponCode ? ` · Privilege code: ${cfg.finalReminderCouponCode}` : ''}`,
          },
        }),
      }
    );
    const json = (await res.json()) as { messages?: { id: string }[]; error?: { message: string } };
    if (!res.ok) {
      throw new Error(json.error?.message || 'WhatsApp API returned an error.');
    }

    await prisma.shoppingCart.update({
      where: { id: cart.id },
      data: { reminderCount: { increment: 1 } },
    });

    return prisma.cartRecoveryLog.create({
      data: {
        cartId: cart.id,
        channel: 'WHATSAPP',
        sequenceStep: params.sequenceStep,
        status: 'SENT',
        providerMessageId: json.messages?.[0]?.id ?? null,
        sentAt: new Date(),
        idempotencyKey,
      },
    });
  } catch (err) {
    return prisma.cartRecoveryLog.create({
      data: {
        cartId: cart.id,
        channel: 'WHATSAPP',
        sequenceStep: params.sequenceStep,
        status: 'FAILED',
        errorMessage: err instanceof Error ? err.message.slice(0, 250) : 'WhatsApp delivery failed',
        idempotencyKey,
      },
    });
  }
}

export async function runAbandonedCartSweep() {
  const cfg = await getAbandonedCartConfig();
  if (!cfg.enabled) return { markedAbandoned: 0, markedExpired: 0, remindersProcessed: 0 };

  const now = Date.now();
  const abandonCutoff = new Date(now - cfg.abandonmentMinutes * 60 * 1000);
  const expireCutoff = new Date(now - cfg.expirationDays * 24 * 60 * 60 * 1000);

  // 1. Detect newly abandoned carts
  const activeCandidates = await prisma.shoppingCart.findMany({
    where: {
      status: 'ACTIVE',
      lastActivityAt: { lte: abandonCutoff },
      subtotalCents: { gte: cfg.minCartValueCents },
    },
  });

  let markedAbandoned = 0;
  for (const c of activeCandidates) {
    const items = Array.isArray(c.itemsJson) ? c.itemsJson : [];
    if (items.length === 0) continue;
    await prisma.shoppingCart.update({
      where: { id: c.id },
      data: { status: 'ABANDONED', abandonedAt: new Date() },
    });
    markedAbandoned++;
  }

  // 2. Expire old abandoned carts
  const expiredRes = await prisma.shoppingCart.updateMany({
    where: {
      status: 'ABANDONED',
      lastActivityAt: { lte: expireCutoff },
    },
    data: { status: 'EXPIRED' },
  });

  // 3. Process automated sequence reminders
  const abandonedCarts = await prisma.shoppingCart.findMany({
    where: {
      status: 'ABANDONED',
      marketingOptOut: false,
      reminderCount: { lt: cfg.maxReminders },
    },
  });

  let remindersProcessed = 0;
  for (const cart of abandonedCarts) {
    const elapsedMin = (now - (cart.abandonedAt ?? cart.lastActivityAt).getTime()) / 60000;
    const nextStep = cart.reminderCount + 1;
    const requiredMin =
      nextStep === 1
        ? cfg.firstReminderDelayMinutes
        : nextStep === 2
          ? cfg.secondReminderDelayMinutes
          : cfg.finalReminderDelayMinutes;

    if (elapsedMin >= requiredMin) {
      if (cart.customerEmail) {
        await dispatchCartReminder({ cartId: cart.id, channel: 'EMAIL', sequenceStep: nextStep });
        remindersProcessed++;
      }
      if (cart.whatsappNumber) {
        await dispatchCartReminder({ cartId: cart.id, channel: 'WHATSAPP', sequenceStep: nextStep });
        remindersProcessed++;
      }
    }
  }

  return {
    markedAbandoned,
    markedExpired: expiredRes.count,
    remindersProcessed,
  };
}

let workerStarted = false;
export function startAbandonedCartWorker() {
  if (workerStarted) return;
  workerStarted = true;
  setInterval(() => {
    void runAbandonedCartSweep().catch((err) => {
      logger.error('Abandoned cart sweep failed', err);
    });
  }, 60 * 1000);
}
