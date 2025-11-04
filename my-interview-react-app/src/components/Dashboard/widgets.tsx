/* 
You are asked to create a dynamic dashboard where users can add, remove, and rearrange “widgets”. Each widget shows a simple counter with a title. Users can increment the counter inside each widget.
*/

"use client";

import { useState, useTransition, memo, useCallback } from "react";

type WidgetData = { id: number; title: string };

type WidgetProps = {
    id: number;
    title: string;
    onRemove: (id: number) => void;
};

// Widget component
const Widget = memo(function Widget({ id, title, onRemove }: WidgetProps) {
    const [count, setCount] = useState(0);

    // increment is internal, used only inside this component
    // No need for useCallback here
    const increment = () => setCount(c => c + 1);

    return (
        <div
            style={{
                border: "1px solid #ccc",
                padding: "10px",
                margin: "10px",
                borderRadius: "8px",
                width: "250px",
                boxSizing: "border-box",
                boxShadow: "2px 2px 6px rgba(0,0,0,0.1)",
            }}
        >
            <h3>{title}</h3>
            <p>Count: {count}</p>
            <div style={{ display: "flex", justifyContent: "space-between" }}>

                <button onClick={increment} >Increment</button>
                <button onClick={() => onRemove(id)} >Remove</button>
            </div>
        </div>
    );
});

export default function Dashboard() {
    const [widgets, setWidgets] = useState<WidgetData[]>([]);
    const [isPending, startTransition] = useTransition();

    // removeWidget is passed down to Widget components
    // Memoizing ensures the function reference is stable
    const removeWidget = useCallback((id: number) => {
        setWidgets((prev) => prev.filter((w) => w.id !== id));
    }, []);

    // addWidget is called from button click only
    // Wrapping in startTransition ensures UI remains responsive
    const addWidget = () => {
        const raw = prompt("Enter widget title:");
        if (!raw) return;
        const title = raw.trim();
        if (!title) return;

        startTransition(() => {
            setWidgets((prev) => [...prev, { id: Date.now(), title }]);
        });
    };

    return (
        <div>
            <button onClick={addWidget} disabled={isPending} style={{ marginBottom: "10px" }}>
                {isPending ? "Adding…" : "Add Widget"}
            </button>

            <div style={{ display: "flex", flexWrap: "wrap" }}>
                {widgets.map((w) => (
                    <Widget key={w.id} id={w.id} title={w.title} onRemove={removeWidget} />
                ))}
            </div>
        </div>
    );
}
