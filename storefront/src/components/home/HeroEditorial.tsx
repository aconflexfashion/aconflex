import { ArrowRight } from 'lucide-react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { CINEMATIC_EASE, LUXURY_EASE, SplitTextReveal } from '../motion/MotionPrimitives';
import { EditorialImage } from '../ui/EditorialImage';
import type { HeroSlideItem } from './HeroSlider';

interface HeroEditorialProps {
  cmsSlide?: HeroSlideItem;
}

const DEFAULT_HERO = {
  eyebrow: 'ACONFLEX® · AUTUMN / WINTER EDITION',
  headline: 'ELEVATE YOUR STYLE.',
  subheadline: 'Architectural Luxury Tailoring',
  description:
    'Contemporary silhouettes crafted in full-canvas virgin wool, double-faced cashmere, and mulberry silk.',
  desktopImage:
    'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=2200&q=90',
  mobileImage:
    'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1080&h=1600&q=90',
  alt: 'ACONFLEX Midnight Luxury contemporary fashion editorial campaign',
};

export function HeroEditorial({ cmsSlide }: HeroEditorialProps) {
  const prefersReducedMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });

  const imageY = useTransform(scrollYProgress, [0, 1], ['0%', '14%']);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0]);
  const contentY = useTransform(scrollYProgress, [0, 0.7], [0, 36]);

  const eyebrow = cmsSlide?.eyebrow?.trim() || DEFAULT_HERO.eyebrow;
  const headline = cmsSlide?.headline?.trim() || DEFAULT_HERO.headline;
  const description = cmsSlide?.description?.trim() || DEFAULT_HERO.description;
  const desktopImg = cmsSlide?.imageUrl?.trim() || DEFAULT_HERO.desktopImage;
  const mobileImg = cmsSlide?.mobileImageUrl?.trim() || desktopImg || DEFAULT_HERO.mobileImage;
  const altText = cmsSlide?.alt?.trim() || DEFAULT_HERO.alt;

  return (
    <section
      ref={sectionRef}
      aria-label="ACONFLEX Campaign Hero"
      className="relative h-[100svh] min-h-[640px] w-full overflow-hidden bg-obsidian text-white lg:h-screen"
    >
      {/* Full-bleed campaign visual with subtle scroll parallax and initial settle */}
      <motion.div
        style={prefersReducedMotion ? undefined : { y: imageY }}
        initial={prefersReducedMotion ? { scale: 1 } : { scale: 1.07 }}
        animate={{ scale: 1 }}
        transition={{ duration: prefersReducedMotion ? 0 : 1.6, ease: CINEMATIC_EASE }}
        className="absolute inset-0 will-change-transform"
      >
        <picture className="block h-full w-full">
          <source media="(max-width: 767px)" srcSet={mobileImg} />
          <EditorialImage
            src={desktopImg}
            alt={altText}
            className="h-full w-full object-cover object-[center_20%]"
          />
        </picture>
      </motion.div>

      {/* Layered Midnight Navy & Obsidian editorial scrims for refined contrast */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-obsidian/90 via-navy/35 to-obsidian/35" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-obsidian/70 via-obsidian/20 to-transparent" />

      {/* Subtle architectural frame lines */}
      <div className="pointer-events-none absolute inset-x-6 top-24 bottom-6 hidden border border-white/10 lg:block" />

      {/* Editorial Foreground */}
      <motion.div
        style={prefersReducedMotion ? undefined : { opacity: contentOpacity, y: contentY }}
        className="relative z-10 mx-auto flex h-full max-w-7xl flex-col justify-end px-5 pb-14 sm:px-8 sm:pb-20 lg:px-12 lg:pb-24"
      >
        <div className="grid items-end gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1, ease: LUXURY_EASE }}
              className="flex items-center gap-3"
            >
              <span className="h-[1px] w-8 bg-gold" />
              <p className="text-[10px] font-medium tracking-[0.3em] text-gold uppercase sm:text-[11px]">
                {eyebrow}
              </p>
            </motion.div>

            <h1 className="mt-4 font-display text-4xl leading-[0.98] font-light tracking-[0.03em] text-white uppercase sm:text-6xl lg:text-7xl">
              {prefersReducedMotion ? headline : <SplitTextReveal text={headline} delay={0.18} />}
            </h1>

            <motion.p
              initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.42, ease: LUXURY_EASE }}
              className="mt-5 max-w-xl text-sm leading-relaxed text-white/85 sm:text-base"
            >
              {description}
            </motion.p>

            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.56, ease: LUXURY_EASE }}
              className="mt-8 flex flex-wrap items-center gap-3.5"
            >
              <Link
                to="/collections"
                className="group inline-flex items-center gap-3 bg-gold px-7 py-3.5 text-[11px] font-semibold tracking-[0.22em] text-obsidian uppercase transition-all duration-300 hover:bg-white"
              >
                <span>Explore Collection</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
              <Link
                to="/men"
                className="glass-control-dark inline-flex items-center gap-2 px-6 py-3.5 text-[11px] font-medium tracking-[0.2em] text-white uppercase transition-colors hover:border-gold hover:text-gold"
              >
                Shop Men
              </Link>
              <Link
                to="/women"
                className="glass-control-dark inline-flex items-center gap-2 px-6 py-3.5 text-[11px] font-medium tracking-[0.2em] text-white uppercase transition-colors hover:border-gold hover:text-gold"
              >
                Shop Women
              </Link>
            </motion.div>
          </div>

          {/* Right-side Atelier Caption & Scroll Indicator (Desktop) */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.75, ease: LUXURY_EASE }}
            className="hidden flex-col items-end justify-end text-right lg:col-span-4 lg:flex"
          >
            <p className="font-[family-name:var(--font-editorial)] text-lg italic tracking-wide text-white/80">
              “New Fashion. A New World.”
            </p>
            <p className="mt-1 text-[10px] tracking-[0.24em] text-white/55 uppercase">
              Tailored For Contemporary Form
            </p>
            <div className="mt-7 flex items-center gap-3">
              <span className="text-[10px] tracking-[0.26em] text-gold uppercase">
                Scroll to Explore
              </span>
              <span className="relative h-8 w-[1px] overflow-hidden bg-white/25">
                <motion.span
                  animate={
                    prefersReducedMotion
                      ? undefined
                      : { y: ['-100%', '100%'] }
                  }
                  transition={{
                    duration: 1.8,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                  className="absolute inset-x-0 top-0 h-1/2 bg-gold"
                />
              </span>
            </div>
          </motion.div>
        </div>
      </motion.div>
    </section>
  );
}
