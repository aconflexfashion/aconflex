import { CheckCircle2, Eye, EyeOff, Star, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { adminApi } from '../services/api';

interface AdminReviewRow {
  id: string;
  authorName: string;
  rating: number;
  title: string | null;
  body: string | null;
  isPublished: boolean;
  isVerified: boolean;
  createdAt: string;
  product: { id: string; name: string; slug: string };
}

export default function ReviewsPage() {
  const [reviews, setReviews] = useState<AdminReviewRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getReviews();
      setReviews(res.reviews);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load client reviews');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const togglePublish = async (row: AdminReviewRow) => {
    const res = await adminApi.updateReview(row.id, { isPublished: !row.isPublished });
    setReviews((prev) =>
      prev.map((r) => (r.id === row.id ? { ...r, isPublished: res.review.isPublished } : r))
    );
  };

  const toggleVerified = async (row: AdminReviewRow) => {
    const res = await adminApi.updateReview(row.id, { isVerified: !row.isVerified });
    setReviews((prev) =>
      prev.map((r) => (r.id === row.id ? { ...r, isVerified: res.review.isVerified } : r))
    );
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this review permanently?')) return;
    await adminApi.deleteReview(id);
    setReviews((prev) => prev.filter((r) => r.id !== id));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-pearl">Client Reviews</h1>
        <p className="mt-1 text-xs text-zinc-muted">
          Moderate customer ratings, verify buyers, or hide/delete reviews
        </p>
      </div>

      {error && (
        <div className="rounded border border-red-900/50 bg-red-950/30 p-3 text-xs text-red-300">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-xs text-zinc-muted">Loading reviews...</p>
      ) : reviews.length === 0 ? (
        <div className="rounded-lg border border-border-subtle bg-obsidian-surface p-8 text-center text-xs text-zinc-muted">
          No customer reviews submitted yet.
        </div>
      ) : (
        <div className="space-y-3">
          {reviews.map((row) => (
            <div
              key={row.id}
              className="flex flex-col justify-between gap-4 rounded-lg border border-border-subtle bg-obsidian-surface p-5 sm:flex-row sm:items-start"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-champagne">{row.product.name}</span>
                  <span className="text-[10px] text-zinc-muted">·</span>
                  <div className="flex items-center gap-0.5 text-champagne">
                    {Array.from({ length: row.rating }).map((_, idx) => (
                      <Star key={idx} className="h-3 w-3 fill-champagne" />
                    ))}
                  </div>
                  {row.isVerified && (
                    <span className="rounded bg-emerald-950/60 px-2 py-0.5 text-[10px] text-emerald-300">
                      Verified
                    </span>
                  )}
                  <span
                    className={`rounded px-2 py-0.5 text-[10px] ${
                      row.isPublished
                        ? 'bg-emerald-950/50 text-emerald-300'
                        : 'bg-zinc-800 text-zinc-400'
                    }`}
                  >
                    {row.isPublished ? 'Published' : 'Hidden'}
                  </span>
                </div>
                <p className="text-sm font-medium text-pearl">{row.title || 'Untitled Review'}</p>
                <p className="text-xs text-zinc-muted">{row.body}</p>
                <p className="text-[11px] text-zinc-muted/80">
                  By {row.authorName} · {new Date(row.createdAt).toLocaleDateString()}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => void togglePublish(row)}
                  className="inline-flex items-center gap-1.5 rounded border border-border-subtle px-2.5 py-1.5 text-xs text-pearl hover:border-champagne"
                >
                  {row.isPublished ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  {row.isPublished ? 'Hide' : 'Publish'}
                </button>
                <button
                  type="button"
                  onClick={() => void toggleVerified(row)}
                  className="inline-flex items-center gap-1.5 rounded border border-border-subtle px-2.5 py-1.5 text-xs text-pearl hover:border-champagne"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {row.isVerified ? 'Unverify' : 'Verify'}
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(row.id)}
                  aria-label="Delete review"
                  className="rounded border border-red-900/50 p-1.5 text-red-400 hover:bg-red-950/40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
