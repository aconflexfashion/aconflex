import { EmptyPanel } from '../components/ui/StateFeedback';

export default function ModulePlaceholderPage({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-pearl">{title}</h1>
        <p className="mt-1 text-xs text-zinc-muted">
          Database tables and shared types are established in Phase 1.
        </p>
      </div>
      <EmptyPanel title={`${title} Module Scheduled`} description={description} />
    </div>
  );
}
