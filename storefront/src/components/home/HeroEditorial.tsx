import { ArrowRight, ShieldCheck, Sparkles, Star, Users } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CINEMATIC_EASE, LUXURY_EASE, SplitTextReveal } from '../motion/MotionPrimitives';
import { Tilt3D } from '../motion/Tilt3D';
import { EditorialImage } from '../ui/EditorialImage';
import type { HeroSlideItem } from './HeroSlider';

interface HeroEditorialProps {
  cmsSlide?: HeroSlideItem;
}

const DEFAULT_HERO = {
  eyebrow: 'NEW YEAR LAUNCH · 2026 EDITION',
  headline: 'ELEVATE YOUR STYLE.',
  description:
    'Contemporary silhouettes tailored in virgin wool, double-faced cashmere, and mulberry silk.',
  desktopImage: '/hero-3d-editorial.jpg',
  mobileImage: '/hero-3d-editorial.jpg',
  alt: 'ACONFLEX New Year 2026 3D Midnight Luxury fashion editorial campaign',
};

function useCountUp(target: number, durationMs = 1300) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let start: number | null = null;
    let rafId = 0;
    const step = (ts: number) => {
      if (start === null) start = ts;
      const progress = Math.min((ts - start) / durationMs, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.round(eased * target));
      if (progress < 1) rafId = window.requestAnimationFrame(step);
    };
    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [target, durationMs]);
  return count;
}

export function HeroEditorial({ cmsSlide }: HeroEditorialProps) {
  const prefersReducedMotion = useReducedMotion();
  const trustedCount = useCountUp(prefersReducedMotion ? 500 : 500, 1400);

  const eyebrow = cmsSlide?.eyebrow?.trim() || DEFAULT_HERO.eyebrow;
  const headline = cmsSlide?.headline?.trim() || DEFAULT_HERO.headline;
  const description = cmsSlide?.description?.trim() || DEFAULT_HERO.description;
  const desktopImg = cmsSlide?.imageUrl?.trim() || DEFAULT_HERO.desktopImage;
  const mobileImg = cmsSlide?.mobileImageUrl?.trim() || desktopImg || DEFAULT_HERO.mobileImage;
  const altText = cmsSlide?.alt?.trim() || DEFAULT_HERO.alt;

  return (
    <section
      aria-label="ACONFLEX Campaign Hero"
      className="relative flex min-h-[100svh] items-center overflow-hidden bg-transparent pt-24 pb-12 text-white sm:pt-28 sm:pb-16"
    >
      {/* Subtle ambient cosmic glow */}
      <div className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-gold/10 blur-3xl" />
      <div className="pointer-events-none absolute right-0 bottom-0 h-72 w-72 rounded-full bg-navy/30 blur-3xl" />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
          {/* LEFT SIDE: Compact Editorial Copy, Hover Buttons & Animated 500+ Trusted Customers Box */}
          <div className="lg:col-span-6">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: LUXURY_EASE }}
              className="inline-flex items-center gap-2 border border-gold/40 bg-white/5 px-3 py-1.5 backdrop-blur-sm"
            >
              <Sparkles className="h-3 w-3 text-gold" />
              <p className="text-[10px] font-medium tracking-[0.24em] text-gold uppercase">
                {eyebrow}
              </p>
            </motion.div>

            <h1 className="mt-4 font-display text-3xl leading-[1.03] font-light tracking-[0.03em] text-white uppercase sm:text-4xl lg:text-5xl">
              {prefersReducedMotion ? headline : <SplitTextReveal text={headline} delay={0.12} />}
            </h1>

            <motion.div
              initial={prefersReducedMotion ? false : { scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.7, delay: 0.28, ease: CINEMATIC_EASE }}
              style={{ transformOrigin: 'left' }}
              className="mt-3.5 h-[1px] w-16 bg-gold"
            />

            <motion.p
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.34, ease: LUXURY_EASE }}
              className="mt-3.5 max-w-md text-xs leading-relaxed text-white/80 sm:text-sm"
            >
              {description}
            </motion.p>

            {/* Buttons with rich luxury hover effects */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.44, ease: LUXURY_EASE }}
              className="mt-6 flex flex-wrap items-center gap-3"
            >
              <Link
                to="/collections"
                className="group inline-flex items-center gap-2.5 bg-gold px-6 py-3 text-[11px] font-semibold tracking-[0.18em] text-obsidian uppercase transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-white hover:shadow-[0_12px_28px_-8px_rgba(197,164,93,0.5)] active:translate-y-0"
              >
                <span>Explore Collection</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
              <Link
                to="/men"
                className="inline-flex items-center gap-2 border border-white/25 bg-white/5 px-5 py-3 text-[11px] font-medium tracking-[0.18em] text-white uppercase backdrop-blur-sm transition-all duration-300 ease-out hover:-translate-y-0.5 hover:border-gold hover:bg-gold/15 hover:text-gold active:translate-y-0"
              >
                Shop Men
              </Link>
              <Link
                to="/women"
                className="inline-flex items-center gap-2 border border-white/25 bg-white/5 px-5 py-3 text-[11px] font-medium tracking-[0.18em] text-white uppercase backdrop-blur-sm transition-all duration-300 ease-out hover:-translate-y-0.5 hover:border-gold hover:bg-gold/15 hover:text-gold active:translate-y-0"
              >
                Shop Women
              </Link>
            </motion.div>

            {/* Animated 500+ Trusted Customers 3D Box */}
            <Tilt3D maxTilt={6} scaleOnHover={1.02} glare className="mt-6 max-w-md">
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.58, ease: LUXURY_EASE }}
                className="grid grid-cols-3 divide-x divide-white/15 border border-gold/35 bg-white/[0.05] p-3.5 shadow-xl backdrop-blur-md transition-colors duration-300 hover:border-gold/70"
              >
                <div className="pr-3">
                  <div className="flex items-center gap-1.5 text-gold">
                    <Users className="h-3.5 w-3.5" />
                    <span className="font-display text-lg font-semibold tracking-tight text-white sm:text-xl">
                      {prefersReducedMotion ? 500 : trustedCount}+
                    </span>
                  </div>
                  <p className="mt-0.5 text-[9px] font-medium tracking-[0.14em] text-white/70 uppercase">
                    Trusted Customers
                  </p>
                </div>

                <div className="px-3">
                  <div className="flex items-center gap-1 text-gold">
                    <Star className="h-3.5 w-3.5 fill-gold" />
                    <span className="font-display text-lg font-semibold tracking-tight text-white sm:text-xl">
                      4.9
                    </span>
                  </div>
                  <p className="mt-0.5 text-[9px] font-medium tracking-[0.14em] text-white/70 uppercase">
                    Client Rating
                  </p>
                </div>

                <div className="pl-3">
                  <div className="flex items-center gap-1.5 text-gold">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span className="font-display text-lg font-semibold tracking-tight text-white sm:text-xl">
                      100%
                    </span>
                  </div>
                  <p className="mt-0.5 text-[9px] font-medium tracking-[0.14em] text-white/70 uppercase">
                    Verified Craft
                  </p>
                </div>
              </motion.div>
            </Tilt3D>
          </div>

          {/* RIGHT SIDE: Compact 3D Floating Editorial Image Stage */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.85, delay: 0.2, ease: CINEMATIC_EASE }}
            className="lg:col-span-6"
          >
            <Tilt3D maxTilt={11} scaleOnHover={1.03} glare float className="mx-auto max-w-xl">
              <div className="group relative overflow-hidden border border-gold/40 bg-obsidian shadow-[0_30px_60px_-20px_rgba(0,0,0,0.85)]">
                <div className="aspect-[16/11] max-h-[390px] w-full overflow-hidden">
                  <picture className="block h-full w-full">
                    <source media="(max-width: 767px)" srcSet={mobileImg} />
                    <EditorialImage
                      src={desktopImg}
                      alt={altText}
                      className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                    />
                  </picture>
                </div>
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-obsidian/65 via-transparent to-transparent" />
                <div className="pointer-events-none absolute inset-3 border border-white/15 transition-colors duration-500 group-hover:border-gold/60" />

                {/* 3D Elevated Floating Corner Badge */}
                <div
                  style={{ transform: 'translateZ(32px)' }}
                  className="absolute right-5 bottom-5 z-30 flex items-center gap-2 border border-gold/50 bg-obsidian/85 px-3.5 py-1.5 shadow-lg backdrop-blur-md"
                >
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-gold" />
                  <span className="text-[9px] font-medium tracking-[0.2em] text-white uppercase">
                    New Year 3D · 2026
                  </span>
                </div>
              </div>
            </Tilt3D>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
