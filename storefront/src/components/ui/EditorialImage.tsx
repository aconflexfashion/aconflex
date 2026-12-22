import { useState } from 'react';

interface EditorialImageProps {
  src: string | null | undefined;
  alt: string;
  fallbackLabel?: string;
  className?: string;
  priority?: boolean;
}

export function EditorialImage({
  src,
  alt,
  fallbackLabel = 'ACONFLEX',
  className = '',
  priority = false,
}: EditorialImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-alabaster to-stone/70 p-6 text-center ${className}`}
      >
        <span className="font-serif text-lg tracking-[0.2em] text-obsidian/70 uppercase">
          ACONFLEX
        </span>
        <span className="mt-2 text-[10px] tracking-[0.18em] text-espresso/75 uppercase">
          {fallbackLabel}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
