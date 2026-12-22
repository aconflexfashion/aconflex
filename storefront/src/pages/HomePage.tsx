import { ArrowRight, Check } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { HeroSlider, type HeroSlideItem } from '../components/home/HeroSlider';
import {
  ImageClipReveal,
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

export default function HomePage() {
  const [heroSlides, setHeroSlides] = useState<HeroSlideItem[] | undefined>(undefined);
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
      if (data && data.heroSlides.length > 0) setHeroSlides(data.heroSlides);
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
      {/* 1. Hero Slider (No slide numbers) */}
      <HeroSlider slides={heroSlides} />

      {/* 2. Separate Men & Women Editorial Destinations */}
      <RevealSection className="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-24 lg:px-8">
        <div className="border-b border-stone pb-5">
          <p className="text-[11px] font-medium tracking-[0.24em] text-gold uppercase">
            Destinations
          </p>
          <h2 className="mt-2 font-display text-2xl font-light tracking-[0.04em] text-obsidian uppercase sm:text-4xl">
            Men &amp; Women
          </h2>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <ImageClipReveal>
            <Link
              to="/men"
              className="group relative block aspect-[4/5] overflow-hidden bg-alabaster"
            >
              <EditorialImage
                src="https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=1200&q=85"
                alt="Men's Collection"
                className="h-full w-full object-cover object-[center_20%] transition-transform duration-700 group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-obsidian/75 via-obsidian/15 to-transparent" />
              <div className="absolute inset-x-7 bottom-7 flex items-end justify-between text-white">
                <div>
                  <p className="text-[10px] tracking-[0.24em] text-white/80 uppercase">
                    Tailoring · Outerwear · Knitwear
                  </p>
                  <h3 className="mt-1 font-display text-3xl font-light tracking-[0.06em] uppercase">
                    Men
                  </h3>
                </div>
                <span className="inline-flex items-center gap-2 bg-white px-4 py-2 text-[10px] font-medium tracking-[0.18em] text-obsidian uppercase transition-colors group-hover:bg-beige">
                  Explore <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          </ImageClipReveal>

          <ImageClipReveal delay={0.08}>
            <Link
              to="/women"
              className="group relative block aspect-[4/5] overflow-hidden bg-alabaster"
            >
              <EditorialImage
                src="https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1200&q=85"
                alt="Women's Collection"
                className="h-full w-full object-cover object-[center_20%] transition-transform duration-700 group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-obsidian/75 via-obsidian/15 to-transparent" />
              <div className="absolute inset-x-7 bottom-7 flex items-end justify-between text-white">
                <div>
                  <p className="text-[10px] tracking-[0.24em] text-white/80 uppercase">
                    Dresses · Coats · Tailoring
                  </p>
                  <h3 className="mt-1 font-display text-3xl font-light tracking-[0.06em] uppercase">
                    Women
                  </h3>
                </div>
                <span className="inline-flex items-center gap-2 bg-white px-4 py-2 text-[10px] font-medium tracking-[0.18em] text-obsidian uppercase transition-colors group-hover:bg-beige">
                  Explore <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          </ImageClipReveal>
        </div>
      </RevealSection>

      {/* 3. Dedicated Men's New Arrivals (only when products exist) */}
      {menProducts.length > 0 && (
        <RevealSection className="border-t border-stone bg-alabaster py-16 md:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-[11px] font-medium tracking-[0.24em] text-gold uppercase">
                  Menswear
                </p>
                <h2 className="mt-2 font-display text-2xl font-light tracking-[0.04em] text-obsidian uppercase sm:text-4xl">
                  Men’s Edit
                </h2>
              </div>
              <Link
                to="/men"
                className="inline-flex items-center gap-2 text-[11px] font-medium tracking-[0.18em] text-obsidian uppercase hover:text-gold"
              >
                Shop Men <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <StaggerGrid className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
              {menProducts.slice(0, 4).map((product) => (
                <StaggerItem key={product.id}>
                  <ProductCard product={product} />
                </StaggerItem>
              ))}
            </StaggerGrid>
          </div>
        </RevealSection>
      )}

      {/* 3.5 Promotional Seasonal Offer Banner */}
      <RevealSection className="border-y border-gold/30 bg-navy py-12 text-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 text-center sm:px-6 md:flex-row md:text-left lg:px-8">
          <div>
            <p className="text-[10px] font-medium tracking-[0.26em] text-gold uppercase">
              Seasonal Privilege · Nationwide Pakistan
            </p>
            <h2 className="mt-2 font-display text-2xl font-light tracking-[0.04em] uppercase sm:text-3xl">
              Complimentary Express Delivery Over PKR 25,000
            </h2>
            <p className="mt-1.5 text-xs text-white/80">
              Cash on Delivery across Pakistan · 14-Day Exchange Guarantee
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap justify-center gap-3">
            <Link
              to="/shop?sale=true"
              className="bg-gold px-6 py-3 text-[11px] font-semibold tracking-[0.18em] text-obsidian uppercase transition-opacity hover:opacity-90"
            >
              Shop Seasonal Offers
            </Link>
            <Link
              to="/collections"
              className="border border-white/40 px-6 py-3 text-[11px] font-medium tracking-[0.18em] text-white uppercase transition-colors hover:border-gold hover:text-gold"
            >
              View Capsules
            </Link>
          </div>
        </div>
      </RevealSection>

      {/* 4. Charcoal Editorial Campaign */}
      <RevealSection className="bg-charcoal py-16 text-white md:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-7">
            <ParallaxImage className="aspect-[16/11] bg-obsidian">
              <EditorialImage
                src="https://images.unsplash.com/photo-1548624313-0396c75e4b1a?auto=format&fit=crop&w=1400&q=80"
                alt="Seasonal Editorial Campaign"
                className="h-full w-full object-cover"
              />
            </ParallaxImage>
          </div>

          <div className="lg:col-span-5 lg:pl-8">
            <p className="text-[11px] font-medium tracking-[0.26em] text-beige uppercase">
              Autumn / Winter Campaign
            </p>
            <h2 className="mt-4 font-display text-3xl leading-[1.08] font-light tracking-[0.04em] uppercase sm:text-5xl">
              Sculpted For Season
            </h2>
            <p className="mt-5 text-sm leading-relaxed text-white/75">
              Architectural outerwear, fluid silk crepe, and double-faced wool across our Men and
              Women collections.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/women"
                className="inline-flex items-center gap-2 bg-white px-7 py-3.5 text-[11px] font-medium tracking-[0.2em] text-obsidian uppercase transition-colors hover:bg-beige"
              >
                Women’s Edit <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 border border-white/40 px-7 py-3.5 text-[11px] font-medium tracking-[0.2em] text-white uppercase transition-colors hover:border-white hover:bg-white hover:text-obsidian"
              >
                Shop All
              </Link>
            </div>
          </div>
        </div>
      </RevealSection>

      {/* 5. Dedicated Women's New Arrivals (only when products exist) */}
      {womenProducts.length > 0 && (
        <RevealSection className="bg-white py-16 md:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-[11px] font-medium tracking-[0.24em] text-gold uppercase">
                  Womenswear
                </p>
                <h2 className="mt-2 font-display text-2xl font-light tracking-[0.04em] text-obsidian uppercase sm:text-4xl">
                  Women’s Edit
                </h2>
              </div>
              <Link
                to="/women"
                className="inline-flex items-center gap-2 text-[11px] font-medium tracking-[0.18em] text-obsidian uppercase hover:text-gold"
              >
                Shop Women <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <StaggerGrid className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
              {womenProducts.slice(0, 4).map((product) => (
                <StaggerItem key={product.id}>
                  <ProductCard product={product} />
                </StaggerItem>
              ))}
            </StaggerGrid>
          </div>
        </RevealSection>
      )}

      {/* 6. Brand Story */}
      <RevealSection className="border-t border-stone bg-alabaster py-16 md:py-20">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-5">
            <p className="text-[11px] font-medium tracking-[0.24em] text-gold uppercase">
              The House
            </p>
            <h2 className="mt-3 font-display text-2xl font-light tracking-[0.04em] text-obsidian uppercase sm:text-4xl">
              Proportion, Fabric, Restraint
            </h2>
            <p className="mt-5 text-sm leading-relaxed text-espresso">
              Designed around quiet silhouettes and considered construction, each piece is created
              for enduring wear across seasons.
            </p>
            <div className="mt-8">
              <Link to="/about">
                <LuxuryButton variant="outline">Read Philosophy</LuxuryButton>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7">
            <ImageClipReveal>
              <div className="aspect-[16/10] overflow-hidden bg-white">
                <EditorialImage
                  src="https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=1400&q=80"
                  alt="ACONFLEX Editorial Study"
                  className="h-full w-full object-cover"
                />
              </div>
            </ImageClipReveal>
          </div>
        </div>
      </RevealSection>

      {/* 6.2 Smart Personalized & Trending Recommendations */}
      {recs && (recs.recommendedForYou.length > 0 || recs.trending.length > 0 || recs.bestSellers.length > 0 || recs.recentlyAdded.length > 0) && (
        <RevealSection className="border-t border-stone bg-white py-16 md:py-20">
          <div className="mx-auto max-w-7xl space-y-16 px-4 sm:px-6 lg:px-8">
            {[
              { eyebrow: 'Personalized', title: 'Recommended For You', items: recs.recommendedForYou, key: 'recommended_for_you' },
              { eyebrow: 'Most Viewed', title: 'Trending Now', items: recs.trending, key: 'trending' },
              { eyebrow: 'Client Favorites', title: 'Best Sellers', items: recs.bestSellers, key: 'best_sellers' },
              { eyebrow: 'Just Arrived', title: 'Recently Added', items: recs.recentlyAdded, key: 'recently_added' },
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

      {/* 6.5 Private Concierge & Styling Banner */}
      <RevealSection className="border-t border-stone bg-obsidian py-14 text-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 text-center sm:px-6 md:flex-row md:text-left lg:px-8">
          <div>
            <p className="text-[10px] font-medium tracking-[0.26em] text-gold uppercase">
              ACONFLEX® Fashion Assistant &amp; Concierge
            </p>
            <h2 className="mt-2 font-display text-2xl font-light tracking-[0.04em] uppercase sm:text-3xl">
              Need Tailoring Guidance or Outfit Styling?
            </h2>
            <p className="mt-1.5 text-xs text-white/75">
              Upload any outfit photo to our Fashion Assistant or connect directly with our stylists.
            </p>
          </div>
          <Link
            to="/contact"
            className="shrink-0 border border-gold bg-transparent px-7 py-3 text-[11px] font-medium tracking-[0.18em] text-gold uppercase transition-colors hover:bg-gold hover:text-obsidian"
          >
            Contact Concierge
          </Link>
        </div>
      </RevealSection>

      {/* 7. Newsletter */}
      <RevealSection className="border-t border-stone bg-white py-16">
        <div className="mx-auto max-w-lg px-4 text-center">
          <p className="text-[11px] font-medium tracking-[0.24em] text-gold uppercase">
            Newsletter
          </p>
          <h2 className="mt-2 font-display text-2xl font-light tracking-[0.04em] text-obsidian uppercase">
            Seasonal Previews
          </h2>
          <p className="mt-3 text-xs leading-relaxed text-espresso">
            Receive updates on new arrivals, seasonal campaigns, and private releases.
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
