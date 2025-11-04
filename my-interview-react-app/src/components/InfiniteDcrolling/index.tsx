import React, { useEffect, useRef, useState, useCallback, useTransition } from 'react';

// Simple, reusable infinite-scrolling list component.
// Fetches paginated data from a provided `fetchPage` function and appends items.
// Usage: <InfiniteDcrolling /> — uses jsonplaceholder posts as example data.

type Item = {
  id: number;
  title: string;
  body?: string;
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
    try {
      const pageItems = await fetchPage(nextPage);
      startTransition(() => {
        setItems((prev) => [...prev, ...pageItems]);
        setPage(nextPage);
        // jsonplaceholder returns empty array when no more pages
        if (pageItems.length < PAGE_SIZE) setHasMore(false);
      });
    } catch (err: any) {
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
        {items.map((it) => (
          <li key={it.id} style={{ borderBottom: '1px solid #eee', padding: '0.75rem 0' }}>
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
