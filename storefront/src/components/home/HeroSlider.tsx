import { ArrowLeft, ArrowRight } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type TouchEvent } from 'react';
import { Link } from 'react-router-dom';
import { CINEMATIC_EASE, LUXURY_EASE } from '../motion/MotionPrimitives';
import { EditorialImage } from '../ui/EditorialImage';

export interface HeroSlideItem {
  id: string;
  eyebrow: string;
  headline: string;
  description: string;
  ctaLabel: string;
  ctaTo: string;
  secondaryCtaLabel?: string;
  secondaryCtaTo?: string;
  imageUrl: string;
  mobileImageUrl?: string | null;
  alt: string;
}

const CAMPAIGN_SLIDES: HeroSlideItem[] = [
  {
    id: 'campaign-01',
    eyebrow: 'ACONFLEX® · NEW SEASON CAMPAIGN',
    headline: 'ELEVATE YOUR STYLE.',
    description: 'Discover a new standard of contemporary fashion.',
    ctaLabel: 'EXPLORE COLLECTION',
    ctaTo: '/collections',
    imageUrl:
      'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=2200&q=90',
    mobileImageUrl:
      'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1080&h=1600&q=90',
    alt: 'Luxury fashion model wearing contemporary tailored outerwear in an editorial campaign',
  },
  {
    id: 'campaign-02',
    eyebrow: 'ACONFLEX® · MENSWEAR TAILORING',
    headline: 'THE ART OF MODERN TAILORING.',
    description: 'Architectural silhouettes in full-canvas virgin wool and fine cashmere.',
    ctaLabel: 'EXPLORE COLLECTION',
    ctaTo: '/men',
    imageUrl:
      'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=2200&q=90',
    mobileImageUrl:
      'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=1080&h=1600&q=90',
    alt: 'Fashion model wearing sharp luxury tailored menswear suit',
  },
  {
    id: 'campaign-03',
    eyebrow: 'ACONFLEX® · WOMENSWEAR ATELIER',
    headline: 'SCULPTED SILHOUETTES.',
    description: 'Fluid mulberry silk, double-faced wool coats, and effortless poise.',
    ctaLabel: 'EXPLORE COLLECTION',
    ctaTo: '/women',
    imageUrl:
      'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=2200&q=90',
    mobileImageUrl:
      'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1080&h=1600&q=90',
    alt: 'Editorial fashion model in minimalist luxury womenswear',
  },
  {
    id: 'campaign-04',
    eyebrow: 'ACONFLEX® · MIDNIGHT ESSENTIALS',
    headline: 'REFINED BY DESIGN.',
    description: 'Considered wardrobe staples crafted for enduring contemporary form.',
    ctaLabel: 'EXPLORE COLLECTION',
    ctaTo: '/shop',
    imageUrl:
      'https://images.unsplash.com/photo-1488161628813-04466f872be2?auto=format&fit=crop&w=2200&q=90',
    mobileImageUrl:
      'https://images.unsplash.com/photo-1488161628813-04466f872be2?auto=format&fit=crop&w=1080&h=1600&q=90',
    alt: 'Contemporary fashion model in modern urban editorial outerwear',
  },
  {
    id: 'campaign-05',
    eyebrow: 'ACONFLEX® · SEASONAL OUTERWEAR',
    headline: 'LESS, BUT BETTER.',
    description: 'Cashmere overcoats and brushed knitwear tailored for the modern wardrobe.',
    ctaLabel: 'EXPLORE COLLECTION',
    ctaTo: '/collections',
    imageUrl:
      'https://images.unsplash.com/photo-1539533018447-63fcce2678e3?auto=format&fit=crop&w=2200&q=90',
    mobileImageUrl:
      'https://images.unsplash.com/photo-1539533018447-63fcce2678e3?auto=format&fit=crop&w=1080&h=1600&q=90',
    alt: 'Luxury fashion model wearing camel wool overcoat in editorial setting',
  },
];

const AUTOPLAY_MS = 4500;

export function HeroSlider({ slides: _slides }: { slides?: HeroSlideItem[] }) {
  const prefersReducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);

  const safeIndex = activeIndex % CAMPAIGN_SLIDES.length;
  const current = CAMPAIGN_SLIDES[safeIndex]!;

  const goTo = useCallback((index: number) => {
    setActiveIndex((index + CAMPAIGN_SLIDES.length) % CAMPAIGN_SLIDES.length);
  }, []);

  const nextSlide = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % CAMPAIGN_SLIDES.length);
  }, []);

  const prevSlide = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + CAMPAIGN_SLIDES.length) % CAMPAIGN_SLIDES.length);
  }, []);

  useEffect(() => {
    const timer = window.setInterval(nextSlide, AUTOPLAY_MS);
    return () => window.clearInterval(timer);
  }, [nextSlide]);

  const handleKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowRight') nextSlide();
    if (e.key === 'ArrowLeft') prevSlide();
  };

  const handleTouchStart = (e: TouchEvent<HTMLElement>) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: TouchEvent<HTMLElement>) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = touchStartX.current - endX;
    if (Math.abs(delta) > 40) {
      if (delta > 0) nextSlide();
      else prevSlide();
    }
    touchStartX.current = null;
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label="ACONFLEX Campaign Hero"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative h-[100svh] min-h-[600px] w-full overflow-hidden bg-obsidian text-white focus:outline-none lg:h-screen"
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={current.id}
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.7, ease: CINEMATIC_EASE }}
          className="absolute inset-0"
        >
          {/* Full-bleed editorial campaign photography with subtle cinematic scale */}
          <motion.div
            initial={prefersReducedMotion ? { scale: 1 } : { scale: 1.07 }}
            animate={{ scale: 1 }}
            transition={{ duration: prefersReducedMotion ? 0 : 1.5, ease: CINEMATIC_EASE }}
            className="absolute inset-0 h-full w-full"
          >
            <EditorialImage
              src={current.imageUrl}
              alt={current.alt}
              priority
              className="hidden h-full w-full object-cover object-[center_18%] md:block"
            />
            <EditorialImage
              src={current.mobileImageUrl || current.imageUrl}
              alt={current.alt}
              priority
              className="block h-full w-full object-cover object-[center_15%] md:hidden"
            />
          </motion.div>

          {/* Subtle multi-directional dark gradient overlays for effortless legibility */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-obsidian/55 via-obsidian/15 to-obsidian/80" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-obsidian/70 via-obsidian/30 to-transparent" />

          {/* Editorial Content Container */}
          <div className="pointer-events-none absolute inset-0 z-10 mx-auto flex h-full max-w-7xl flex-col justify-end px-6 pt-28 pb-24 sm:px-10 sm:pb-24 md:justify-center md:pt-20 md:pb-8 lg:px-14">
            <div className="pointer-events-auto max-w-2xl">
              <motion.p
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.08, ease: LUXURY_EASE }}
                className="mb-4 text-[10px] font-medium tracking-[0.3em] text-gold uppercase sm:text-[11px]"
              >
                {current.eyebrow}
              </motion.p>

              <motion.h1
                initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.16, ease: CINEMATIC_EASE }}
                className="font-display text-4xl leading-[1.02] font-light tracking-[0.06em] text-white uppercase sm:text-6xl lg:text-[4.5rem]"
              >
                {current.headline}
              </motion.h1>

              <motion.div
                initial={prefersReducedMotion ? false : { scaleX: 0, opacity: 0 }}
                animate={{ scaleX: 1, opacity: 1 }}
                transition={{ duration: 0.55, delay: 0.28, ease: CINEMATIC_EASE }}
                className="mt-5 h-[1px] w-14 origin-left bg-gold/85"
              />

              <motion.p
                initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.34, ease: LUXURY_EASE }}
                className="mt-5 max-w-md text-sm font-light leading-relaxed tracking-[0.03em] text-white/85 sm:text-base"
              >
                {current.description}
              </motion.p>

              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.44, ease: LUXURY_EASE }}
                className="mt-8 sm:mt-10"
              >
                <Link
                  to={current.ctaTo}
                  className="group inline-flex items-center gap-4 border border-white bg-white px-7 py-3.5 text-[11px] font-medium tracking-[0.24em] text-obsidian uppercase transition-all duration-300 hover:-translate-y-0.5 hover:border-gold hover:bg-gold hover:text-obsidian sm:px-9 sm:py-4"
                >
                  <span>{current.ctaLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
              </motion.div>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Desktop Arrow Controls */}
      <div className="pointer-events-none absolute inset-x-0 top-1/2 z-20 hidden -translate-y-1/2 justify-between px-6 lg:flex">
        <button
          type="button"
          onClick={prevSlide}
          aria-label="Previous slide"
          className="glass-control-dark pointer-events-auto flex h-11 w-11 items-center justify-center text-white/85 transition-all duration-300 hover:border-gold hover:bg-obsidian/80 hover:text-gold"
        >
          <ArrowLeft className="h-4 w-4 stroke-[1.5]" />
        </button>
        <button
          type="button"
          onClick={nextSlide}
          aria-label="Next slide"
          className="glass-control-dark pointer-events-auto flex h-11 w-11 items-center justify-center text-white/85 transition-all duration-300 hover:border-gold hover:bg-obsidian/80 hover:text-gold"
        >
          <ArrowRight className="h-4 w-4 stroke-[1.5]" />
        </button>
      </div>

      {/* Bottom Progress Bars & Minimal Scroll Cue */}
      <div className="pointer-events-none absolute inset-x-0 bottom-6 z-20 mx-auto flex max-w-7xl items-center justify-between px-6 sm:px-10 lg:px-14">
        <div className="pointer-events-auto flex items-center gap-2.5">
          {CAMPAIGN_SLIDES.map((slide, idx) => {
            const active = idx === safeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                onClick={() => goTo(idx)}
                aria-label={`View campaign slide ${idx + 1}`}
                className="py-2"
              >
                <span className="block h-[2px] w-9 overflow-hidden bg-white/30 sm:w-14">
                  {active && (
                    <motion.span
                      key={slide.id}
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: AUTOPLAY_MS / 1000, ease: 'linear' }}
                      className="block h-full w-full origin-left bg-gold"
                    />
                  )}
                </span>
              </button>
            );
          })}
        </div>

        <div aria-hidden="true" className="hidden items-center gap-3 sm:flex">
          <span className="text-[9px] font-medium tracking-[0.3em] text-white/60 uppercase">
            Scroll
          </span>
          <span className="block h-[1px] w-8 bg-white/45" />
        </div>
      </div>
    </section>
  );
}
