# Decision log — Weather Dashboard (Task 1)

## 2026-12-15 — Persistence hook boundary

- **Did:** Defined a two-hook boundary; implementation is pending.
- **Options considered:** A reusable storage-backed hook with collection operations in the component, or a saved-locations-specific hook owning persistence and collection operations. Compared reuse, error handling, and testability; read `docs/hooks.md` → Custom Hooks and `docs/TASK.md` → Feature 5.
- **Decision & justification:** Use a generic `useLocalStorage` for browser storage and JSON serialization/parsing, plus `useSavedLocations` for saved-location operations — “проще переиспользовать и тестировать”.
- **Concepts explained:** Custom hooks can separate reusable stateful logic from component UI; the storage hook should expose persistence errors rather than hide them.
- **TODO:** Implement both hooks and connect the saved-location list to them.

## 2026-12-15 — Saved-location state tool

- **Did:** Chose the state tool for the saved-locations collection; implementation is pending.
- **Options considered:** `useState` or `useReducer`; compared how add/remove/refetch stay consistent, how each item's lifecycle is represented, and how update logic can be tested in isolation. Read `docs/hooks.md` → Basic Hooks (`useState`) and Advanced Hooks (`useReducer`).
- **Decision & justification:** Chose `useState` because the collection is a simple array and add, remove, and update do not depend on one another, so `useState` is convenient.
- **Concepts explained:** The task's `SavedLocation` shape includes a per-item `status`; that status must remain part of each saved item, regardless of which hook manages the collection.
- **TODO:** Implement the collection state and keep each saved item's required shape and status lifecycle.

## 2026-12-15 — Saved-location status lifecycle

- **Did:** Sketched status transitions and reload behavior; implementation is pending.
- **Options considered:** Start a newly saved result as `idle` or `success`; persist `loading` or keep it transient and normalize it on load. Considered what status communicates and what should happen after a reload; read `docs/TASK.md` → Features 4 and 6.
- **Decision & justification:** Start newly saved items as `idle` because no per-item refresh has happened in this session; keep `loading` transient and normalize it on load because “при обновлении страницы мы начинаем сессию заново”.
- **Concepts explained:** The task fixes the stored `SavedLocation` shape, including exact `units` and nested `weather` fields.
- **TODO:** Align the example and implementation with the required data shape before coding.
