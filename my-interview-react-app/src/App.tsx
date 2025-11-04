// import DynamicForm from './components/DynamicForm';
// import InfiniteScrolling from './components/InfiniteScrolling';
// import { TodoApp } from './components/TODO';
// import SearchInput from "./components/SearchInput";
// import Dashboard from "./components/Dashboard/widgets";
// import DragDrop from "./components/DragDrop";
import DashboardDynamic from "./components/DashboardDynamic";
import { TodoProvider } from "./components/TODO";
// import SearchableUserList from "./components/UserList";

function App() {
  return (
    <TodoProvider>

      <div style={{ padding: '2rem' }}>
        <h2>Dynamic Search (React 19)</h2>
        {/* <DynamicForm /> */}
        {/* <InfiniteScrolling /> */}
        {/* <TodoApp /> */}
        {/* <SearchInput /> */}
        {/* <DragDrop /> */}
        {/* <Dashboard /> */}
        {/* <SearchableUserList /> */}
        <DashboardDynamic />
      </div>
    </TodoProvider>
  );
}

export default App;
