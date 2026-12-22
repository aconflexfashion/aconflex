import { Sparkles } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';

const AconflexAiDrawer = lazy(() => import('./AconflexAiDrawer'));

export function AconflexAiLauncher() {
  const [open, setOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);

  const handleOpen = () => {
    setHasOpened(true);
    setOpen(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        aria-label="Open ACONFLEX Fashion Assistant"
        className="fixed bottom-5 left-5 z-30 inline-flex items-center gap-2.5 border border-gold/60 bg-navy px-4 py-3 text-[11px] font-medium tracking-[0.16em] text-white uppercase shadow-xl transition-all duration-200 hover:-translate-y-0.5 hover:bg-obsidian focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
      >
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-gold" />
        </span>
        <Sparkles className="h-4 w-4 text-gold" />
        <span className="hidden sm:inline">ACONFLEX® Fashion Assistant</span>
      </button>

      {hasOpened && (
        <Suspense fallback={null}>
          <AconflexAiDrawer isOpen={open} onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </>
  );
}
