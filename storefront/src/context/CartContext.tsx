import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getEffectivePriceCents } from '../services/catalogService';
import { storeApi } from '../services/storeApi';
import type { ProductVariantOption, StoreProduct } from '../types/storefront';
import { getStoreSessionId } from '../utils/session';

export interface CartItem {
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
}

interface CartContextValue {
  items: CartItem[];
  itemCount: number;
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  totalCents: number;
  couponCode: string | null;
  couponMessage: string | null;
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (product: StoreProduct, variant: ProductVariantOption, quantity?: number) => void;
  updateQuantity: (variantId: string, quantity: number) => void;
  removeItem: (variantId: string) => void;
  applyCoupon: (code: string) => { ok: boolean; message: string };
  removeCoupon: () => void;
  clearCart: () => void;
  replaceItems: (nextItems: CartItem[]) => void;
}

const CART_STORAGE_KEY = 'mv_cart_v1';
const FREE_SHIPPING_THRESHOLD_CENTS = 2500000;
const STANDARD_SHIPPING_CENTS = 50000;

const CartContext = createContext<CartContextValue | undefined>(undefined);

function loadStoredCart(): { items: CartItem[]; couponCode: string | null } {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return { items: [], couponCode: null };
    const parsed = JSON.parse(raw) as { items?: CartItem[]; couponCode?: string | null };
    return {
      items: Array.isArray(parsed.items) ? parsed.items : [],
      couponCode: typeof parsed.couponCode === 'string' ? parsed.couponCode : null,
    };
  } catch {
    return { items: [], couponCode: null };
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const initial = useMemo(() => loadStoredCart(), []);
  const [items, setItems] = useState<CartItem[]>(initial.items);
  const [couponCode, setCouponCode] = useState<string | null>(initial.couponCode);
  const [couponMessage, setCouponMessage] = useState<string | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify({ items, couponCode }));
    } catch {
      // Ignore storage quota errors
    }

    if (items.length > 0) {
      let customerEmail: string | undefined;
      let customerName: string | undefined;
      try {
        const raw =
          localStorage.getItem('aconflex_active_customer_v1') ||
          sessionStorage.getItem('aconflex_active_customer_v1');
        if (raw) {
          const parsed = JSON.parse(raw) as { email?: string; name?: string };
          customerEmail = parsed.email;
          customerName = parsed.name;
        }
      } catch {
        // ignore
      }

      const timer = window.setTimeout(() => {
        void storeApi.syncCartToBackend({
          sessionId: getStoreSessionId(),
          customerEmail,
          customerName,
          items: items.map((i) => ({
            productId: i.productId,
            productSlug: i.productSlug,
            productName: i.productName,
            variantId: i.variantId,
            sku: i.sku,
            size: i.size,
            colorName: i.colorName,
            unitPriceCents: i.unitPriceCents,
            imageUrl: i.imageUrl,
            quantity: i.quantity,
          })),
        });
      }, 800);
      return () => window.clearTimeout(timer);
    }
  }, [items, couponCode]);

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);

  const addItem = useCallback(
    (product: StoreProduct, variant: ProductVariantOption, quantity = 1) => {
      if (variant.stockQuantity <= 0 || quantity <= 0) return;

      const unitPriceCents = getEffectivePriceCents(product, variant.priceCents);

      setItems((prev) => {
        const existing = prev.find((item) => item.variantId === variant.id);
        if (existing) {
          const nextQty = Math.min(existing.quantity + quantity, variant.stockQuantity);
          return prev.map((item) =>
            item.variantId === variant.id ? { ...item, quantity: nextQty } : item
          );
        }

        const clampedQty = Math.min(quantity, variant.stockQuantity);
        return [
          ...prev,
          {
            productId: product.id,
            productSlug: product.slug,
            productName: product.name,
            variantId: variant.id,
            sku: variant.sku,
            size: variant.size,
            colorName: variant.colorName,
            colorHex: variant.colorHex,
            unitPriceCents,
            currency: product.currency,
            imageUrl: product.images[0] ?? null,
            quantity: clampedQty,
            maxStock: variant.stockQuantity,
          },
        ];
      });

      setIsDrawerOpen(true);
    },
    []
  );

  const updateQuantity = useCallback((variantId: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((item) => item.variantId !== variantId));
      return;
    }
    setItems((prev) =>
      prev.map((item) =>
        item.variantId === variantId
          ? { ...item, quantity: Math.min(quantity, item.maxStock) }
          : item
      )
    );
  }, []);

  const removeItem = useCallback((variantId: string) => {
    setItems((prev) => prev.filter((item) => item.variantId !== variantId));
  }, []);

  const applyCoupon = useCallback((rawCode: string) => {
    const normalized = rawCode.trim().toUpperCase();
    if (!normalized) {
      return { ok: false, message: 'Enter a promotional code.' };
    }
    if (normalized === 'ACONFLEX10') {
      setCouponCode('ACONFLEX10');
      const msg = '10% ACONFLEX® private client privilege applied.';
      setCouponMessage(msg);
      return { ok: true, message: msg };
    }
    if (normalized === 'FREESHIP') {
      setCouponCode('FREESHIP');
      const msg = 'Complimentary express shipping applied.';
      setCouponMessage(msg);
      return { ok: true, message: msg };
    }
    return {
      ok: false,
      message: 'Code not recognized. Try ACONFLEX10 or FREESHIP.',
    };
  }, []);

  const removeCoupon = useCallback(() => {
    setCouponCode(null);
    setCouponMessage(null);
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setCouponCode(null);
    setCouponMessage(null);
  }, []);

  const replaceItems = useCallback((nextItems: CartItem[]) => {
    setItems(nextItems);
    setCouponCode(null);
    setCouponMessage(null);
  }, []);

  const subtotalCents = useMemo(
    () => items.reduce((sum, item) => sum + item.unitPriceCents * item.quantity, 0),
    [items]
  );

  const discountCents = useMemo(() => {
    if (couponCode === 'ACONFLEX10' || couponCode === 'VERON10') {
      return Math.round(subtotalCents * 0.1);
    }
    return 0;
  }, [couponCode, subtotalCents]);

  const shippingCents = useMemo(() => {
    if (items.length === 0) return 0;
    if (couponCode === 'FREESHIP') return 0;
    const afterDiscount = subtotalCents - discountCents;
    return afterDiscount >= FREE_SHIPPING_THRESHOLD_CENTS ? 0 : STANDARD_SHIPPING_CENTS;
  }, [items.length, couponCode, subtotalCents, discountCents]);

  const totalCents = Math.max(0, subtotalCents - discountCents + shippingCents);
  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount,
        subtotalCents,
        discountCents,
        shippingCents,
        totalCents,
        couponCode,
        couponMessage,
        isDrawerOpen,
        openDrawer,
        closeDrawer,
        addItem,
        updateQuantity,
        removeItem,
        applyCoupon,
        removeCoupon,
        clearCart,
        replaceItems,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
