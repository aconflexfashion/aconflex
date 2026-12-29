import { ArrowRight, Sparkles } from 'lucide-react';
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
  eyebrow: 'NEW YEAR LAUNCH · 2026 COLLECTION',
  headline: 'ELEVATE YOUR STYLE.',
  description:
    'Contemporary silhouettes crafted in full-canvas virgin wool, double-faced cashmere, and mulberry silk.',
  desktopImage:
    'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=2000&q=90',
  mobileImage:
    'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1080&h=1350&q=90',
  alt: 'ACONFLEX New Year 2026 Midnight Luxury fashion editorial campaign',
};

export function HeroEditorial({ cmsSlide }: HeroEditorialProps) {
  const prefersReducedMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });

  const imageY = useTransform(scrollYProgress, [0, 1], ['0%', '12%']);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.75], [1, 0]);
  const contentY = useTransform(scrollYProgress, [0, 0.75], [0, 28]);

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
      className="relative h-[70svh] min-h-[480px] max-h-[640px] w-full overflow-hidden bg-obsidian text-white lg:h-[76vh] lg:max-h-[680px]"
    >
      {/* Compact editorial campaign visual with subtle scroll parallax & smooth settle */}
      <motion.div
        style={prefersReducedMotion ? undefined : { y: imageY }}
        initial={prefersReducedMotion ? { scale: 1 } : { scale: 1.08 }}
        animate={{ scale: 1 }}
        transition={{ duration: prefersReducedMotion ? 0 : 1.7, ease: CINEMATIC_EASE }}
        className="absolute inset-0 will-change-transform"
      >
        <picture className="block h-full w-full">
          <source media="(max-width: 767px)" srcSet={mobileImg} />
          <EditorialImage
            src={desktopImg}
            alt={altText}
            className="h-full w-full object-cover object-[center_22%]"
          />
        </picture>
      </motion.div>

      {/* Layered Midnight Navy & Obsidian editorial scrims */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-obsidian/90 via-navy/35 to-obsidian/40" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-obsidian/75 via-obsidian/25 to-transparent" />

      {/* Animated architectural border frame (Desktop) */}
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.985 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.9, delay: 0.25, ease: LUXURY_EASE }}
        className="pointer-events-none absolute inset-x-6 top-20 bottom-5 hidden border border-white/12 lg:block"
      />

      {/* Editorial Foreground */}
      <motion.div
        style={prefersReducedMotion ? undefined : { opacity: contentOpacity, y: contentY }}
        className="relative z-10 mx-auto flex h-full max-w-7xl flex-col justify-end px-5 pb-10 sm:px-8 sm:pb-12 lg:px-12 lg:pb-14"
      >
        <div className="grid items-end gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08, ease: LUXURY_EASE }}
              className="inline-flex items-center gap-2.5 border border-gold/40 bg-obsidian/45 px-3.5 py-1.5 backdrop-blur-sm"
            >
              <Sparkles className="h-3 w-3 text-gold" />
              <p className="text-[10px] font-medium tracking-[0.26em] text-gold uppercase">
                {eyebrow}
              </p>
            </motion.div>

            <h1 className="mt-4 font-display text-3xl leading-[1.02] font-light tracking-[0.03em] text-white uppercase sm:text-5xl lg:text-6xl">
              {prefersReducedMotion ? headline : <SplitTextReveal text={headline} delay={0.16} />}
            </h1>

            <motion.div
              initial={prefersReducedMotion ? false : { scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.75, delay: 0.35, ease: CINEMATIC_EASE }}
              style={{ transformOrigin: 'left' }}
              className="mt-4 h-[1px] w-20 bg-gold"
            />

            <motion.p
              initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.4, ease: LUXURY_EASE }}
              className="mt-3.5 max-w-lg text-xs leading-relaxed text-white/85 sm:text-sm"
            >
              {description}
            </motion.p>

            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.52, ease: LUXURY_EASE }}
              className="mt-6 flex flex-wrap items-center gap-3"
            >
              <Link
                to="/collections"
                className="group inline-flex items-center gap-3 bg-gold px-6 py-3 text-[11px] font-semibold tracking-[0.2em] text-obsidian uppercase transition-all duration-300 hover:-translate-y-0.5 hover:bg-white"
              >
                <span>Explore Collection</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
              <Link
                to="/men"
                className="glass-control-dark inline-flex items-center gap-2 px-5 py-3 text-[11px] font-medium tracking-[0.18em] text-white uppercase transition-all duration-300 hover:-translate-y-0.5 hover:border-gold hover:text-gold"
              >
                Shop Men
              </Link>
              <Link
                to="/women"
                className="glass-control-dark inline-flex items-center gap-2 px-5 py-3 text-[11px] font-medium tracking-[0.18em] text-white uppercase transition-all duration-300 hover:-translate-y-0.5 hover:border-gold hover:text-gold"
              >
                Shop Women
              </Link>
            </motion.div>
          </div>

          {/* Right-side Atelier Tag & Scroll Cue (Desktop) */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.65, ease: LUXURY_EASE }}
            className="hidden flex-col items-end justify-end text-right lg:col-span-4 lg:flex"
          >
            <p className="font-[family-name:var(--font-editorial)] text-lg italic tracking-wide text-white/85">
              “New Fashion. A New World.”
            </p>
            <div className="mt-5 flex items-center gap-3">
              <span className="text-[10px] tracking-[0.24em] text-gold uppercase">
                Scroll
              </span>
              <span className="relative h-7 w-[1px] overflow-hidden bg-white/25">
                <motion.span
                  animate={prefersReducedMotion ? undefined : { y: ['-100%', '100%'] }}
                  transition={{ duration: 1.7, repeat: Infinity, ease: 'easeInOut' }}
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
