import { useEffect, useRef, useState, useEffectEvent } from "react";

export default function useDebounce<T>(value: T, delay = 300) {
  const [debounced, setDebounced] = useState<T>(value);
  const timerRef = useRef<number | null>(null);

  // stable fire callback, does not capture current effect deps
  const apply = useEffectEvent((v: T) => {
    setDebounced(v);
  });

  useEffect(() => {
    if (timerRef.current != null) clearTimeout(timerRef.current);

    timerRef.current = window.setTimeout(() => {
      apply(value);
      timerRef.current = null;
    }, delay);

    return () => {
      if (timerRef.current != null) clearTimeout(timerRef.current);
      timerRef.current = null;
    };
  }, [value, delay]); // does *not* need apply

  return debounced;
}
