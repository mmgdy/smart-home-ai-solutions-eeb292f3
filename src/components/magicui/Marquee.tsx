import React from 'react';
import { cn } from '@/lib/utils';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';
import { useInViewActive } from '@/hooks/useInViewActive';

export interface MarqueeProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
  reverse?: boolean;
  pauseOnHover?: boolean;
  children: React.ReactNode;
  repeat?: number;
}

/**
 * Magic UI Marquee adapted for AzkaSmart:
 * pauses offscreen via IntersectionObserver, pauses on hover,
 * isolates LTR track geometry in Arabic RTL, and renders static wrapped row under reduced-motion.
 */
export function Marquee({
  className,
  reverse = false,
  pauseOnHover = true,
  children,
  repeat = 2,
  ...props
}: MarqueeProps) {
  const { reducedMotion } = useMotionPreferences();
  const { ref, inView } = useInViewActive<HTMLDivElement>('60px', false);

  if (reducedMotion) {
    return (
      <div
        className={cn('flex flex-wrap items-center justify-center gap-3 py-2', className)}
        {...props}
      >
        {children}
      </div>
    );
  }

  return (
    <div
      ref={ref}
      dir="ltr"
      className={cn(
        'group flex overflow-hidden p-2 [--duration:36s] [--gap:0.75rem] [gap:var(--gap)]',
        className,
      )}
      {...props}
    >
      {Array.from({ length: repeat }).map((_, i) => (
        <div
          key={i}
          aria-hidden={i > 0}
          className={cn(
            'flex shrink-0 justify-around [gap:var(--gap)] animate-magic-marquee flex-row',
            pauseOnHover && 'group-hover:[animation-play-state:paused]',
            !inView && '[animation-play-state:paused]',
            reverse && '[animation-direction:reverse]',
          )}
        >
          {children}
        </div>
      ))}
    </div>
  );
}

export default Marquee;
