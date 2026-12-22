import { AlertTriangle, Inbox } from 'lucide-react';

export function LoadingPanel({ label = 'Loading console...' }: { label?: string }) {
  return (
    <div
      className="flex min-h-[240px] flex-col items-center justify-center gap-3 rounded-lg border border-border-subtle bg-obsidian-surface p-8"
      role="status"
      aria-live="polite"
    >
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-border-subtle border-t-champagne" />
      <p className="text-xs tracking-wider text-zinc-muted uppercase">{label}</p>
    </div>
  );
}

export function EmptyPanel({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="flex min-h-[240px] flex-col items-center justify-center rounded-lg border border-border-subtle bg-obsidian-surface p-8 text-center">
      <Inbox className="mb-3 h-6 w-6 text-zinc-muted" />
      <h3 className="text-sm font-medium text-pearl">{title}</h3>
      <p className="mt-1.5 max-w-md text-xs leading-relaxed text-zinc-muted">{description}</p>
    </div>
  );
}

export function ErrorPanel({
  title = 'Connection Issue',
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      className="flex min-h-[200px] flex-col items-center justify-center rounded-lg border border-red-900/50 bg-obsidian-surface p-8 text-center"
      role="alert"
    >
      <AlertTriangle className="mb-3 h-6 w-6 text-amber-400" />
      <h3 className="text-sm font-medium text-pearl">{title}</h3>
      <p className="mt-1.5 max-w-md text-xs text-zinc-muted">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 rounded-md border border-border-subtle bg-obsidian-elevated px-4 py-2 text-xs text-pearl hover:border-champagne"
        >
          Retry
        </button>
      )}
    </div>
  );
}
