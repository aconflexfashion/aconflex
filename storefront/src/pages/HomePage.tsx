import { ArrowRight, Check, Star } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { HeroEditorial } from '../components/home/HeroEditorial';
import type { HeroSlideItem } from '../components/home/HeroSlider';
import {
  ImageClipReveal,
  PageTransition,
  ParallaxImage,
  RevealSection,
  StaggerGrid,
  StaggerItem,
} from '../components/motion/MotionPrimitives';
import { Tilt3D } from '../components/motion/Tilt3D';
import { ProductCard } from '../components/product/ProductCard';
import { SeoHead } from '../components/seo/SeoHead';
import { EditorialImage } from '../components/ui/EditorialImage';
import { LuxuryButton } from '../components/ui/LuxuryButton';
import { catalogService } from '../services/catalogService';
import { storeApi, type StorePromoBanner } from '../services/storeApi';
import type { StoreProduct } from '../types/storefront';
import { getStoreSessionId } from '../utils/session';

const MARQUEE_ITEMS = [
  'NEW YEAR LAUNCH 2026',
  'ACONFLEX® MIDNIGHT LUXURY',
  'COMPLIMENTARY EXPRESS DELIVERY OVER PKR 25,000',
  'FULL-CANVAS TAILORING & MULBERRY SILK',
  'NATIONWIDE CASH ON DELIVERY',
  '14-DAY EXCHANGE GUARANTEE',
];

const CLIENT_REVIEWS = [
  {
    id: 'rev-1',
    name: 'Hamza Tariq',
    city: 'Lahore',
    item: 'Structured Virgin Wool Blazer',
    quote:
      'The drape and shoulder line rival international atelier tailoring. Delivered in 48 hours with impeccable packaging.',
  },
  {
    id: 'rev-2',
    name: 'Ayesha Kamran',
    city: 'Karachi',
    item: 'Mulberry Silk Column Dress',
    quote:
      'Effortless silhouette and genuinely heavy-gauge silk. Fits true to the size guide with zero compromises.',
  },
  {
    id: 'rev-3',
    name: 'Zainab & Bilal Raza',
    city: 'Islamabad',
    item: 'Double-Faced Cashmere Overcoat',
    quote:
      'Minimal, warm, and deeply refined. Easily the finest contemporary label we have ordered from in Pakistan.',
  },
];

export default function HomePage() {
  const [heroSlide, setHeroSlide] = useState<HeroSlideItem | undefined>(undefined);
  const [promoBanners, setPromoBanners] = useState<StorePromoBanner[]>([]);
  const [menProducts, setMenProducts] = useState<StoreProduct[]>(() =>
    catalogService.queryProducts({ gender: 'MEN' })
  );
  const [womenProducts, setWomenProducts] = useState<StoreProduct[]>(() =>
    catalogService.queryProducts({ gender: 'WOMEN' })
  );
  const [recs, setRecs] = useState<{
    trending: StoreProduct[];
    bestSellers: StoreProduct[];
  } | null>(null);

  useEffect(() => {
    const sid = getStoreSessionId();
    storeApi.getBootstrap().then((data) => {
      if (data?.heroSlides && data.heroSlides.length > 0) setHeroSlide(data.heroSlides[0]);
      if (data?.promoBanners) {
        setPromoBanners(data.promoBanners.filter((b) => b.placement === 'HOME_EDITORIAL'));
      }
    });
    storeApi.getProducts({ gender: 'MEN' }).then((res) => {
      if (res.length > 0) setMenProducts(res);
    });
    storeApi.getProducts({ gender: 'WOMEN' }).then((res) => {
      if (res.length > 0) setWomenProducts(res);
    });
    storeApi.getHomeRecommendations(sid).then((res) => {
      if (res && res.enabled) {
        setRecs({
          trending: res.sections.trending,
          bestSellers: res.sections.bestSellers,
        });
      }
    });
  }, []);

  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterState, setNewsletterState] = useState<'idle' | 'error' | 'success'>('idle');
  const [newsletterMsg, setNewsletterMsg] = useState('');

  const handleNewsletter = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newsletterEmail.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setNewsletterState('error');
      setNewsletterMsg('Please enter a valid email address.');
      return;
    }
    await storeApi.subscribeNewsletter(trimmed);
    setNewsletterState('success');
    setNewsletterMsg('Thank you. You are subscribed to ACONFLEX® seasonal updates.');
    setNewsletterEmail('');
  };

  const bestSellerItems =
    recs && recs.bestSellers.length > 0
      ? recs.bestSellers.slice(0, 4)
      : [...menProducts.slice(0, 2), ...womenProducts.slice(0, 2)];

  const trendingItems =
    recs && recs.trending.length > 0
      ? recs.trending.slice(0, 4)
      : [...womenProducts.slice(0, 2), ...menProducts.slice(2, 4)].filter(Boolean);

  return (
    <PageTransition>
      <SeoHead
        title="ACONFLEX® — New Year 2026 Luxury Men's & Women's Fashion"
        description="ACONFLEX — Midnight Luxury Men's and Women's clothing in Pakistan. Shop New Year 2026 tailored cashmere overcoats, virgin wool blazers, cotton poplin shirts, and silk dresses."
        keywords="ACONFLEX, luxury menswear Pakistan, luxury womenswear Pakistan, New Year collection Pakistan, tailored blazers, cashmere overcoat, silk dress"
        canonicalPath="/"
      />

      {/* 1. Compact Animated Editorial Hero (No Slides) */}
      <HeroEditorial cmsSlide={heroSlide} />

      {/* 2. Luxury Brand Ticker */}
      <div className="overflow-hidden border-y border-gold/25 bg-navy/60 py-3 text-white backdrop-blur-sm">
        <div className="animate-marquee items-center">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex shrink-0 items-center">
              {MARQUEE_ITEMS.map((item) => (
                <span
                  key={`${dup}-${item}`}
                  className="inline-flex items-center gap-6 px-6 text-[10px] font-medium tracking-[0.26em] text-white/90 uppercase"
                >
                  <span>{item}</span>
                  <span className="h-1 w-1 rounded-full bg-gold" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* 3. Spacious Dual Editorial Destinations — Men & Women */}
      <RevealSection className="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-24 lg:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-stone pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-medium tracking-[0.26em] text-gold uppercase">
              New Year 2026
            </p>
            <h2 className="mt-2 font-display text-3xl font-light tracking-[0.04em] text-obsidian uppercase sm:text-4xl">
              Men &amp; Women
            </h2>
          </div>
          <p className="max-w-sm text-xs leading-relaxed text-espresso">
            Two distinct wardrobes united by quiet luxury, crisp tailoring, and timeless form.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:gap-10">
          <ImageClipReveal>
            <Tilt3D maxTilt={7} scaleOnHover={1.015} glare>
              <Link
                to="/men"
                className="group relative block aspect-[4/5] overflow-hidden border border-gold/25 bg-alabaster shadow-2xl"
              >
                <EditorialImage
                  src="https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=1200&q=85"
                  alt="ACONFLEX Men's Collection"
                  className="h-full w-full object-cover object-[center_20%] transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-obsidian/80 via-obsidian/15 to-transparent" />
                <div className="pointer-events-none absolute inset-4 border border-white/15 transition-colors duration-500 group-hover:border-gold/50" />
                <div
                  style={{ transform: 'translateZ(28px)' }}
                  className="absolute inset-x-8 bottom-8 z-30 flex items-end justify-between text-white"
                >
                  <div>
                    <p className="text-[10px] tracking-[0.26em] text-gold uppercase">
                      Tailoring · Outerwear · Shirting
                    </p>
                    <h3 className="mt-1.5 font-display text-3xl font-light tracking-[0.06em] uppercase sm:text-4xl">
                      Men
                    </h3>
                  </div>
                  <span className="inline-flex items-center gap-2 border border-gold/40 bg-obsidian/80 px-5 py-2.5 text-[10px] font-semibold tracking-[0.2em] text-white uppercase backdrop-blur-sm transition-colors duration-300 group-hover:bg-gold group-hover:text-obsidian">
                    Explore <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                  </span>
                </div>
              </Link>
            </Tilt3D>
          </ImageClipReveal>

          <ImageClipReveal delay={0.1}>
            <Tilt3D maxTilt={7} scaleOnHover={1.015} glare>
              <Link
                to="/women"
                className="group relative block aspect-[4/5] overflow-hidden border border-gold/25 bg-alabaster shadow-2xl"
              >
                <EditorialImage
                  src="https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1200&q=85"
                  alt="ACONFLEX Women's Collection"
                  className="h-full w-full object-cover object-[center_20%] transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-obsidian/80 via-obsidian/15 to-transparent" />
                <div className="pointer-events-none absolute inset-4 border border-white/15 transition-colors duration-500 group-hover:border-gold/50" />
                <div
                  style={{ transform: 'translateZ(28px)' }}
                  className="absolute inset-x-8 bottom-8 z-30 flex items-end justify-between text-white"
                >
                  <div>
                    <p className="text-[10px] tracking-[0.26em] text-gold uppercase">
                      Dresses · Coats · Silk
                    </p>
                    <h3 className="mt-1.5 font-display text-3xl font-light tracking-[0.06em] uppercase sm:text-4xl">
                      Women
                    </h3>
                  </div>
                  <span className="inline-flex items-center gap-2 border border-gold/40 bg-obsidian/80 px-5 py-2.5 text-[10px] font-semibold tracking-[0.2em] text-white uppercase backdrop-blur-sm transition-colors duration-300 group-hover:bg-gold group-hover:text-obsidian">
                    Explore <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                  </span>
                </div>
              </Link>
            </Tilt3D>
          </ImageClipReveal>
        </div>
      </RevealSection>

      {/* 4. Best Sellers (with Luxury Stickers) */}
      {bestSellerItems.length > 0 && (
        <RevealSection className="border-t border-stone bg-transparent py-16 md:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 border-b border-stone pb-5 sm:flex-row sm:items-end">
              <div>
                <p className="text-[11px] font-medium tracking-[0.24em] text-gold uppercase">
                  Client Favorites
                </p>
                <h2 className="mt-2 font-display text-2xl font-light tracking-[0.04em] text-obsidian uppercase sm:text-4xl">
                  Best Sellers
                </h2>
              </div>
              <Link
                to="/shop?sort=best_selling"
                className="inline-flex items-center gap-2 text-[11px] font-medium tracking-[0.18em] text-navy uppercase transition-colors hover:text-gold"
              >
                View All <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <StaggerGrid className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
              {bestSellerItems.map((product) => (
                <StaggerItem key={`bs-${product.id}`}>
                  <ProductCard product={product} contextSticker="BEST SELLER" />
                </StaggerItem>
              ))}
            </StaggerGrid>
          </div>
        </RevealSection>
      )}

      {/* 5. Admin-Managed Promotional Banners + New Year Launch Campaign */}
      {promoBanners.length > 0 ? (
        promoBanners.map((banner) => (
          <RevealSection key={banner.id} className="bg-navy py-16 text-white md:py-24">
            <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
              <div className="lg:col-span-7">
                <ParallaxImage className="aspect-[16/10] bg-obsidian">
                  <EditorialImage
                    src={banner.imageUrl}
                    alt={banner.title}
                    className="h-full w-full object-cover"
                  />
                </ParallaxImage>
              </div>
              <div className="lg:col-span-5 lg:pl-8">
                <p className="text-[10px] font-medium tracking-[0.28em] text-gold uppercase">
                  {banner.eyebrow || 'Seasonal Campaign'}
                </p>
                <h2 className="mt-4 font-display text-3xl leading-[1.06] font-light tracking-[0.04em] uppercase sm:text-5xl">
                  {banner.title}
                </h2>
                {banner.subtitle && (
                  <p className="mt-5 text-sm leading-relaxed text-white/75">{banner.subtitle}</p>
                )}
                <div className="mt-8">
                  <Link
                    to={banner.ctaUrl || '/collections'}
                    className="inline-flex items-center gap-2 bg-gold px-7 py-3.5 text-[11px] font-semibold tracking-[0.2em] text-obsidian uppercase transition-colors hover:bg-white"
                  >
                    {banner.ctaLabel || 'Explore'} <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </RevealSection>
        ))
      ) : (
        <RevealSection className="bg-navy py-16 text-white md:py-24">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
            <div className="lg:col-span-7">
              <ParallaxImage className="aspect-[16/10] bg-obsidian">
                <EditorialImage
                  src="https://images.unsplash.com/photo-1548624313-0396c75e4b1a?auto=format&fit=crop&w=1400&q=85"
                  alt="ACONFLEX New Year 2026 Campaign"
                  className="h-full w-full object-cover"
                />
              </ParallaxImage>
            </div>

            <div className="lg:col-span-5 lg:pl-8">
              <div className="flex items-center gap-3">
                <span className="h-[1px] w-7 bg-gold" />
                <p className="text-[10px] font-medium tracking-[0.28em] text-gold uppercase">
                  New Year Launch · 2026
                </p>
              </div>
              <h2 className="mt-4 font-display text-3xl leading-[1.06] font-light tracking-[0.04em] uppercase sm:text-5xl">
                Sculpted For Season
              </h2>
              <p className="mt-5 text-sm leading-relaxed text-white/75">
                Architectural outerwear, fluid silk crepe, and double-faced wool. Enjoy
                complimentary express delivery across Pakistan on orders over PKR 25,000.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to="/collections"
                  className="inline-flex items-center gap-2 bg-gold px-7 py-3.5 text-[11px] font-semibold tracking-[0.2em] text-obsidian uppercase transition-colors hover:bg-white"
                >
                  Explore Capsules <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  to="/shop?sale=true"
                  className="inline-flex items-center gap-2 border border-white/35 px-7 py-3.5 text-[11px] font-medium tracking-[0.2em] text-white uppercase transition-colors hover:border-gold hover:text-gold"
                >
                  Seasonal Offers
                </Link>
              </div>
            </div>
          </div>
        </RevealSection>
      )}

      {/* 6. Trending Now (with Luxury Stickers) */}
      {trendingItems.length > 0 && (
        <RevealSection className="border-t border-stone bg-transparent py-16 md:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 border-b border-stone pb-5 sm:flex-row sm:items-end">
              <div>
                <p className="text-[11px] font-medium tracking-[0.24em] text-gold uppercase">
                  Most Coveted
                </p>
                <h2 className="mt-2 font-display text-2xl font-light tracking-[0.04em] text-obsidian uppercase sm:text-4xl">
                  Trending Now
                </h2>
              </div>
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 text-[11px] font-medium tracking-[0.18em] text-navy uppercase transition-colors hover:text-gold"
              >
                Shop All <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <StaggerGrid className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
              {trendingItems.map((product) => (
                <StaggerItem key={`tr-${product.id}`}>
                  <ProductCard product={product} contextSticker="TRENDING" />
                </StaggerItem>
              ))}
            </StaggerGrid>
          </div>
        </RevealSection>
      )}

      {/* 7. Client Reviews / Testimonials */}
      <RevealSection className="border-t border-stone bg-transparent py-16 md:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 border-b border-stone pb-5 sm:flex-row sm:items-end">
            <div>
              <p className="text-[11px] font-medium tracking-[0.24em] text-gold uppercase">
                Client Impressions
              </p>
              <h2 className="mt-2 font-display text-2xl font-light tracking-[0.04em] text-obsidian uppercase sm:text-4xl">
                Worn &amp; Reviewed
              </h2>
            </div>
            <p className="text-xs text-espresso">Verified orders across Lahore, Karachi &amp; Islamabad</p>
          </div>

          <StaggerGrid className="mt-10 grid gap-6 md:grid-cols-3">
            {CLIENT_REVIEWS.map((rev) => (
              <StaggerItem key={rev.id}>
                <Tilt3D maxTilt={6} scaleOnHover={1.02} glare className="h-full">
                  <div className="flex h-full flex-col justify-between border border-stone bg-white p-7 shadow-xl transition-colors duration-300 hover:border-gold/55">
                    <div>
                      <div className="flex items-center gap-1 text-gold">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star key={i} className="h-3.5 w-3.5 fill-gold" />
                        ))}
                      </div>
                      <p className="mt-5 font-[family-name:var(--font-editorial)] text-lg leading-relaxed italic text-obsidian">
                        “{rev.quote}”
                      </p>
                    </div>
                    <div className="mt-6 border-t border-stone pt-4">
                      <p className="text-xs font-semibold tracking-wide text-obsidian">{rev.name}</p>
                      <p className="mt-0.5 text-[10px] tracking-[0.14em] text-espresso uppercase">
                        {rev.city} · {rev.item}
                      </p>
                    </div>
                  </div>
                </Tilt3D>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </div>
      </RevealSection>

      {/* 8. Newsletter */}
      <RevealSection className="border-t border-stone bg-transparent py-16 md:py-20">
        <div className="mx-auto max-w-lg px-4 text-center">
          <p className="text-[11px] font-medium tracking-[0.24em] text-gold uppercase">
            Private Dispatch
          </p>
          <h2 className="mt-2 font-display text-2xl font-light tracking-[0.04em] text-obsidian uppercase sm:text-3xl">
            Seasonal Previews
          </h2>
          <p className="mt-3 text-xs leading-relaxed text-espresso">
            Receive early access to New Year 2026 capsule releases and private client invitations.
          </p>

          <form onSubmit={handleNewsletter} className="mt-7 flex flex-col gap-3 sm:flex-row">
            <input
              type="email"
              value={newsletterEmail}
              onChange={(e) => {
                setNewsletterEmail(e.target.value);
                if (newsletterState !== 'idle') setNewsletterState('idle');
              }}
              placeholder="Email address"
              aria-label="Email address for newsletter"
              className="min-w-0 flex-1 border border-stone bg-alabaster px-4 py-3 text-xs text-obsidian placeholder:text-espresso focus:border-navy focus:outline-none"
            />
            <LuxuryButton type="submit">Subscribe</LuxuryButton>
          </form>

          {newsletterState === 'error' && (
            <p role="alert" className="mt-3 text-xs text-gold">
              {newsletterMsg}
            </p>
          )}
          {newsletterState === 'success' && (
            <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-obsidian">
              <Check className="h-3.5 w-3.5 text-gold" />
              {newsletterMsg}
            </p>
          )}
        </div>
      </RevealSection>
    </PageTransition>
  );
}
