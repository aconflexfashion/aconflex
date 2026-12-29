import { useMemo } from 'react';

interface StarSpec {
  id: number;
  top: string;
  left: string;
  size: number;
  delay: string;
  duration: string;
  gold: boolean;
}

interface ShootingStarSpec {
  id: number;
  top: string;
  left: string;
  delay: string;
  duration: string;
  length: number;
}

const SHOOTING_STARS: ShootingStarSpec[] = [
  { id: 1, top: '8%', left: '78%', delay: '0.5s', duration: '4.2s', length: 140 },
  { id: 2, top: '18%', left: '45%', delay: '2.4s', duration: '4.8s', length: 110 },
  { id: 3, top: '5%', left: '92%', delay: '4.6s', duration: '3.9s', length: 160 },
  { id: 4, top: '34%', left: '85%', delay: '6.8s', duration: '4.5s', length: 125 },
  { id: 5, top: '12%', left: '62%', delay: '9.1s', duration: '4.1s', length: 135 },
  { id: 6, top: '46%', left: '95%', delay: '11.3s', duration: '4.6s', length: 120 },
];

export function SpaceBackground() {
  const stars = useMemo<StarSpec[]>(() => {
    const list: StarSpec[] = [];
    for (let i = 0; i < 80; i++) {
      // Deterministic pseudo-random distribution so stars never jump on re-render
      const seed1 = ((i * 73 + 19) % 97) / 97;
      const seed2 = ((i * 41 + 31) % 89) / 89;
      const seed3 = ((i * 59 + 7) % 53) / 53;
      list.push({
        id: i,
        top: `${(seed1 * 96 + 2).toFixed(2)}%`,
        left: `${(seed2 * 96 + 2).toFixed(2)}%`,
        size: i % 9 === 0 ? 2.5 : i % 3 === 0 ? 1.8 : 1.2,
        delay: `${(seed3 * 5).toFixed(2)}s`,
        duration: `${(2.8 + seed1 * 3.2).toFixed(2)}s`,
        gold: i % 7 === 0,
      });
    }
    return list;
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#04060D]"
    >
      {/* Deep cosmic midnight nebula gradients */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 80% 55% at 20% 15%, rgba(22, 42, 86, 0.42), transparent 70%), radial-gradient(ellipse 70% 50% at 85% 75%, rgba(16, 29, 53, 0.52), transparent 70%), radial-gradient(circle at 60% 30%, rgba(197, 164, 93, 0.06), transparent 55%)',
        }}
      />

      {/* Subtle 3D cosmic perspective horizon grid */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[45vh] opacity-25"
        style={{
          perspective: '700px',
          overflow: 'hidden',
        }}
      >
        <div
          className="h-full w-full"
          style={{
            transform: 'rotateX(72deg) scale(1.6)',
            transformOrigin: 'center bottom',
            backgroundImage:
              'linear-gradient(to right, rgba(197, 164, 93, 0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(197, 164, 93, 0.14) 1px, transparent 1px)',
            backgroundSize: '64px 64px',
            maskImage: 'linear-gradient(to top, rgba(0,0,0,0.85), transparent 85%)',
            WebkitMaskImage: 'linear-gradient(to top, rgba(0,0,0,0.85), transparent 85%)',
          }}
        />
      </div>

      {/* Twinkling starfield */}
      {stars.map((star) => (
        <span
          key={star.id}
          className="space-star absolute rounded-full"
          style={{
            top: star.top,
            left: star.left,
            width: `${star.size}px`,
            height: `${star.size}px`,
            backgroundColor: star.gold ? '#E6C87A' : '#FFFFFF',
            boxShadow: star.gold
              ? '0 0 6px rgba(197, 164, 93, 0.7)'
              : '0 0 4px rgba(255, 255, 255, 0.65)',
            animationDelay: star.delay,
            animationDuration: star.duration,
          }}
        />
      ))}

      {/* Falling diagonal shooting stars */}
      {SHOOTING_STARS.map((s) => (
        <span
          key={s.id}
          className="shooting-star absolute"
          style={{
            top: s.top,
            left: s.left,
            width: `${s.length}px`,
            animationDelay: s.delay,
            animationDuration: s.duration,
          }}
        />
      ))}
    </div>
  );
}
