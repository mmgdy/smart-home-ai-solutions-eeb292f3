import React from 'react';
import { cn } from '@/lib/utils';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';
import { useInViewActive } from '@/hooks/useInViewActive';

export interface ShimmerButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
}

/**
 * Magic UI ShimmerButton adapted to AzkaSmart teal-to-cyan gradient tokens,
 * WCAG AAA text contrast (#050A12), 48px mobile tap target, offscreen pause,
 * and full prefers-reduced-motion static fallback.
 */
export const ShimmerButton = React.forwardRef<HTMLButtonElement, ShimmerButtonProps>(
  ({ children, className, type = 'button', ...props }, forwardedRef) => {
    const { reducedMotion } = useMotionPreferences();
    const { ref: inViewRef, inView } = useInViewActive<HTMLButtonElement>('40px', true);

    const setRef = (node: HTMLButtonElement | null) => {
      inViewRef.current = node;
      if (typeof forwardedRef === 'function') {
        forwardedRef(node);
      } else if (forwardedRef) {
        forwardedRef.current = node;
      }
    };

    return (
      <button
        ref={setRef}
        type={type}
        className={cn(
          'group relative inline-flex min-h-[48px] items-center justify-center gap-2 overflow-hidden rounded-full px-6 sm:px-8 py-3 text-sm sm:text-base font-semibold',
          'bg-gradient-to-r from-[#14B8A6] via-[#06B6D4] to-[#2DD4BF] text-[#050A12]',
          'border border-teal-200/45 shadow-[0_10px_35px_-10px_rgba(45,212,191,0.65)]',
          'hover:shadow-[0_14px_45px_-10px_rgba(6,182,212,0.85)] active:scale-[0.985] transition-all duration-200',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
          'disabled:pointer-events-none disabled:opacity-50',
          className,
        )}
        {...props}
      >
        {!reducedMotion && inView && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/45 to-transparent animate-magic-shimmer"
          />
        )}
        <span className="relative z-10 inline-flex items-center justify-center gap-2">
          {children}
        </span>
      </button>
    );
  },
);

ShimmerButton.displayName = 'ShimmerButton';

export default ShimmerButton;
