import { Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EditorialImage } from '../components/ui/EditorialImage';
import { LuxuryButton } from '../components/ui/LuxuryButton';
import { EmptyState } from '../components/ui/StateFeedback';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { catalogService, getEffectivePriceCents } from '../services/catalogService';
import { formatPKR } from '../utils/currency';

export default function WishlistPage() {
  const { productIds, removeFromWishlist } = useWishlist();
  const { addItem } = useCart();

  const savedProducts = productIds
    .map((id) => catalogService.getProductById(id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <header className="border-b border-stone pb-6">
        <p className="text-[11px] tracking-[0.24em] text-bronze uppercase">Saved Selection</p>
        <h1 className="mt-2 font-serif text-4xl font-normal text-obsidian">Your Wishlist</h1>
        <p className="mt-2 text-xs text-espresso">
          Saved locally in this browser. Account synchronization will connect with customer login.
        </p>
      </header>

      <div className="mt-10">
        {savedProducts.length === 0 ? (
          <EmptyState
            title="Your wishlist is empty"
            description="Save pieces you admire while browsing our seasonal collections."
            actionLabel="Explore Shop"
            onAction={() => {
              window.location.href = '/shop';
            }}
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {savedProducts.map((product) => {
              const firstAvailable = product.variants.find((v) => v.stockQuantity > 0);
              const price = getEffectivePriceCents(product);

              return (
                <div key={product.id} className="flex flex-col border border-stone bg-alabaster/30">
                  <Link to={`/product/${product.slug}`} className="aspect-[3/4] overflow-hidden bg-alabaster">
                    <EditorialImage
                      src={product.images[0]}
                      alt={product.name}
                      className="h-full w-full object-cover"
                    />
                  </Link>

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <p className="text-[10px] tracking-[0.16em] text-espresso uppercase">
                        {product.categoryName}
                      </p>
                      <Link to={`/product/${product.slug}`}>
                        <h2 className="mt-1 font-serif text-lg text-obsidian hover:text-bronze">
                          {product.name}
                        </h2>
                      </Link>
                      <p className="mt-1 text-sm text-obsidian">
                        {formatPKR(price)}
                      </p>
                    </div>

                    <div className="mt-5 flex gap-2">
                      <LuxuryButton
                        onClick={() => {
                          if (firstAvailable) addItem(product, firstAvailable, 1);
                        }}
                        disabled={!firstAvailable}
                        className="flex-1 px-3 py-2.5"
                      >
                        <ShoppingBag className="h-3.5 w-3.5" />
                        {firstAvailable ? 'Add to Bag' : 'Sold Out'}
                      </LuxuryButton>
                      <button
                        type="button"
                        onClick={() => removeFromWishlist(product.id)}
                        aria-label={`Remove ${product.name} from wishlist`}
                        className="border border-stone px-3 text-espresso hover:border-obsidian hover:text-obsidian"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {savedProducts.length > 0 && (
        <div className="mt-10 flex items-center gap-2 text-xs text-espresso">
          <Heart className="h-3.5 w-3.5 text-bronze" />
          <span>{savedProducts.length} saved {savedProducts.length === 1 ? 'piece' : 'pieces'}</span>
        </div>
      )}
    </div>
  );
}
