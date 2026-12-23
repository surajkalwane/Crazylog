import { useCallback, useState } from 'react';

interface MagneticOffset {
  x: number;
  y: number;
}

/**
 * Subtle desktop-only magnetic hover offset (max ±8px) that leans toward cursor
 * and springs back cleanly on pointerleave. Respects reduced motion & touch devices.
 */
export function useMagnetic(maxOffset = 8) {
  const [offset, setOffset] = useState<MagneticOffset>({ x: 0, y: 0 });

  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (e.pointerType !== 'mouse') return;
      if (
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        return;
      }
      const rect = e.currentTarget.getBoundingClientRect();
      const relX = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      const relY = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
      setOffset({
        x: Math.max(-maxOffset, Math.min(maxOffset, relX * maxOffset)),
        y: Math.max(-maxOffset, Math.min(maxOffset, relY * maxOffset)),
      });
    },
    [maxOffset]
  );

  const onPointerLeave = useCallback(() => {
    setOffset({ x: 0, y: 0 });
  }, []);

  const magneticStyle: React.CSSProperties = {
    transform:
      offset.x === 0 && offset.y === 0
        ? undefined
        : `translate3d(${offset.x.toFixed(1)}px, ${offset.y.toFixed(1)}px, 0)`,
    transition:
      offset.x === 0 && offset.y === 0
        ? 'transform 260ms cubic-bezier(0.34, 1.56, 0.64, 1)'
        : 'transform 110ms ease-out',
  };

  return { onPointerMove, onPointerLeave, magneticStyle };
}
