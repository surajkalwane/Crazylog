import { useEffect, useRef, useState } from 'react';

interface AnimatedNumberProps {
  value: number;
  decimals?: number;
  duration?: number;
  locale?: boolean;
  suffix?: string;
}

/**
 * Smoothly counts between numeric values with tabular-nums, interruptible mid-flight,
 * and respects prefers-reduced-motion.
 */
export function AnimatedNumber({
  value,
  decimals = 0,
  duration = 360,
  locale = false,
  suffix = '',
}: AnimatedNumberProps) {
  const [displayValue, setDisplayValue] = useState(value);
  const currentRef = useRef(value);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || !Number.isFinite(value)) {
      currentRef.current = value;
      setDisplayValue(value);
      return;
    }

    const startValue = currentRef.current;
    const delta = value - startValue;
    if (Math.abs(delta) < 0.0001) {
      return;
    }

    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - t, 3);
      const next = startValue + delta * eased;
      currentRef.current = next;
      setDisplayValue(next);
      if (t < 1) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        currentRef.current = value;
        setDisplayValue(value);
      }
    };

    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, [value, duration]);

  const rounded =
    decimals > 0
      ? displayValue.toFixed(decimals)
      : locale
        ? Math.round(displayValue).toLocaleString()
        : String(Math.round(displayValue));

  return (
    <span className="tabular-nums">
      {rounded}
      {suffix}
    </span>
  );
}
