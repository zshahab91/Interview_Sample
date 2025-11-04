import React, { useState, useRef, useCallback, useOptimistic, startTransition } from "react";


type Item = { id: number; text: string };

const initialItems: Item[] = [
    { id: 1, text: "Item A" },
    { id: 2, text: "Item B" },
    { id: 3, text: "Item C" },
    { id: 4, text: "Item D" },
];
export default function DragDrop() {
    const [_items, setItems] = useState<Item[]>(initialItems);
    const draggingIndex = useRef<number | null>(null);
    // initialize optimistic state from the canonical `_items` so they start in sync
    const [optimisticItems, applyOptimistic] = useOptimistic<Item[], Item[]>(
        _items,
        (_prev, next) => next
    );

    const onDragStart = useCallback((e: React.DragEvent, index: number) => {
        draggingIndex.current = index;
        e.dataTransfer.effectAllowed = "move";
        // set a payload so some browsers show dragging
        e.dataTransfer.setData("text/plain", String(index));
    }, []);

    const onDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault(); // allow drop
        e.dataTransfer.dropEffect = "move";
    }, []);

    const onDrop = useCallback((e: React.DragEvent, index: number) => {
        e.preventDefault();
        const from = draggingIndex.current;
        if (from === null || from === undefined) return;
        if (from === index) return;
        // build `next` from the current optimistic view so multiple quick
        // reorders apply to the optimistic state rather than stale canonical `items`.
        const next = ((): Item[] => {
            const copy = [...optimisticItems];
            const [moved] = copy.splice(from, 1);
            copy.splice(index, 0, moved);
            return copy;
        })();

        // apply optimistic reorder immediately inside a transition so UI updates
        // right away while we "commit" the change (simulated with setTimeout).
        startTransition(() => {
            applyOptimistic(next);
        });

        // simulate commit (e.g., server save) and then set canonical state
        // small delay to illustrate optimism; in a real app replace with network request
        setTimeout(() => {
            startTransition(() => {
                setItems(next);
                // ensure optimistic state is reconciled to canonical after commit
                applyOptimistic(next);
            });
        }, 100);

        draggingIndex.current = null;
    }, [optimisticItems, applyOptimistic, setItems]);

    const onDragEnd = useCallback(() => {
        draggingIndex.current = null;
    }, []);

    

    return (
        <div style={{ maxWidth: 480, margin: "1rem 0" }}>
            <h3>Drag & Drop list</h3>
            <ul style={{ padding: 0, margin: 0, listStyle: "none" }}>
                {optimisticItems.map((item, idx) => (
                    <li
                        key={item.id}
                        draggable
                        onDragStart={(e) => onDragStart(e, idx)}
                        onDragOver={onDragOver}
                        onDrop={(e) => onDrop(e, idx)}
                        onDragEnd={onDragEnd}
                        style={{
                            padding: "8px 12px",
                            border: "1px solid #ddd",
                            marginBottom: 6,
                            borderRadius: 6,
                            background: "#787575ff",
                            cursor: "grab",
                        }}
                    >
                        {item.text}
                    </li>
                ))}
            </ul>
        </div>
    );
}
