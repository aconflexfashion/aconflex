import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SeoHead } from '../components/seo/SeoHead';
import { EditorialImage } from '../components/ui/EditorialImage';
import { LuxuryButton } from '../components/ui/LuxuryButton';
import { catalogService } from '../services/catalogService';

export default function CollectionsPage() {
  const collections = catalogService.getCollections();

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <SeoHead
        title="Seasonal Collections"
        description="Explore curated ACONFLEX seasonal capsules for Men and Women — architectural outerwear, fine knitwear, and tailored suiting."
        keywords="ACONFLEX collections, seasonal menswear, womenswear atelier, luxury capsules"
        canonicalPath="/collections"
      />
      <header className="border-b border-stone pb-8">
        <p className="text-[11px] tracking-[0.24em] text-gold uppercase">ACONFLEX®</p>
        <h1 className="mt-3 font-serif text-4xl font-normal text-obsidian sm:text-5xl">
          Seasonal Collections
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-espresso">
          Each capsule is conceived as a complete wardrobe chapter—balancing structured outerwear,
          hand-finished tailoring, and understated essentials.
        </p>
      </header>

      <div className="mt-12 grid gap-10 md:grid-cols-2">
        {collections.map((collection, idx) => (
          <article
            key={collection.id}
            className={`group border border-stone bg-alabaster/30 ${
              idx === 0 ? 'md:col-span-2 md:grid md:grid-cols-12 md:items-center' : ''
            }`}
          >
            <div
              className={`overflow-hidden bg-alabaster ${
                idx === 0 ? 'aspect-[16/10] md:col-span-7 md:h-full' : 'aspect-[4/3]'
              }`}
            >
              <EditorialImage
                src={collection.coverImageUrl}
                alt={collection.name}
                fallbackLabel={collection.season}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </div>

            <div className={`p-8 ${idx === 0 ? 'md:col-span-5 md:p-10' : ''}`}>
              <p className="text-[10px] tracking-[0.22em] text-bronze uppercase">
                {collection.season}
              </p>
              <h2 className="mt-2 font-serif text-3xl font-normal text-obsidian">
                {collection.name}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-espresso">
                {collection.description}
              </p>
              <div className="mt-6">
                <Link to={`/collections/${collection.slug}`}>
                  <LuxuryButton variant="outline">
                    Explore Collection
                    <ArrowRight className="h-3.5 w-3.5" />
                  </LuxuryButton>
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
