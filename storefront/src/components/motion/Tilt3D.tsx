import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';
import { useRef, type MouseEvent, type ReactNode } from 'react';

interface Tilt3DProps {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
  scaleOnHover?: number;
  glare?: boolean;
  float?: boolean;
}

/**
 * GPU-accelerated 3D perspective tilt container with spring physics and optional specular glare.
 */
export function Tilt3D({
  children,
  className = '',
  maxTilt = 9,
  scaleOnHover = 1.02,
  glare = true,
  float = false,
}: Tilt3DProps) {
  const prefersReducedMotion = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);

  const mouseX = useMotionValue(0.5);
  const mouseY = useMotionValue(0.5);
  const isHovered = useMotionValue(0);

  const springCfg = { stiffness: 220, damping: 22, mass: 0.6 };
  const smoothX = useSpring(mouseX, springCfg);
  const smoothY = useSpring(mouseY, springCfg);
  const smoothHover = useSpring(isHovered, { stiffness: 260, damping: 26 });

  const rotateX = useTransform(smoothY, [0, 1], [maxTilt, -maxTilt]);
  const rotateY = useTransform(smoothX, [0, 1], [-maxTilt, maxTilt]);
  const scale = useTransform(smoothHover, [0, 1], [1, scaleOnHover]);

  const glareX = useTransform(smoothX, [0, 1], ['0%', '100%']);
  const glareY = useTransform(smoothY, [0, 1], ['0%', '100%']);
  const glareBg = useMotionTemplate`radial-gradient(circle at ${glareX} ${glareY}, rgba(197, 164, 93, 0.22), rgba(255, 255, 255, 0.08) 38%, transparent 72%)`;

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    mouseX.set(Math.max(0, Math.min(1, px)));
    mouseY.set(Math.max(0, Math.min(1, py)));
  };

  const handleMouseEnter = () => {
    if (prefersReducedMotion) return;
    isHovered.set(1);
  };

  const handleMouseLeave = () => {
    mouseX.set(0.5);
    mouseY.set(0.5);
    isHovered.set(0);
  };

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div style={{ perspective: '1100px' }} className={className}>
      <motion.div
        ref={ref}
        onMouseMove={handleMouseMove}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        style={{
          rotateX,
          rotateY,
          scale,
          transformStyle: 'preserve-3d',
          willChange: 'transform',
        }}
        animate={
          float
            ? {
                y: [0, -6, 0],
              }
            : undefined
        }
        transition={
          float
            ? {
                duration: 5.5,
                repeat: Infinity,
                ease: 'easeInOut',
              }
            : undefined
        }
        className="relative h-full w-full"
      >
        {children}

        {glare && (
          <motion.div
            aria-hidden="true"
            style={{
              background: glareBg,
              opacity: smoothHover,
              transform: 'translateZ(1px)',
            }}
            className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-200"
          />
        )}
      </motion.div>
    </div>
  );
}
