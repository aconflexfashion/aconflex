import { ArrowRight, Check, Sparkles } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { HeroEditorial } from '../components/home/HeroEditorial';
import type { HeroSlideItem } from '../components/home/HeroSlider';
import {
  ImageClipReveal,
  LUXURY_EASE,
  PageTransition,
  ParallaxImage,
  RevealSection,
  StaggerGrid,
  StaggerItem,
} from '../components/motion/MotionPrimitives';
import { ProductCard } from '../components/product/ProductCard';
import { SeoHead } from '../components/seo/SeoHead';
import { EditorialImage } from '../components/ui/EditorialImage';
import { LuxuryButton } from '../components/ui/LuxuryButton';
import { catalogService } from '../services/catalogService';
import { storeApi } from '../services/storeApi';
import type { StoreProduct } from '../types/storefront';
import { getStoreSessionId } from '../utils/session';

const MARQUEE_ITEMS = [
  'ACONFLEX® MIDNIGHT LUXURY',
  'FULL-CANVAS VIRGIN WOOL',
  'COMPLIMENTARY EXPRESS DELIVERY OVER PKR 25,000',
  'MULBERRY SILK & SEA-ISLAND COTTON',
  'NATIONWIDE CASH ON DELIVERY',
  '14-DAY EXCHANGE GUARANTEE',
];

const ATELIER_PILLARS = [
  {
    index: '01',
    title: 'Full-Canvas Tailoring',
    detail:
      'Floating horsehair chest canvas and hand-finished lapels engineered to mould naturally to the wearer over time.',
  },
  {
    index: '02',
    title: 'Noble Fibres',
    detail:
      'Double-faced Mongolian cashmere, extra-fine merino, two-ply Sea-Island cotton poplin, and fluid mulberry silk.',
  },
  {
    index: '03',
    title: 'Architectural Restraint',
    detail:
      'Clean proportions, tonal horn hardware, and timeless Midnight Navy, Obsidian, and Warm Ivory palettes.',
  },
];

const SILHOUETTE_TILES = [
  {
    label: 'Tailoring',
    sub: 'Blazers & Suits',
    to: '/shop?category=jackets',
    image:
      'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=900&q=85',
  },
  {
    label: 'Outerwear',
    sub: 'Cashmere & Wool Coats',
    to: '/collections',
    image:
      'https://images.unsplash.com/photo-1539533018447-63fcce2678e3?auto=format&fit=crop&w=900&q=85',
  },
  {
    label: 'Shirting',
    sub: 'Two-Ply Poplin',
    to: '/shop?category=shirts',
    image:
      'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=900&q=85',
  },
  {
    label: 'Silk & Knitwear',
    sub: 'Fluid Silhouettes',
    to: '/women',
    image:
      'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=900&q=85',
  },
];

export default function HomePage() {
  const prefersReducedMotion = useReducedMotion();
  const [heroSlide, setHeroSlide] = useState<HeroSlideItem | undefined>(undefined);
  const [activePillar, setActivePillar] = useState(0);
  const [menProducts, setMenProducts] = useState<StoreProduct[]>(() =>
    catalogService.queryProducts({ gender: 'MEN' })
  );
  const [womenProducts, setWomenProducts] = useState<StoreProduct[]>(() =>
    catalogService.queryProducts({ gender: 'WOMEN' })
  );
  const [recs, setRecs] = useState<{
    recommendedForYou: StoreProduct[];
    trending: StoreProduct[];
    bestSellers: StoreProduct[];
    recentlyAdded: StoreProduct[];
  } | null>(null);

  useEffect(() => {
    const sid = getStoreSessionId();
    storeApi.getBootstrap().then((data) => {
      if (data && data.heroSlides.length > 0) setHeroSlide(data.heroSlides[0]);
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
          recommendedForYou: res.sections.recommendedForYou,
          trending: res.sections.trending,
          bestSellers: res.sections.bestSellers,
          recentlyAdded: res.sections.recentlyAdded,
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

  return (
    <PageTransition>
      <SeoHead
        title="ACONFLEX® — Luxury Men's & Women's Fashion"
        description="ACONFLEX — Midnight Luxury Men's and Women's clothing in Pakistan. Shop tailored cashmere overcoats, virgin wool blazers, cotton poplin shirts, pleated trousers, and silk dresses."
        keywords="ACONFLEX, luxury menswear Pakistan, luxury womenswear Pakistan, tailored blazers, cashmere overcoat, silk dress, formal clothing Pakistan"
        canonicalPath="/"
      />

      {/* 1. Single Iconic Full-Screen Editorial Hero (No Slides) */}
      <HeroEditorial cmsSlide={heroSlide} />

      {/* 2. Animated Luxury Brand Ticker */}
      <div className="overflow-hidden border-y border-gold/25 bg-navy py-3.5 text-white">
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

      {/* 3. Dual Editorial Destinations — Men & Women */}
      <RevealSection className="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-24 lg:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-stone pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-medium tracking-[0.26em] text-gold uppercase">
              Curated Worlds
            </p>
            <h2 className="mt-2 font-display text-3xl font-light tracking-[0.04em] text-obsidian uppercase sm:text-4xl">
              Men &amp; Women
            </h2>
          </div>
          <p className="max-w-md text-xs leading-relaxed text-espresso">
            Two distinct wardrobes united by architectural proportion, quiet luxury, and enduring
            construction.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:gap-8">
          <ImageClipReveal>
            <Link
              to="/men"
              className="group relative block aspect-[4/5] overflow-hidden bg-alabaster"
            >
              <EditorialImage
                src="https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=1200&q=85"
                alt="ACONFLEX Men's Collection"
                className="h-full w-full object-cover object-[center_20%] transition-transform duration-700 ease-out group-hover:scale-[1.04]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-obsidian/85 via-obsidian/20 to-transparent transition-opacity duration-500 group-hover:opacity-95" />
              <div className="pointer-events-none absolute inset-4 border border-white/15 transition-colors duration-500 group-hover:border-gold/50" />
              <div className="absolute inset-x-8 bottom-8 flex items-end justify-between text-white">
                <div>
                  <p className="text-[10px] tracking-[0.26em] text-gold uppercase">
                    Tailoring · Outerwear · Knitwear
                  </p>
                  <h3 className="mt-1.5 font-display text-3xl font-light tracking-[0.06em] uppercase sm:text-4xl">
                    Men
                  </h3>
                </div>
                <span className="inline-flex items-center gap-2 bg-white px-5 py-2.5 text-[10px] font-semibold tracking-[0.2em] text-obsidian uppercase transition-colors duration-300 group-hover:bg-gold">
                  Explore <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                </span>
              </div>
            </Link>
          </ImageClipReveal>

          <ImageClipReveal delay={0.1}>
            <Link
              to="/women"
              className="group relative block aspect-[4/5] overflow-hidden bg-alabaster"
            >
              <EditorialImage
                src="https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1200&q=85"
                alt="ACONFLEX Women's Collection"
                className="h-full w-full object-cover object-[center_20%] transition-transform duration-700 ease-out group-hover:scale-[1.04]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-obsidian/85 via-obsidian/20 to-transparent transition-opacity duration-500 group-hover:opacity-95" />
              <div className="pointer-events-none absolute inset-4 border border-white/15 transition-colors duration-500 group-hover:border-gold/50" />
              <div className="absolute inset-x-8 bottom-8 flex items-end justify-between text-white">
                <div>
                  <p className="text-[10px] tracking-[0.26em] text-gold uppercase">
                    Dresses · Coats · Tailoring
                  </p>
                  <h3 className="mt-1.5 font-display text-3xl font-light tracking-[0.06em] uppercase sm:text-4xl">
                    Women
                  </h3>
                </div>
                <span className="inline-flex items-center gap-2 bg-white px-5 py-2.5 text-[10px] font-semibold tracking-[0.2em] text-obsidian uppercase transition-colors duration-300 group-hover:bg-gold">
                  Explore <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                </span>
              </div>
            </Link>
          </ImageClipReveal>
        </div>
      </RevealSection>

      {/* 4. Interactive Atelier Craftsmanship Showcase */}
      <RevealSection className="border-t border-stone bg-alabaster py-16 md:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-6">
            <ParallaxImage className="aspect-[4/5] bg-white shadow-sm">
              <EditorialImage
                src="https://images.unsplash.com/photo-1488161628813-04466f872be2?auto=format&fit=crop&w=1200&q=85"
                alt="ACONFLEX Atelier Craftsmanship"
                className="h-full w-full object-cover object-center"
              />
            </ParallaxImage>
          </div>

          <div className="lg:col-span-6 lg:pl-6">
            <p className="text-[11px] font-medium tracking-[0.26em] text-gold uppercase">
              The Atelier Standard
            </p>
            <h2 className="mt-3 font-display text-3xl leading-[1.08] font-light tracking-[0.04em] text-obsidian uppercase sm:text-4xl">
              Crafted Without Compromise
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-espresso">
              Every ACONFLEX® garment is conceived in-house with disciplined attention to drape,
              seam balance, and tactile longevity.
            </p>

            <div className="mt-8 divide-y divide-stone border-y border-stone">
              {ATELIER_PILLARS.map((pillar, idx) => {
                const isActive = activePillar === idx;
                return (
                  <button
                    key={pillar.index}
                    type="button"
                    onMouseEnter={() => setActivePillar(idx)}
                    onClick={() => setActivePillar(idx)}
                    className="group w-full py-5 text-left transition-colors"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <span
                          className={`text-[11px] font-semibold tracking-[0.2em] transition-colors ${
                            isActive ? 'text-gold' : 'text-espresso'
                          }`}
                        >
                          {pillar.index}
                        </span>
                        <h3
                          className={`font-display text-base font-medium tracking-[0.06em] uppercase transition-colors sm:text-lg ${
                            isActive ? 'text-navy' : 'text-obsidian/75 group-hover:text-obsidian'
                          }`}
                        >
                          {pillar.title}
                        </h3>
                      </div>
                      <span
                        className={`h-[1px] transition-all duration-300 ${
                          isActive ? 'w-8 bg-gold' : 'w-4 bg-stone group-hover:bg-obsidian'
                        }`}
                      />
                    </div>
                    <motion.div
                      initial={false}
                      animate={{
                        height: isActive ? 'auto' : 0,
                        opacity: isActive ? 1 : 0,
                      }}
                      transition={{ duration: prefersReducedMotion ? 0 : 0.28, ease: LUXURY_EASE }}
                      className="overflow-hidden"
                    >
                      <p className="pt-3 pl-9 text-xs leading-relaxed text-espresso">
                        {pillar.detail}
                      </p>
                    </motion.div>
                  </button>
                );
              })}
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/collections">
                <LuxuryButton>Explore Capsules</LuxuryButton>
              </Link>
              <Link to="/about">
                <LuxuryButton variant="outline">Our Philosophy</LuxuryButton>
              </Link>
            </div>
          </div>
        </div>
      </RevealSection>

      {/* 5. Men's Signature Edit (only when products exist) */}
      {menProducts.length > 0 && (
        <RevealSection className="border-t border-stone bg-white py-16 md:py-22">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 border-b border-stone pb-5 sm:flex-row sm:items-end">
              <div>
                <p className="text-[11px] font-medium tracking-[0.24em] text-gold uppercase">
                  Menswear · New Season
                </p>
                <h2 className="mt-2 font-display text-2xl font-light tracking-[0.04em] text-obsidian uppercase sm:text-4xl">
                  Men’s Signature Edit
                </h2>
              </div>
              <Link
                to="/men"
                className="inline-flex items-center gap-2 text-[11px] font-medium tracking-[0.18em] text-navy uppercase transition-colors hover:text-gold"
              >
                Shop Men <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <StaggerGrid className="mt-9 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
              {menProducts.slice(0, 4).map((product) => (
                <StaggerItem key={product.id}>
                  <ProductCard product={product} />
                </StaggerItem>
              ))}
            </StaggerGrid>
          </div>
        </RevealSection>
      )}

      {/* 6. Dramatic Midnight Navy & Obsidian Campaign Feature */}
      <RevealSection className="bg-navy py-16 text-white md:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-7">
            <ParallaxImage className="aspect-[16/10] bg-obsidian">
              <EditorialImage
                src="https://images.unsplash.com/photo-1548624313-0396c75e4b1a?auto=format&fit=crop&w=1400&q=85"
                alt="ACONFLEX Autumn Winter Campaign"
                className="h-full w-full object-cover"
              />
            </ParallaxImage>
          </div>

          <div className="lg:col-span-5 lg:pl-8">
            <div className="flex items-center gap-3">
              <span className="h-[1px] w-7 bg-gold" />
              <p className="text-[10px] font-medium tracking-[0.28em] text-gold uppercase">
                Autumn / Winter Campaign
              </p>
            </div>
            <h2 className="mt-4 font-display text-3xl leading-[1.06] font-light tracking-[0.04em] uppercase sm:text-5xl">
              Sculpted For Season
            </h2>
            <p className="mt-5 text-sm leading-relaxed text-white/75">
              Architectural outerwear, fluid silk crepe, and double-faced wool across our Men and
              Women collections. Complimentary express delivery across Pakistan on orders over
              PKR 25,000.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/women"
                className="inline-flex items-center gap-2 bg-gold px-7 py-3.5 text-[11px] font-semibold tracking-[0.2em] text-obsidian uppercase transition-colors hover:bg-white"
              >
                Women’s Edit <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 border border-white/35 px-7 py-3.5 text-[11px] font-medium tracking-[0.2em] text-white uppercase transition-colors hover:border-gold hover:text-gold"
              >
                Shop All
              </Link>
            </div>
          </div>
        </div>
      </RevealSection>

      {/* 7. Women's Signature Edit (only when products exist) */}
      {womenProducts.length > 0 && (
        <RevealSection className="bg-white py-16 md:py-22">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 border-b border-stone pb-5 sm:flex-row sm:items-end">
              <div>
                <p className="text-[11px] font-medium tracking-[0.24em] text-gold uppercase">
                  Womenswear · Atelier
                </p>
                <h2 className="mt-2 font-display text-2xl font-light tracking-[0.04em] text-obsidian uppercase sm:text-4xl">
                  Women’s Signature Edit
                </h2>
              </div>
              <Link
                to="/women"
                className="inline-flex items-center gap-2 text-[11px] font-medium tracking-[0.18em] text-navy uppercase transition-colors hover:text-gold"
              >
                Shop Women <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <StaggerGrid className="mt-9 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
              {womenProducts.slice(0, 4).map((product) => (
                <StaggerItem key={product.id}>
                  <ProductCard product={product} />
                </StaggerItem>
              ))}
            </StaggerGrid>
          </div>
        </RevealSection>
      )}

      {/* 8. Curated Silhouettes Lookbook */}
      <RevealSection className="border-t border-stone bg-alabaster py-16 md:py-22">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 border-b border-stone pb-5 sm:flex-row sm:items-end">
            <div>
              <p className="text-[11px] font-medium tracking-[0.24em] text-gold uppercase">
                Lookbook
              </p>
              <h2 className="mt-2 font-display text-2xl font-light tracking-[0.04em] text-obsidian uppercase sm:text-4xl">
                Shop By Silhouette
              </h2>
            </div>
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 text-[11px] font-medium tracking-[0.18em] text-navy uppercase transition-colors hover:text-gold"
            >
              View Full Catalog <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-9 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {SILHOUETTE_TILES.map((tile, idx) => (
              <ImageClipReveal key={tile.label} delay={idx * 0.06}>
                <Link
                  to={tile.to}
                  className="group relative block aspect-[3/4] overflow-hidden bg-white"
                >
                  <EditorialImage
                    src={tile.image}
                    alt={tile.label}
                    className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-obsidian/80 via-obsidian/15 to-transparent" />
                  <div className="absolute inset-x-5 bottom-5 flex items-end justify-between text-white">
                    <div>
                      <p className="text-[9px] tracking-[0.22em] text-gold uppercase">{tile.sub}</p>
                      <h3 className="mt-1 font-display text-lg font-light tracking-[0.06em] uppercase sm:text-xl">
                        {tile.label}
                      </h3>
                    </div>
                    <ArrowRight className="h-4 w-4 text-white/80 transition-transform duration-300 group-hover:translate-x-1 group-hover:text-gold" />
                  </div>
                </Link>
              </ImageClipReveal>
            ))}
          </div>
        </div>
      </RevealSection>

      {/* 9. Smart Personalized & Trending Recommendations */}
      {recs &&
        (recs.recommendedForYou.length > 0 ||
          recs.trending.length > 0 ||
          recs.bestSellers.length > 0 ||
          recs.recentlyAdded.length > 0) && (
          <RevealSection className="border-t border-stone bg-white py-16 md:py-20">
            <div className="mx-auto max-w-7xl space-y-16 px-4 sm:px-6 lg:px-8">
              {[
                {
                  eyebrow: 'Personalized',
                  title: 'Recommended For You',
                  items: recs.recommendedForYou,
                  key: 'recommended_for_you',
                },
                {
                  eyebrow: 'Most Viewed',
                  title: 'Trending Now',
                  items: recs.trending,
                  key: 'trending',
                },
                {
                  eyebrow: 'Client Favorites',
                  title: 'Best Sellers',
                  items: recs.bestSellers,
                  key: 'best_sellers',
                },
                {
                  eyebrow: 'Just Arrived',
                  title: 'Recently Added',
                  items: recs.recentlyAdded,
                  key: 'recently_added',
                },
              ]
                .filter((sec) => sec.items.length > 0)
                .map((sec) => (
                  <div key={sec.key}>
                    <div className="flex items-end justify-between border-b border-stone pb-4">
                      <div>
                        <p className="text-[11px] font-medium tracking-[0.24em] text-gold uppercase">
                          {sec.eyebrow}
                        </p>
                        <h2 className="mt-1 font-display text-2xl font-light tracking-[0.04em] text-obsidian uppercase sm:text-3xl">
                          {sec.title}
                        </h2>
                      </div>
                      <Link
                        to="/shop"
                        className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-[0.18em] text-navy uppercase hover:text-gold"
                      >
                        <span>View All</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                    <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
                      {sec.items.map((item) => (
                        <div
                          key={`${sec.key}-${item.id}`}
                          onClick={() =>
                            storeApi.trackRecommendationEvent({
                              sessionId: getStoreSessionId(),
                              productId: item.id,
                              eventType: 'CLICK',
                              section: sec.key,
                            })
                          }
                        >
                          <ProductCard product={item} />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
            </div>
          </RevealSection>
        )}

      {/* 10. Private Concierge & AI Fashion Assistant Banner */}
      <RevealSection className="border-t border-gold/25 bg-obsidian py-14 text-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 text-center sm:px-6 md:flex-row md:text-left lg:px-8">
          <div>
            <p className="inline-flex items-center gap-2 text-[10px] font-medium tracking-[0.26em] text-gold uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              ACONFLEX® Fashion Assistant &amp; Concierge
            </p>
            <h2 className="mt-2 font-display text-2xl font-light tracking-[0.04em] uppercase sm:text-3xl">
              Personal Styling &amp; Tailoring Guidance
            </h2>
            <p className="mt-1.5 text-xs text-white/75">
              Upload any outfit photo to our Fashion Assistant for instant catalog matches or connect
              directly with our stylists.
            </p>
          </div>
          <Link
            to="/contact"
            className="shrink-0 border border-gold bg-transparent px-7 py-3.5 text-[11px] font-medium tracking-[0.18em] text-gold uppercase transition-colors hover:bg-gold hover:text-obsidian"
          >
            Contact Concierge
          </Link>
        </div>
      </RevealSection>

      {/* 11. Newsletter */}
      <RevealSection className="border-t border-stone bg-white py-16 md:py-20">
        <div className="mx-auto max-w-lg px-4 text-center">
          <p className="text-[11px] font-medium tracking-[0.24em] text-gold uppercase">
            Private Dispatch
          </p>
          <h2 className="mt-2 font-display text-2xl font-light tracking-[0.04em] text-obsidian uppercase sm:text-3xl">
            Seasonal Previews
          </h2>
          <p className="mt-3 text-xs leading-relaxed text-espresso">
            Receive early access to capsule releases, seasonal lookbooks, and private client
            invitations.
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
