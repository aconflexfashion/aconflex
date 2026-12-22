import { ArrowRight, Compass, Eye, Layers, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  ImageClipReveal,
  PageTransition,
  RevealSection,
  StaggerGrid,
  StaggerItem,
} from '../components/motion/MotionPrimitives';
import { SeoHead } from '../components/seo/SeoHead';
import { EditorialImage } from '../components/ui/EditorialImage';

export default function AtelierPage() {
  return (
    <PageTransition>
      <SeoHead
        title="About ACONFLEX — Redefining Fashion. Inspiring the World."
        description="At Aconflex Fashion & Apparel, we believe fashion is more than just clothing — it is identity, creativity, confidence, and self-expression. Discover our Vision, Mission, and Philosophy."
        keywords="About ACONFLEX, Aconflex Fashion & Apparel, luxury fashion Pakistan, modern menswear and womenswear, New Fashion A New World"
        canonicalPath="/about"
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'AboutPage',
          name: 'About ACONFLEX Fashion & Apparel',
          description:
            'Redefining Fashion. Inspiring the World. Discover ACONFLEX Vision, Mission, and Philosophy.',
        }}
      />

      {/* 1. Cinematic Midnight Luxury Header */}
      <section className="relative overflow-hidden bg-navy py-24 text-white sm:py-32">
        <div className="absolute inset-0 opacity-30">
          <EditorialImage
            src="https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1800&q=85"
            alt="Aconflex Fashion & Apparel Editorial"
            priority
            className="h-full w-full object-cover object-center"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-b from-obsidian/80 via-navy/85 to-obsidian/95" />

        <div className="relative z-10 mx-auto max-w-6xl px-4 text-center sm:px-6 lg:px-8">
          <p className="inline-flex items-center gap-2 border border-gold/40 bg-obsidian/50 px-4 py-1.5 text-[10px] font-medium tracking-[0.26em] text-gold uppercase">
            <Sparkles className="h-3 w-3" />
            ACONFLEX® FASHION &amp; APPAREL
          </p>
          <h1 className="mt-6 font-display text-4xl leading-[1.06] font-light tracking-[0.06em] text-white uppercase sm:text-6xl">
            About ACONFLEX®
          </h1>
          <p className="mt-4 font-display text-lg font-light tracking-[0.14em] text-gold uppercase sm:text-2xl">
            Redefining Fashion. Inspiring the World.
          </p>
          <div className="mx-auto mt-6 h-[1px] w-20 bg-gold/70" />
        </div>
      </section>

      {/* 2. Identity & Global Ambition */}
      <RevealSection className="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-24 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
          <ImageClipReveal className="aspect-[4/5] overflow-hidden bg-alabaster lg:col-span-5">
            <EditorialImage
              src="https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=1200&q=85"
              alt="Aconflex Fashion & Apparel Identity"
              className="h-full w-full object-cover object-center"
            />
          </ImageClipReveal>

          <div className="space-y-6 lg:col-span-7">
            <p className="text-[11px] font-medium tracking-[0.24em] text-gold uppercase">
              Identity &amp; Expression
            </p>
            <h2 className="font-display text-2xl font-light leading-snug tracking-[0.03em] text-obsidian uppercase sm:text-4xl">
              Fashion Beyond Traditional Boundaries
            </h2>
            <p className="text-sm leading-relaxed text-obsidian sm:text-base">
              At <strong>Aconflex® Fashion &amp; Apparel</strong>, we believe fashion is more than
              just clothing — it is a form of <strong>identity, creativity, confidence, and self-expression</strong>.
            </p>
            <p className="text-sm leading-relaxed text-espresso sm:text-base">
              Our vision goes beyond traditional fashion. We aim to introduce new fashion concepts,
              discover emerging trends, inspire creativity, and contribute to shaping the future of
              the global fashion industry.
            </p>
            <p className="text-sm leading-relaxed text-espresso sm:text-base">
              We see fashion as an ever-evolving world where innovation has no boundaries. Our
              ambition is to bring fresh ideas, modern aesthetics, contemporary styles, and
              creative possibilities to people across different cultures and markets.
            </p>
          </div>
        </div>
      </RevealSection>

      {/* 3. Our Vision & Our Mission */}
      <RevealSection className="border-y border-stone bg-alabaster py-16 md:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <StaggerGrid className="grid gap-8 md:grid-cols-2">
            <StaggerItem className="flex flex-col justify-between border border-gold/35 bg-navy p-8 text-white sm:p-10">
              <div>
                <div className="inline-flex h-10 w-10 items-center justify-center border border-gold/40 bg-obsidian/40 text-gold">
                  <Eye className="h-5 w-5" />
                </div>
                <p className="mt-5 text-[10px] font-medium tracking-[0.24em] text-gold uppercase">
                  01 · Future Direction
                </p>
                <h2 className="mt-2 font-display text-2xl font-light tracking-[0.06em] uppercase sm:text-3xl">
                  Our Vision
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-white/85">
                  To become a globally recognized fashion and apparel brand that introduces new
                  perspectives to the fashion industry, influences emerging trends, and inspires the
                  next generation of fashion.
                </p>
              </div>
              <p className="mt-6 border-t border-white/15 pt-5 text-xs font-medium tracking-[0.12em] text-gold uppercase">
                We aspire to go beyond following trends — our ambition is to help create them.
              </p>
            </StaggerItem>

            <StaggerItem className="flex flex-col justify-between border border-stone bg-white p-8 text-obsidian sm:p-10">
              <div>
                <div className="inline-flex h-10 w-10 items-center justify-center border border-navy/20 bg-alabaster text-navy">
                  <Compass className="h-5 w-5" />
                </div>
                <p className="mt-5 text-[10px] font-medium tracking-[0.24em] text-gold uppercase">
                  02 · Purpose
                </p>
                <h2 className="mt-2 font-display text-2xl font-light tracking-[0.06em] uppercase sm:text-3xl">
                  Our Mission
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-espresso">
                  Our mission is to explore the evolving world of fashion, embrace creativity,
                  encourage innovation, and introduce distinctive fashion experiences.
                </p>
              </div>
              <p className="mt-6 border-t border-stone pt-5 text-xs font-medium tracking-[0.08em] text-navy">
                We aim to build a brand that connects creativity, quality, modern design, and global
                fashion perspectives under one identity.
              </p>
            </StaggerItem>
          </StaggerGrid>
        </div>
      </RevealSection>

      {/* 4. Beyond Fashion & Our Philosophy */}
      <RevealSection className="bg-obsidian py-16 text-white md:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="space-y-8 lg:col-span-7">
              <div>
                <p className="inline-flex items-center gap-2 text-[10px] font-medium tracking-[0.24em] text-gold uppercase">
                  <Layers className="h-3.5 w-3.5" /> 03 · Innovation Without Limits
                </p>
                <h2 className="mt-2 font-display text-3xl font-light tracking-[0.05em] uppercase sm:text-4xl">
                  Beyond Fashion
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-white/80 sm:text-base">
                  We don&apos;t see fashion as a limitation of clothing categories or existing trends.
                  We see it as an opportunity to innovate, experiment, and introduce something new.
                </p>
                <p className="mt-3 text-sm leading-relaxed text-white/75 sm:text-base">
                  From contemporary styles to future-inspired concepts, our ambition is to explore
                  new possibilities and make a meaningful contribution to the evolving fashion
                  landscape.
                </p>
              </div>

              <div className="border-t border-white/15 pt-8">
                <p className="text-[10px] font-medium tracking-[0.24em] text-gold uppercase">
                  04 · Creative Conviction
                </p>
                <h2 className="mt-2 font-display text-3xl font-light tracking-[0.05em] uppercase sm:text-4xl">
                  Our Philosophy
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-white/85 sm:text-base">
                  We believe the future of fashion belongs to those who dare to think differently,
                  challenge conventions, and create beyond expectations.
                </p>
                <p className="mt-3 text-sm font-medium tracking-wide text-gold sm:text-base">
                  We don&apos;t just want to be part of the fashion industry. We aspire to be part of
                  its evolution.
                </p>
              </div>
            </div>

            <ImageClipReveal className="aspect-[3/4] overflow-hidden border border-gold/25 lg:col-span-5">
              <EditorialImage
                src="https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1200&q=85"
                alt="Beyond Fashion Philosophy"
                className="h-full w-full object-cover object-center"
              />
            </ImageClipReveal>
          </div>
        </div>
      </RevealSection>

      {/* 5. Signature Closing Statement */}
      <RevealSection className="bg-white py-20 text-center">
        <div className="mx-auto max-w-3xl px-4">
          <p className="text-[11px] font-medium tracking-[0.28em] text-gold uppercase">
            ACONFLEX® FASHION &amp; APPAREL
          </p>
          <h2 className="mt-3 font-display text-3xl font-light tracking-[0.08em] text-obsidian uppercase sm:text-5xl">
            NEW FASHION. A NEW WORLD.
          </h2>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              to="/men"
              className="inline-flex items-center gap-2 bg-navy px-7 py-3.5 text-[11px] font-medium tracking-[0.2em] text-white uppercase transition-colors hover:bg-obsidian"
            >
              Explore Men <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              to="/women"
              className="inline-flex items-center gap-2 border border-navy px-7 py-3.5 text-[11px] font-medium tracking-[0.2em] text-navy uppercase transition-colors hover:bg-navy hover:text-white"
            >
              Explore Women <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 border border-stone px-7 py-3.5 text-[11px] font-medium tracking-[0.2em] text-obsidian uppercase transition-colors hover:border-gold hover:text-gold"
            >
              Contact Concierge
            </Link>
          </div>
        </div>
      </RevealSection>
    </PageTransition>
  );
}
