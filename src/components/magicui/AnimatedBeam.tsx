import { useEffect, useId, useState, type RefObject } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';

export interface AnimatedBeamProps {
  className?: string;
  containerRef: RefObject<HTMLElement | null>;
  fromRef: RefObject<HTMLElement | null>;
  toRef: RefObject<HTMLElement | null>;
  curvature?: number;
  reverse?: boolean;
  duration?: number;
  delay?: number;
  pathColor?: string;
  pathWidth?: number;
  pathOpacity?: number;
  gradientStartColor?: string;
  gradientStopColor?: string;
  active?: boolean;
}

/**
 * Magic UI AnimatedBeam adapted for AzkaSmart with ResizeObserver geometry,
 * offscreen pause (`active`), and static fallback for prefers-reduced-motion.
 */
export function AnimatedBeam({
  className,
  containerRef,
  fromRef,
  toRef,
  curvature = 0,
  reverse = false,
  duration = 3.8,
  delay = 0,
  pathColor = 'rgba(148, 163, 184, 0.25)',
  pathWidth = 2,
  pathOpacity = 0.35,
  gradientStartColor = '#2DD4BF',
  gradientStopColor = '#38BDF8',
  active = true,
}: AnimatedBeamProps) {
  const id = useId();
  const { reducedMotion } = useMotionPreferences();
  const [pathD, setPathD] = useState('');
  const [svgDimensions, setSvgDimensions] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const updatePath = () => {
      const container = containerRef.current;
      const fromEl = fromRef.current;
      const toEl = toRef.current;
      if (!container || !fromEl || !toEl) return;

      const containerRect = container.getBoundingClientRect();
      const rectA = fromEl.getBoundingClientRect();
      const rectB = toEl.getBoundingClientRect();

      const width = containerRect.width;
      const height = containerRect.height;
      setSvgDimensions({ width, height });

      const startX = rectA.left - containerRect.left + rectA.width / 2;
      const startY = rectA.top - containerRect.top + rectA.height / 2;
      const endX = rectB.left - containerRect.left + rectB.width / 2;
      const endY = rectB.top - containerRect.top + rectB.height / 2;
      const controlY = startY - curvature;
      setPathD(`M ${startX},${startY} Q ${(startX + endX) / 2},${controlY} ${endX},${endY}`);
    };

    const observer = new ResizeObserver(updatePath);
    if (containerRef.current) observer.observe(containerRef.current);
    updatePath();
    window.addEventListener('resize', updatePath);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updatePath);
    };
  }, [containerRef, fromRef, toRef, curvature]);

  if (!pathD || svgDimensions.width === 0) return null;

  return (
    <svg
      fill="none"
      width={svgDimensions.width}
      height={svgDimensions.height}
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn('pointer-events-none absolute left-0 top-0 transform-gpu stroke-2', className)}
      viewBox={`0 0 ${svgDimensions.width} ${svgDimensions.height}`}
    >
      <path
        d={pathD}
        stroke={pathColor}
        strokeWidth={pathWidth}
        strokeOpacity={pathOpacity}
        strokeLinecap="round"
      />
      {reducedMotion ? (
        <path
          d={pathD}
          stroke={`url(#${id})`}
          strokeWidth={pathWidth}
          strokeOpacity={0.75}
          strokeLinecap="round"
        />
      ) : (
        <path
          d={pathD}
          stroke={`url(#${id})`}
          strokeWidth={pathWidth}
          strokeOpacity="1"
          strokeLinecap="round"
        />
      )}
      <defs>
        {reducedMotion || !active ? (
          <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0%" x2="100%" y1="0%" y2="0%">
            <stop offset="0%" stopColor={gradientStartColor} stopOpacity="0.45" />
            <stop offset="50%" stopColor={gradientStopColor} stopOpacity="0.85" />
            <stop offset="100%" stopColor={gradientStartColor} stopOpacity="0.45" />
          </linearGradient>
        ) : (
          <motion.linearGradient
            id={id}
            gradientUnits="userSpaceOnUse"
            initial={{
              x1: reverse ? '90%' : '10%',
              x2: reverse ? '100%' : '0%',
              y1: '0%',
              y2: '0%',
            }}
            animate={{
              x1: reverse ? ['90%', '-10%'] : ['10%', '110%'],
              x2: reverse ? ['100%', '0%'] : ['0%', '100%'],
              y1: ['0%', '0%'],
              y2: ['0%', '0%'],
            }}
            transition={{
              delay,
              duration,
              ease: [0.16, 1, 0.3, 1],
              repeat: Infinity,
              repeatDelay: 0.4,
            }}
          >
            <stop stopColor={gradientStartColor} stopOpacity="0" />
            <stop stopColor={gradientStartColor} />
            <stop offset="32.5%" stopColor={gradientStopColor} />
            <stop offset="100%" stopColor={gradientStopColor} stopOpacity="0" />
          </motion.linearGradient>
        )}
      </defs>
    </svg>
  );
}
