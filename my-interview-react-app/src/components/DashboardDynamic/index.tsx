"use client";

import React, {
    useState,
    useEffect,
    useRef,
    memo,
    useCallback,
    useTransition,
    useOptimistic,
    Suspense,
} from "react";

/* -------------------------
   Simple fetch/cache utility
   - cache maps key -> { status: "pending"|"resolved"|"rejected", promise, data, err }
   - fetchWithCache(key, fetcher, { signal }) returns promise
   - If cached resolved data exists, returns Promise.resolve(data)
   - If pending exists, returns the pending promise
   - If aborted, the promise will reject with an AbortError
   ------------------------- */

const resourceCache = new Map();

function makeKey(endpoint, filter) {
    // keep deterministic key
    return `${endpoint}|${JSON.stringify(filter ?? {})}`;
}

async function fetchWithCache(endpoint, filter, { signal } = {}) {
    const key = makeKey(endpoint, filter);

    const cached = resourceCache.get(key);
    if (cached) {
        if (cached.status === "resolved") return cached.data;
        if (cached.status === "pending") return cached.promise;
        if (cached.status === "rejected") {
            // optional: reattempt fetch if previously failed
        }
    }

    // create fetch promise
    const promise = (async () => {
        // Handle both relative and absolute URLs
        const url = endpoint.startsWith('http') 
            ? new URL(endpoint) 
            : new URL(endpoint, window.location.origin);
        
        // put filter params on query string (example) - only add non-empty values
        Object.entries(filter ?? {}).forEach(([k, v]) => {
            if (v !== undefined && v !== null && v !== '') {
                url.searchParams.set(k, String(v));
            }
        });

        const res = await fetch(url.toString(), { signal });
        if (!res.ok) {
            const err = new Error(`Fetch error ${res.status}`);
            err.status = res.status;
            throw err;
        }
        const data = await res.json();
        // store resolved data in cache
        resourceCache.set(key, { status: "resolved", promise: Promise.resolve(data), data });
        return data;
    })();

    // set pending in cache
    resourceCache.set(key, { status: "pending", promise });

    // forward cleanup: if aborted, remove pending entry so subsequent calls can refetch
    promise.catch((err) => {
        // if aborted, remove cache entry
        if (err && err.name === "AbortError") {
            const current = resourceCache.get(key);
            if (current && current.status === "pending") resourceCache.delete(key);
            // Don't re-throw AbortError - it's expected behavior
            return;
        } else {
            // store rejection so we don't keep re-requesting repeatedly (optional)
            resourceCache.set(key, { status: "rejected", promise, err: err });
            throw err;
        }
    });

    return promise;
}

/* -------------------------
   Memoized list rendering for widget
   ------------------------- */
const WidgetContent = memo(function WidgetContent({ data }) {
    // render whatever structure the widget expects
    return (
        <div>
            {/* example: list of items */}
            <ul>
                {Array.isArray(data) ? (
                    data.map((item) => <li key={item.id ?? item.name}>{item.name ?? JSON.stringify(item)}</li>)
                ) : (
                    <li>{JSON.stringify(data)}</li>
                )}
            </ul>
        </div>
    );
});

/* -------------------------
   Widget component
   Props:
     - id: unique id
     - endpoint: string url (could be relative)
     - filter: object, e.g. { from: "...", to: "..." }
     - fallback: UI during initial load
   Behavior:
     - If widget has previous data (optimistic state) -> render it immediately
     - Trigger fetch on mount and whenever filter changes; do not block UI
     - If widget has no prior data -> throw pending promise to let Suspense show fallback
     - Update optimistic state inside startTransition to avoid the "outside transition" error
   ------------------------- */

function Widget({ id, endpoint, filter, fallback = <div>{`Loading widget ${id}...`}</div> }) {
    // local transition for safe optimistic updates
    const [isPendingLocal, startTransitionLocal] = useTransition();

    // optimistic state stores "last known good" data
    const [optimisticData, updateOptimistic] = useOptimistic(null, (state, newState) => newState);

    // resourcePromise is used only during "initial load" when optimisticData === null
    const [resourcePromise, setResourcePromise] = useState(null);

    // keep track of controller to abort inflight fetch on next filter change or unmount
    const controllerRef = useRef<AbortController | null>(null);

    const key = makeKey(endpoint, filter);

    useEffect(() => {
        // abort previous
        if (controllerRef.current) {
            try {
                controllerRef.current.abort();
            } catch (error) {
                // Ignore abort errors during cleanup
                console.debug('Abort error during cleanup:', error);
            }
        }

        // If filter is empty-ish and we want to skip fetch, you can handle that here
        controllerRef.current = new AbortController();
        const signal = controllerRef.current.signal;

        // Get cached or pending promise (fetchWithCache handles caching)
        const p = fetchWithCache(endpoint, filter, { signal })
            .then((data) => {
                // update optimistic state in a transition for concurrency safety
                startTransitionLocal(() => {
                    updateOptimistic(data);
                });
                return data;
            })
            .catch((err) => {
                // ignore aborts; for real use you might set local error state
                if (err.name === "AbortError") {
                    // Don't re-throw abort errors, just return null silently
                    return null;
                }
                // non-abort error: you may set error state or keep previous data
                console.error(`Widget ${id} fetch error:`, err);
                throw err; // Re-throw non-abort errors
            });

        // If we have no optimistic data yet, set resourcePromise so component can suspend
        if (optimisticData == null) {
            setResourcePromise(p);
        } else {
            // keep resourcePromise null so we don't throw and block; render optimisticData
            setResourcePromise(null);
        }

        return () => {
            // cleanup: abort current fetch
            if (controllerRef.current) {
                try {
                    controllerRef.current.abort();
                } catch (error) {
                    // Ignore abort errors during cleanup
                    console.debug('Abort error during cleanup:', error);
                }
                controllerRef.current = null;
            }
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]); // key changes when endpoint or filter changes

    // If there's a resourcePromise and we have no optimistic data -> initial load, suspend
    if (optimisticData == null && resourcePromise) {
        // Throwing the promise will let the parent Suspense fallback show
        throw resourcePromise;
    }

    // Always render optimisticData (may be previous or newly fetched)
    const dataToRender = optimisticData ?? [];

    return (
        <div style={{ border: "1px solid #ccc", padding: 12, margin: 8, minWidth: 200 }}>
            <h4>Widget {id}</h4>
            {isPendingLocal && <div style={{ fontSize: 12 }}>Updating…</div>}
            <WidgetContent data={dataToRender} />
        </div>
    );
}

/* -------------------------
   Dashboard: manages filters and renders many widgets.
   - Changing filters uses startTransition (from parent) to keep UI responsive
   - Widgets will do independent fetches in parallel when filter changes
   ------------------------- */

export default function DashboardDynamic() {
    // example filter: date range
    const [filter, setFilter] = useState({ q: "" });
    const [isPending, startTransition] = useTransition();

    // Example list of widget endpoints (could be different per widget)
    const widgets = [
        { id: "users", endpoint: "https://jsonplaceholder.typicode.com/users" },
        { id: "posts", endpoint: "https://jsonplaceholder.typicode.com/posts" },
        { id: "todos", endpoint: "https://jsonplaceholder.typicode.com/todos" },
    ];

    const updateFilter = useCallback((newFilter) => {
        // keep UI responsive while all widgets begin refetching
        startTransition(() => {
            setFilter((prev) => ({ ...prev, ...newFilter }));
        });
    }, [startTransition]);

    return (
        <div>
            <div style={{ marginBottom: 12 }}>
                <label>
                    Query:
                    <input
                        type="text"
                        defaultValue={filter.q}
                        onBlur={(e) => updateFilter({ q: e.target.value })}
                        style={{ marginLeft: 8 }}
                        placeholder="type and blur to apply"
                    />
                </label>
                {isPending && <span style={{ marginLeft: 12 }}>Refreshing widgets…</span>}
            </div>

            <div style={{ display: "flex", flexWrap: "wrap" }}>
                {widgets.map((w) => (
                    <Suspense key={w.id} fallback={<div style={{ minWidth: 200, margin: 8 }}>{`Loading widget ${w.id}...`}</div>}>
                        <Widget id={w.id} endpoint={w.endpoint} filter={filter} />
                    </Suspense>
                ))}
            </div>
        </div>
    );
}
