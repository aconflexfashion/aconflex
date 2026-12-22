import { AlertCircle, PackageOpen } from 'lucide-react';
import { LuxuryButton } from './LuxuryButton';

export function LoadingState({ label = 'Curating pieces...' }: { label?: string }) {
  return (
    <div
      className="flex min-h-[240px] flex-col items-center justify-center gap-4 py-12"
      role="status"
      aria-live="polite"
    >
      <div className="h-8 w-8 animate-spin rounded-full border border-stone border-t-obsidian" />
      <p className="text-xs uppercase tracking-[0.2em] text-espresso">{label}</p>
    </div>
  );
}

export function EmptyState({
  title = 'No pieces available',
  description = 'This seasonal selection is currently being curated by our atelier.',
  actionLabel,
  onAction,
}: {
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex min-h-[260px] flex-col items-center justify-center border border-stone bg-alabaster/50 px-6 py-14 text-center">
      <PackageOpen className="mb-4 h-7 w-7 stroke-[1.25] text-espresso" />
      <h3 className="font-serif text-2xl font-normal text-obsidian">{title}</h3>
      <p className="mt-2 max-w-md text-sm text-espresso">{description}</p>
      {actionLabel && onAction && (
        <div className="mt-6">
          <LuxuryButton variant="outline" onClick={onAction}>
            {actionLabel}
          </LuxuryButton>
        </div>
      )}
    </div>
  );
}

export function ErrorState({
  title = 'Unable to load selection',
  message = 'Please refresh the page or try again in a moment.',
  onRetry,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div
      className="flex min-h-[240px] flex-col items-center justify-center border border-stone bg-alabaster px-6 py-12 text-center"
      role="alert"
    >
      <AlertCircle className="mb-3 h-6 w-6 stroke-[1.5] text-bronze" />
      <h3 className="font-serif text-xl text-obsidian">{title}</h3>
      <p className="mt-2 max-w-md text-sm text-espresso">{message}</p>
      {onRetry && (
        <div className="mt-5">
          <LuxuryButton variant="outline" onClick={onRetry}>
            Try Again
          </LuxuryButton>
        </div>
      )}
    </div>
  );
}
