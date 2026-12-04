import { useEffect, useRef, useState } from 'react';

/**
 * Tracks whether an element is intersecting the viewport so below-the-fold
 * animations pause automatically when scrolled offscreen.
 */
export function useInViewActive<T extends Element = HTMLDivElement>(
  rootMargin = '80px',
  initialActive = true,
) {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState<boolean>(initialActive);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setInView(entry.isIntersecting);
        }
      },
      { rootMargin, threshold: 0.01 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [rootMargin]);

  return { ref, inView };
}
