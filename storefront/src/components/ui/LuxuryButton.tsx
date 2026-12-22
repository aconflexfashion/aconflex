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
    'inline-flex items-center justify-center gap-2 px-7 py-3.5 text-[11px] font-medium tracking-[0.18em] uppercase transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy disabled:opacity-50 disabled:cursor-not-allowed';

  const variants = {
    primary: 'bg-navy text-white hover:bg-obsidian border border-navy',
    dark: 'bg-obsidian text-white hover:bg-navy',
    outline: 'border border-navy text-navy hover:bg-navy hover:text-white',
    ghost: 'text-navy hover:text-gold underline-offset-4 hover:underline px-2 py-1',
  };

  return (
    <button className={`${base} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
}
