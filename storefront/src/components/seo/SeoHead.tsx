import { useEffect } from 'react';

interface SeoHeadProps {
  title: string;
  description: string;
  keywords?: string;
  canonicalPath?: string;
  imageUrl?: string;
  type?: 'website' | 'product' | 'article';
  noindex?: boolean;
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function SeoHead({
  title,
  description,
  keywords,
  canonicalPath,
  imageUrl = 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1200&q=85',
  type = 'website',
  noindex = false,
  jsonLd,
}: SeoHeadProps) {
  useEffect(() => {
    const fullTitle = title.includes('ACONFLEX') ? title : `${title} | ACONFLEX®`;
    document.title = fullTitle;

    const origin = window.location.origin;
    const canonicalUrl = canonicalPath ? `${origin}${canonicalPath}` : window.location.href;

    upsertMeta('name', 'description', description);
    upsertMeta(
      'name',
      'robots',
      noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1'
    );
    if (keywords) upsertMeta('name', 'keywords', keywords);

    upsertMeta('property', 'og:site_name', 'ACONFLEX®');
    upsertMeta('property', 'og:locale', 'en_PK');
    upsertMeta('property', 'og:title', fullTitle);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:type', type);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:image', imageUrl);

    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', fullTitle);
    upsertMeta('name', 'twitter:description', description);
    upsertMeta('name', 'twitter:image', imageUrl);

    let canonicalEl = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonicalEl) {
      canonicalEl = document.createElement('link');
      canonicalEl.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalEl);
    }
    canonicalEl.setAttribute('href', canonicalUrl);

    const scriptId = 'aconflex-json-ld';
    let ldScript = document.getElementById(scriptId) as HTMLScriptElement | null;
    const baseSchemas: Record<string, unknown>[] = [
      {
        '@context': 'https://schema.org',
        '@type': 'ClothingStore',
        name: 'ACONFLEX® Fashion & Apparel',
        url: origin,
        email: 'aconflexfashionapparel@gmail.com',
        telephone: '+923161065939',
        priceRange: 'PKR 13,900 - PKR 68,500',
        currenciesAccepted: 'PKR',
        paymentAccepted: 'Cash on Delivery, Bank Transfer',
        areaServed: 'PK',
        sameAs: ['https://www.instagram.com/aconflex_fashion'],
        description:
          'ACONFLEX® — Luxury Men’s and Women’s Fashion House in Pakistan. Cashmere overcoats, virgin wool blazers, cotton poplin shirts, and mulberry silk dresses.',
      },
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: 'ACONFLEX®',
        url: origin,
        potentialAction: {
          '@type': 'SearchAction',
          target: `${origin}/search?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
    ];

    const extra = jsonLd ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd]) : [];
    if (!ldScript) {
      ldScript = document.createElement('script');
      ldScript.id = scriptId;
      ldScript.type = 'application/ld+json';
      document.head.appendChild(ldScript);
    }
    ldScript.textContent = JSON.stringify([...baseSchemas, ...extra]);
  }, [title, description, keywords, canonicalPath, imageUrl, type, noindex, jsonLd]);

  return null;
}
