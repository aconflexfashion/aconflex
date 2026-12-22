import { Search, X } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ProductCard } from '../components/product/ProductCard';
import { EmptyState } from '../components/ui/StateFeedback';
import { catalogService } from '../services/catalogService';

const SUGGESTIONS = ['Cashmere', 'Wool Blazer', 'Poplin Shirt', 'Flannel Trouser', 'Merino'];

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const [inputValue, setInputValue] = useState(initialQuery);

  const activeQuery = searchParams.get('q') || '';
  const results = useMemo(
    () => (activeQuery.trim() ? catalogService.queryProducts({ search: activeQuery }) : []),
    [activeQuery]
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = inputValue.trim();
    if (!trimmed) {
      setSearchParams({});
      return;
    }
    setSearchParams({ q: trimmed });
  };

  const clearSearch = () => {
    setInputValue('');
    setSearchParams({});
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-[11px] tracking-[0.24em] text-bronze uppercase">Catalog Search</p>
        <h1 className="mt-2 font-serif text-4xl font-normal text-obsidian">Search ACONFLEX</h1>

        <form onSubmit={handleSubmit} className="mt-7 flex items-center gap-3 border-b border-obsidian pb-3">
          <Search className="h-5 w-5 text-espresso" />
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Search by garment, fabric, or category..."
            className="min-w-0 flex-1 bg-transparent text-base text-obsidian placeholder:text-espresso/60 focus:outline-none"
          />
          {inputValue && (
            <button
              type="button"
              onClick={clearSearch}
              aria-label="Clear search"
              className="text-espresso hover:text-obsidian"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </form>

        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {SUGGESTIONS.map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => {
                setInputValue(term);
                setSearchParams({ q: term });
              }}
              className="border border-stone bg-alabaster px-3 py-1 text-xs text-espresso hover:border-obsidian hover:text-obsidian"
            >
              {term}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-12">
        {!activeQuery.trim() ? (
          <EmptyState
            title="Enter a keyword to search"
            description="Search across tailoring, outerwear, shirts, trousers, and knitwear."
          />
        ) : results.length === 0 ? (
          <EmptyState
            title={`No results for "${activeQuery}"`}
            description="Try searching for cashmere, blazer, poplin, wool, or trousers."
            actionLabel="Clear Search"
            onAction={clearSearch}
          />
        ) : (
          <>
            <p className="mb-6 text-xs tracking-[0.16em] text-espresso uppercase">
              {results.length} {results.length === 1 ? 'Result' : 'Results'} for “{activeQuery}”
            </p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
              {results.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
