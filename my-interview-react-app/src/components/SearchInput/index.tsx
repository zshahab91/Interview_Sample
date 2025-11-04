import React, { useState, useTransition, useEffect, useOptimistic, useRef, useId, useCallback, useMemo } from 'react';
import useDebounce from '../../hooks/useDebounce';

// Small demo search component that uses useDebounce and useEffectEvent.
// Features:
// - Debounced input
// - Keeps previous results visible while searching (optimistic)
// - Cancels in-flight searches with AbortController
// - Basic keyboard navigation and ARIA ids

export const fakeSearch = async (q: string, signal?: AbortSignal) => {
  if (!q) return [] as string[];

  const data = ['apple', 'banana', 'orange', 'grape', 'pineapple', 'mango', 'pear', 'peach', 'apricot'];
  console.log('[fakeSearch] query=', q);
  return await new Promise<string[]>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      if (signal?.aborted) {
        console.log('[fakeSearch] aborted before resolve for query=', q);
        return reject(new DOMException('Aborted', 'AbortError'));
      }
      const result = data.filter((s) => s.toLowerCase().includes(q.toLowerCase()));
      console.log('[fakeSearch] resolving', result, 'for query=', q);
      resolve(result);
    }, 500);

    if (signal) {
      if (signal.aborted) {
        clearTimeout(timer);
        console.log('[fakeSearch] signal already aborted for query=', q);
        return reject(new DOMException('Aborted', 'AbortError'));
      }
      const onAbort = () => {
        clearTimeout(timer);
        console.log('[fakeSearch] onAbort for query=', q);
        reject(new DOMException('Aborted', 'AbortError'));
      };
      signal.addEventListener('abort', onAbort, { once: true });
    }
  });
};

const SearchInput: React.FC = () => {
  const [query, setQuery] = useState('');
  const debounced = useDebounce(query, 350);
  const [results, setResults] = useState<string[]>([]);

  // optimisticResults keeps the last successful results visible while a new search is pending
  const [optimisticResults, applyOptimistic] = useOptimistic(results, (_prev: string[], next: string[]) => next);
  const [isPending, startTransition] = useTransition();

  const controllerRef = useRef<AbortController | null>(null);
  const listboxRef = useRef<HTMLUListElement | null>(null);
  const id = useId();
  const inputId = `${id}-input`;
  const [activeIndex, setActiveIndex] = useState<number>(-1);

  // Keep a ref to optimisticResults to avoid adding it to effect deps (prevents loops)
  const optimisticRef = useRef(optimisticResults);
  useEffect(() => {
    optimisticRef.current = optimisticResults;
  }, [optimisticResults]);

  // Fetch effect: cancel previous requests, run search, and reconcile optimistic state.
  useEffect(() => {
    if (!debounced) {
      setResults([]);
      setActiveIndex(-1);
      // clear optimistic view
      startTransition(() => applyOptimistic([]));
      return;
    }

    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;

    (async () => {
      const prev = optimisticRef.current;
      try {
        const res = await fakeSearch(debounced, controller.signal);
        // reconcile results in a transition to keep UI responsive
        startTransition(() => {
          applyOptimistic(res);
          setResults(res);
          setActiveIndex(res.length > 0 ? 0 : -1);
        });
      } catch (err: any) {
        if (err?.name === 'AbortError') return; // ignore cancelled
        startTransition(() => {
          applyOptimistic(prev);
          setResults([]);
          setActiveIndex(-1);
        });
        console.error('search error', err);
      }
    })();

    return () => {
      controller.abort();
      if (controllerRef.current === controller) controllerRef.current = null;
    };
  }, [debounced, applyOptimistic, startTransition]);

  // memoize displayed results and provide stable handlers
  const pending = isPending;
  const displayed = useMemo(() => (pending ? optimisticResults : results), [pending, optimisticResults, results]);

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => Math.min(i + 1, displayed.length - 1));
        listboxRef.current?.querySelector('[data-active]')?.scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) => Math.max(i - 1, 0));
        listboxRef.current?.querySelector('[data-active]')?.scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'Enter') {
        if (activeIndex >= 0 && activeIndex < displayed.length) {
          setQuery(displayed[activeIndex]);
          setResults([displayed[activeIndex]]);
        }
      }
    },
    [displayed, activeIndex]
  );

  const onSelect = useCallback((value: string) => {
    setQuery(value);
    setResults([value]);
  }, []);

  return (
    <div style={{ maxWidth: 480, margin: '0.5rem 0' }}>
      <label htmlFor={inputId} style={{ display: 'block', marginBottom: 6 }}>
        Search
      </label>
      <input
        id={inputId}
        aria-controls={`${id}-listbox`}
        aria-expanded={displayed.length > 0}
        aria-activedescendant={activeIndex >= 0 ? `${id}-search-item-${activeIndex}` : undefined}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder="Type to search (debounced)"
        style={{ width: '100%', padding: '0.5rem', boxSizing: 'border-box' }}
      />

      <div style={{ marginTop: 8 }}>
        {pending ? <em>Searching…</em> : null}
        {(!pending && results.length === 0) ? (
          <span style={{ color: '#666' }}>No results</span>
        ) : (
          <ul id={`${id}-listbox`} role="listbox" ref={listboxRef} style={{ paddingLeft: 16, margin: 0 }}>
            {displayed.map((r, idx) => (
              <li
                id={`${id}-search-item-${idx}`}
                key={r}
                role="option"
                aria-selected={activeIndex === idx}
                data-active={activeIndex === idx ? 'true' : undefined}
                onMouseDown={() => onSelect(r)}
                style={{ padding: '6px 8px', cursor: 'pointer', background: activeIndex === idx ? 'rgba(78, 78, 80, 1)' : undefined }}
              >
                {r}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default SearchInput;
