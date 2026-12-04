import { useCallback, useRef } from 'react';
import type { AnimatedIconHandle } from './types';

/**
 * Triggers an Its Hover icon's imperative animation on hover, keyboard focus,
 * or mobile tap without relying on hover-only CSS states.
 */
export function useAnimatedIconTrigger() {
  const iconRef = useRef<AnimatedIconHandle>(null);

  const onMouseEnter = useCallback(() => {
    iconRef.current?.startAnimation();
  }, []);

  const onMouseLeave = useCallback(() => {
    iconRef.current?.stopAnimation();
  }, []);

  const onFocus = useCallback(() => {
    iconRef.current?.startAnimation();
  }, []);

  const onBlur = useCallback(() => {
    iconRef.current?.stopAnimation();
  }, []);

  const onPointerDown = useCallback(() => {
    iconRef.current?.startAnimation();
  }, []);

  return {
    iconRef,
    triggerProps: {
      onMouseEnter,
      onMouseLeave,
      onFocus,
      onBlur,
      onPointerDown,
    },
  };
}
