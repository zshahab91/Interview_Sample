"use client"; // required for React 19 server actions in Next.js / server components

import { createContext, useReducer, useContext, useTransition, useOptimistic, useState } from "react";

// ------------------ Types & Actions ------------------
type Todo = { id: number; text: string; completed: boolean };
type stateType = {
    todos: Todo[];
};
type actionType =
    | { type: "ADD_TODO"; payload: { data: Todo } }
    | { type: "DELETE_TODO"; payload: { id: number } }
    | { type: "TOGGLE_TODO"; payload: { id: number } };

const initialState: stateType = { todos: [] };

// ------------------ Reducer ------------------
const todoReducer = (state: stateType, action: actionType): stateType => {
    switch (action.type) {
        case "ADD_TODO":
            return { todos: [...state.todos, action.payload.data] };
        case "DELETE_TODO":
            return { todos: state.todos.filter((todo) => todo.id !== action.payload.id) };
        case "TOGGLE_TODO":
            return {
                todos: state.todos.map((todo) =>
                    todo.id === action.payload.id
                        ? { ...todo, completed: !todo.completed }
                        : todo
                ),
            };
        default:
            return state;
    }
};

// ------------------ Context ------------------
const TodoContext = createContext<{ state: stateType; dispatch: React.Dispatch<actionType> } | null>(null);

export const TodoProvider = ({ children }: { children: React.ReactNode }) => {
    const [state, dispatch] = useReducer(todoReducer, initialState);
    return (
        <TodoContext.Provider value={{ state, dispatch }}>
            {children}
        </TodoContext.Provider>
    );
};

export const useTodos = () => {
    const ctx = useContext(TodoContext);
    if (!ctx) {
        throw new Error("useTodos must be used within a TodoProvider");
    }
    return ctx;
};

// ------------------ Server Action Simulation ------------------
async function addTodoAction(newTodo: Todo): Promise<Todo> {
    // simulate server latency
    await new Promise((resolve) => setTimeout(resolve, 500));
    return newTodo;
}

// ------------------ TodoForm ------------------
export const TodoForm = () => {
    const { state, dispatch } = useTodos();
    const [isPending, startTransition] = useTransition();

    // Optimistic UI state
    const [optimisticState, applyOptimistic] = useOptimistic(
        state,
        (prev: stateType, next: stateType) => { void prev; return next; }
    );

    const [inputValue, setInputValue] = useState("");
    const [submitting, setSubmitting] = useState(false);

    // Form action: receives FormData when the form is submitted.
    const handleAction = async (formData: FormData) => {
        const raw = formData.get('text');
        const text = String(raw ?? '').trim();
        if (!text) return;

        // Create optimistic todo
        const optimisticTodo: Todo = {
            id: Date.now(),
            text,
            completed: false,   
        };

        // Immediately update optimistic view inside a transition
        startTransition(() => {
            applyOptimistic({ todos: [...optimisticState.todos, optimisticTodo] });
        });
        setSubmitting(true);

        try {
            const newTodo = await addTodoAction(optimisticTodo);
            // Persist canonical state and reconcile optimistic view
            startTransition(() => {
                dispatch({ type: "ADD_TODO", payload: { data: newTodo } });
                applyOptimistic({ todos: [...optimisticState.todos.filter((t) => t.id !== optimisticTodo.id), newTodo] });
                setInputValue("");
            });
        } catch (error) {
            // Rollback optimistic update on error inside a transition
            startTransition(() => {
                applyOptimistic({ todos: optimisticState.todos.filter((t) => t.id !== optimisticTodo.id) });
            });
            console.error("Failed to add todo:", error);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <form action={handleAction}>
            <input
                name="text"
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Enter todo"
                disabled={isPending || submitting}
                style={{ marginRight: "1rem" , padding: "0.5rem", borderRadius: "4px" }}
            />
            <button type="submit" disabled={isPending || submitting}>
                {isPending || submitting ? "Adding..." : "Add Todo"}
            </button>
        </form>
    );
} 
// ------------------ TodoList ------------------
export const TodoList = () => {
    const { state, dispatch } = useTodos();
    const [optimisticState] = useOptimistic(
        state,
        (prev: stateType, next: stateType) => { void prev; return next; }
    );

    return (
        <ul>
            {optimisticState.todos.map((todo) => (
                <li key={todo.id} style={{ textDecoration: todo.completed ? "line-through" : "none" , cursor: "pointer", listStyle: "none", marginBottom: "0.5rem" }}>
                    <input
                        type="checkbox"
                        checked={todo.completed}
                        onChange={() => dispatch({ type: "TOGGLE_TODO", payload: { id: todo.id } })}
                    />  

                    <span>
                        {todo.text}
                    </span>
                    <button
                        onClick={() => dispatch({ type: "DELETE_TODO", payload: { id: todo.id } })}
                        style={{ marginLeft: "1rem" }}
                    >
                        Delete
                    </button>
                </li>
            ))}
        </ul>
    );
}
// ------------------ Exported Component ------------------
export const TodoApp = () => {
    return (
        <div style={{ margin: "2rem auto", maxWidth: "600px" }}>
            <h3>Todo List</h3>
            <TodoForm />
            <TodoList />
        </div>
    );
};  