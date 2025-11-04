import React, { useEffect, useRef, useState, useCallback, useTransition, useOptimistic } from 'react';

// Simple, reusable infinite-scrolling list component.
// Fetches paginated data from a provided `fetchPage` function and appends items.
// Usage: <InfiniteDcrolling /> — uses jsonplaceholder posts as example data.

type Item = {
  id: number;
  title: string;
  body?: string;
  // marker for optimistic placeholders
  placeholder?: boolean;
};

const PAGE_SIZE = 10;

async function fetchPage(page: number, pageSize = PAGE_SIZE): Promise<Item[]> {
  // Example: jsonplaceholder provides 100 posts; use _page/_limit for pagination
  const res = await fetch(`https://jsonplaceholder.typicode.com/posts?_page=${page}&_limit=${pageSize}`);
  if (!res.ok) throw new Error(`Network error: ${res.status}`);
  const data = await res.json();
  // Map to Item shape
  return data.map((d: any) => ({ id: d.id, title: d.title, body: d.body }));
}

const InfiniteScrolling: React.FC = () => {
  const [items, setItems] = useState<Item[]>([]);
  // optimistic view of items: we keep canonical `items` and an optimistic overlay
  //   _prev, next => next → the reducer simply replaces the previous state with the next state.
  // _prev is the previous optimistic state (ignored here).
  // next is the new items we want to optimistically render.
  const [optimisticItems, applyOptimistic] = useOptimistic(items, (_prev: Item[], next: Item[]) => next);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const loadingRef = useRef<HTMLDivElement | null>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const fetchingRef = useRef(false);

  const loadPage = useCallback(async (nextPage: number) => {
    if (fetchingRef.current) return;
    fetchingRef.current = true;
    setError(null);
    // insert optimistic placeholders immediately so UI feels snappy
    const placeholders: Item[] = Array.from({ length: PAGE_SIZE }).map((_, i) => ({
      id: -(nextPage * 1000 + i),
      title: 'Loading…',
      body: '',
      placeholder: true,
    }));

    // insert optimistic placeholders inside a transition to satisfy React's optimistic update rules
    startTransition(() => {
      applyOptimistic([...optimisticItems, ...placeholders]);
    });

    try {
      const pageItems = await fetchPage(nextPage);
      startTransition(() => {
        // update canonical items
        setItems((prev) => {
          const withoutPlaceholders = prev.filter((x) => !x.placeholder);
          return [...withoutPlaceholders, ...pageItems];
        });
        setPage(nextPage);
        if (pageItems.length < PAGE_SIZE) setHasMore(false);
        // reconcile optimistic view: remove placeholders and append real items
        applyOptimistic([
          ...optimisticItems.filter((x) => !x.placeholder),
          ...pageItems,
        ]);
      });
    } catch (err: any) {
      // roll back optimistic placeholders inside a transition
      startTransition(() => {
        applyOptimistic(optimisticItems.filter((x) => !x.placeholder));
      });
      setError(err?.message ?? 'Unknown error');
    } finally {
      fetchingRef.current = false;
    }
  }, []);

  // Initial load
  useEffect(() => {
    loadPage(1);
  }, [loadPage]);

  // IntersectionObserver to load next page when sentinel visible
  useEffect(() => {
    if (!loadingRef.current) return;

    observerRef.current = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && hasMore && !fetchingRef.current) {
          loadPage(page + 1);
        }
      });
    }, { root: null, rootMargin: '200px', threshold: 0.1 });

    observerRef.current.observe(loadingRef.current);

    return () => {
      observerRef.current?.disconnect();
      observerRef.current = null;
    };
  }, [loadingRef, page, hasMore, loadPage]);

  const retry = () => {
    setError(null);
    loadPage(page + (items.length === 0 ? 0 : 1));
  };

  return (
    <div style={{ maxWidth: 700, margin: '0 auto', padding: '1rem' }}>
      <h3>Infinite Scrolling List</h3>
      <p style={{ color: '#666' }}>Demo using jsonplaceholder.typicode.com/posts (paginated)</p>

      <ul style={{ listStyle: 'none', padding: 0 }}>
        {optimisticItems.map((it) => (
          <li
            key={it.id}
            style={{ borderBottom: '1px solid #eee', padding: '0.75rem 0', opacity: it.placeholder ? 0.6 : 1 }}
          >
            <strong style={{ display: 'block' }}>{it.title}</strong>
            {it.body && <small style={{ color: '#444' }}>{it.body}</small>}
          </li>
        ))}
      </ul>

      {error && (
        <div style={{ color: 'red', marginTop: 12 }}>
          <div>Error loading items: {error}</div>
          <button onClick={retry} style={{ marginTop: 8 }}>Retry</button>
        </div>
      )}

      <div ref={loadingRef} style={{ padding: '1rem 0', textAlign: 'center', color: '#666' }}>
        {isPending || fetchingRef.current ? 'Loading…' : hasMore ? 'Scroll to load more' : 'No more items'}
      </div>
    </div>
  );
};

export default InfiniteScrolling;
