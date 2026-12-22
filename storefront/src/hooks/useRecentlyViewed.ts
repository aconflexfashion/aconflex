import { useCallback, useEffect, useState } from 'react';
import { catalogService } from '../services/catalogService';
import type { StoreProduct } from '../types/storefront';

const STORAGE_KEY = 'mv_recently_viewed_v1';
const MAX_ITEMS = 8;

export function useRecentlyViewed(excludeSlug?: string) {
  const [slugs, setSlugs] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((s): s is string => typeof s === 'string') : [];
    } catch {
      return [];
    }
  });

  const persist = (next: string[]) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

  const recordView = useCallback((slug: string) => {
    setSlugs((prev) => {
      const next = [slug, ...prev.filter((s) => s !== slug)].slice(0, MAX_ITEMS);
      persist(next);
      return next;
    });
  }, []);

  const removeView = useCallback((slug: string) => {
    setSlugs((prev) => {
      const next = prev.filter((s) => s !== slug);
      persist(next);
      return next;
    });
  }, []);

  const clearViews = useCallback(() => {
    setSlugs([]);
    persist([]);
  }, []);

  useEffect(() => {
    if (excludeSlug) {
      recordView(excludeSlug);
    }
  }, [excludeSlug, recordView]);

  const products: StoreProduct[] = slugs
    .filter((s) => s !== excludeSlug)
    .map((s) => catalogService.getProductBySlug(s))
    .filter((p): p is StoreProduct => Boolean(p));

  return { products, recordView, removeView, clearViews };
}
