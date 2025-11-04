"use client";

import { useState, useEffect, useCallback, memo, useTransition } from "react";
import useDebounce from "../../hooks/useDebounce";

type User = { id: number; name: string; [k: string]: any };

// Memoized list item
const ListItem = memo(function ListItem({ user }: { user: User }) {
  return <li>{user.name}</li>;
});

// Fetch users from API
function fetchUsers(query?: string, signal?: AbortSignal): Promise<User[]> {
  const url = query
    ? `https://jsonplaceholder.typicode.com/users?name_like=${query}`
    : `https://jsonplaceholder.typicode.com/users`;
  return fetch(url, { signal }).then(res => res.json());
}

// User list component
function UserList({ query }: { query: string }) {
  const [users, setUsers] = useState<User[]>([]);

  useEffect(() => {
    const controller = new AbortController();

    fetchUsers(query || undefined, controller.signal)
      .then(setUsers)
      .catch(err => {
        if (err.name !== "AbortError") console.error(err);
      });

    return () => controller.abort();
  }, [query]);

  return (
    <ul>
      {users.map(user => (
        <ListItem key={user.id} user={user} />
      ))}
    </ul>
  );
}

// Main searchable list component
export default function SearchableUserList() {
  const [query, setQuery] = useState("");
  const [isPending, startTransition] = useTransition();

  const debouncedQuery = useDebounce(query, 300);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    startTransition(() => setQuery(value));
  }, []);

  return (
    <div>
      <input
        type="text"
        placeholder="Search users"
        value={query}
        onChange={handleChange}
        disabled={isPending}
        style={{ marginBottom: "10px", padding: "5px", width: "200px" }}
      />
      {isPending && <p>Loading users...</p>}
      <UserList query={debouncedQuery} />
    </div>
  );
}
