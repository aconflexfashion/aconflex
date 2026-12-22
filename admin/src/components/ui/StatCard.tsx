import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string;
  delta?: string;
  icon: LucideIcon;
}

export function StatCard({ label, value, delta, icon: Icon }: StatCardProps) {
  return (
    <div className="rounded-lg border border-border-subtle bg-obsidian-surface p-5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium tracking-wider text-zinc-muted uppercase">
          {label}
        </span>
        <Icon className="h-4 w-4 text-champagne" />
      </div>
      <p className="mt-3 text-2xl font-semibold tracking-tight text-pearl">{value}</p>
      {delta && <p className="mt-1.5 text-xs text-zinc-muted">{delta}</p>}
    </div>
  );
}
