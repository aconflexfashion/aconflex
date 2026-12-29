import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface LuxuryButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'dark' | 'outline' | 'ghost';
  children: ReactNode;
}

export function LuxuryButton({
  variant = 'primary',
  className = '',
  children,
  ...props
}: LuxuryButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-2 px-7 py-3.5 text-[11px] font-medium tracking-[0.18em] uppercase transition-all duration-300 ease-out hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0';

  const variants = {
    primary:
      'bg-navy text-white border border-navy hover:bg-obsidian hover:border-gold hover:shadow-[0_10px_24px_-8px_rgba(16,29,53,0.45)]',
    dark: 'bg-obsidian text-white border border-obsidian hover:bg-navy hover:border-gold hover:shadow-[0_10px_24px_-8px_rgba(9,10,13,0.45)]',
    outline:
      'border border-navy text-navy bg-transparent hover:bg-navy hover:text-white hover:shadow-[0_8px_20px_-8px_rgba(16,29,53,0.35)]',
    ghost:
      'text-navy hover:text-gold underline-offset-4 hover:underline px-2 py-1 hover:translate-y-0',
  };

  return (
    <button className={`${base} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
}
