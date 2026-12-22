import { Search, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { catalogService, getEffectivePriceCents } from '../../services/catalogService';
import { formatPKR } from '../../utils/currency';
import { EditorialImage } from '../ui/EditorialImage';

const SUGGESTED_TERMS = ['Cashmere', 'Blazer', 'Poplin Shirt', 'Trousers', 'Merino'];

export function SearchOverlay({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const matches = useMemo(() => {
    if (!query.trim()) return [];
    return catalogService.queryProducts({ search: query }).slice(0, 4);
  }, [query]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    onClose();
    navigate(`/search?q=${encodeURIComponent(query.trim())}`);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Search catalog">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-obsidian/45 backdrop-blur-[1px]"
          />

          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.18 }}
            className="glass-panel-light relative z-10 px-4 py-8 shadow-xl sm:px-6 lg:px-8"
          >
            <div className="mx-auto max-w-4xl">
              <form onSubmit={handleSubmit} className="flex items-center gap-3 border-b border-obsidian pb-3">
                <Search className="h-5 w-5 stroke-[1.5] text-espresso" />
                <input
                  type="text"
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search garments, fabrics, or categories..."
                  className="min-w-0 flex-1 bg-transparent text-base text-obsidian placeholder:text-espresso/60 focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="text-xs tracking-[0.14em] text-espresso uppercase hover:text-obsidian"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close search"
                  className="p-1 text-obsidian"
                >
                  <X className="h-5 w-5" />
                </button>
              </form>

              {!query.trim() ? (
                <div className="mt-6">
                  <p className="text-[11px] tracking-[0.18em] text-espresso uppercase">
                    Suggested Searches
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {SUGGESTED_TERMS.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => setQuery(term)}
                        className="border border-stone bg-alabaster px-3.5 py-1.5 text-xs text-obsidian hover:border-obsidian"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              ) : matches.length === 0 ? (
                <p className="mt-6 text-sm text-espresso">
                  No pieces matched “{query}”. Try searching for shirts, wool, or jackets.
                </p>
              ) : (
                <div className="mt-6">
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {matches.map((product) => (
                      <Link
                        key={product.id}
                        to={`/product/${product.slug}`}
                        onClick={onClose}
                        className="group flex items-center gap-3 border border-stone bg-alabaster/40 p-2.5 hover:border-obsidian"
                      >
                        <div className="h-16 w-14 shrink-0 overflow-hidden bg-alabaster">
                          <EditorialImage
                            src={product.images[0]}
                            alt={product.name}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-serif text-sm text-obsidian group-hover:text-bronze">
                            {product.name}
                          </p>
                          <p className="mt-0.5 text-xs text-espresso">
                            {formatPKR(getEffectivePriceCents(product))}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                  <div className="mt-4 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        navigate(`/search?q=${encodeURIComponent(query.trim())}`);
                      }}
                      className="text-xs tracking-[0.16em] text-obsidian uppercase underline underline-offset-4 hover:text-bronze"
                    >
                      View All Results
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
