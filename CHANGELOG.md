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

## 2026-12-14 — Search and dashboard layout

- **Did** — Reviewed the starter and sketched the search form, current weather card and saved list. Traced what happens when someone edits the form after a search.
- **Options considered** — Read the city on submit or control the input with `useState`. Feature 2 requires a controlled input.
- **Decision & justification** — I want the user to finish typing before a search starts. The input updates on each keystroke, and submitting the form starts the search.
- **Concepts explained** — The text being edited and the result on screen can represent different cities. Changing the form should leave the displayed result and its units intact.
- **TODO** — Check that searching for Stockholm in °C, then editing the form to London in °F, still saves Stockholm in °C.

## 2026-12-15 — Shared state and saved location identity

- **Did** — Connected both hooks. `App` calls `useSavedLocations` once and passes data and callbacks to `WeatherCard` and `SavedLocations`. The app now restores older saved records and stores cached weather in the required format.
- **Options considered** — Keep the collection in the list, lift it into `App`, or share it through Context. Compared city names and coordinates as identifiers.
- **Decision & justification** — I chose props for this small app. Both components need the same list. I use latitude, longitude and units so London in the UK and London in Canada stay distinct, and I can save the same place in °C and °F.
- **Concepts explained** — Calling `useSavedLocations` separately in both components would create two copies of the list. On reload, a pending refresh becomes `success` with cached weather or `idle` without it.
- **TODO** — Reconcile the earlier decision to start at `idle` with `toSavedLocation`, which currently saves a fresh search result as `success`.

## 2026-12-15 — Independent refresh and cancellation

- **Did** — Reviewed the per-row refresh flow. Each row tracks its own status, keeps the previous temperature on failure and cancels pending work on unmount.
- **Options considered** — Block requests, queue them or run them independently. Compared ignoring stale responses with cancelling the fetch.
- **Decision & justification** — I want to refresh one city without refreshing the whole list. I chose a separate `AbortController` for each request so the browser can stop downloading an obsolete response and release resources.
- **Concepts explained** — In the planned effect, `if (location.status !== 'loading') return` prevents a completed request from triggering another fetch. Cleanup can cancel the request that belongs to that effect.
- **TODO** — Search and refresh still start in event handlers. Move both requests into effects as required by Feature 6, add cleanup for the initial fetch and disable the busy row’s refresh button. Verify that removing Helsinki leaves a London refresh running.

## 2026-12-15 — Error boundary and test coverage

- **Did** — Verified that the test button triggers a render error, the boundary logs it and the fallback appears. All 52 tests across 8 files passed on `6072f6c`. Coverage reached 91.73% of statements, 80.34% of branches, 98.30% of functions and 93.77% of lines. The production build passed.
- **Options considered** — App-wide or section-level error recovery. For network tests, Vitest mocks or MSW. The [reading guide](docs/README.md) links to the React and testing references.
- **Decision & justification** — I chose Vitest mocks because I wanted to check how the component responds to a successful or failed refresh. Mocking fetchWeatherByCoords lets me control both outcomes without running fetch.
- **Concepts explained** — A failed refresh can show an error beside the last known temperature. A child that throws during rendering triggers the boundary’s fallback.
- **TODO** — Record the reasons for the boundary placement and test strategy. Add a test for reloading during a refresh, both with and without cached weather.

> **2026-12-15 — Note.** The student updated the decision log directly in commits `5bcc075` and `83b8ce2`.

## 2026-12-15 — Search and refresh cleanup

- **Did** — The AI-assisted patch moved weather requests into effects. Submitting the form captures the city and unit. Clicking Refresh sets only that row to `loading` and disables its refresh button.
- **Options considered** — Queue requests or let each row refresh independently. Ignore late responses or cancel the underlying request as well. See [Feature 6](docs/TASK.md#feature-6-data-fetching-via-useeffect-10-points).
- **Decision & justification** — I want to refresh one city while another is loading. Each effect owns its own `AbortController` so the browser can stop downloading an obsolete response and release resources.
- **Concepts explained** — Cleanup aborts the old request. Checking `signal.aborted` also protects the screen if an old response still arrives. A regression test reproduces a late 9°C refresh that used to overwrite a newly saved 12°C reading.
- **TODO** — The request checks from the earlier entry are complete. Strict Mode started one initial forecast, removing Helsinki left London’s refresh running, and all 55 tests passed.

## 2026-12-15 — Initial status of a saved location

- **Did** — Revisited the earlier `idle` decision and checked how `toSavedLocation` and `restoreLocations` set the status.
- **Options considered** — Use `idle` until the first manual refresh or count the initial search as the first successful request.
- **Decision & justification** — I chose `success` because the initial search is part of the location’s lifecycle. When I save the location, the card already has valid weather data.
- **Concepts explained** — This matches how the app handles an interrupted refresh on reload. It restores `success` with cached weather and `idle` without it.
- **TODO** — Test both reload cases.

## 2026-12-15 — Error boundary placement

- **Did** — Traced the test button from the click in `App` to the fallback rendered by `ErrorBoundary` in `main.tsx`.
- **Options considered** — Wrap the whole dashboard or place separate boundaries around the weather and saved locations sections.
- **Decision & justification** — I placed one boundary above `App` because both sections depend on it to render. If `App` itself throws, boundaries inside it cannot catch that error. I want the user to see a message explaining that something went wrong.
- **Concepts explained** — The click sets `shouldThrow`. `App` throws on the next render, and the boundary logs the error and displays its fallback. The trade-off is that a render error in one widget also hides the other widget.
- **TODO** — The placement decision is complete.

## 2026-12-15 — What the component tests verify

- **Did** — Reviewed the [failed refresh test](src/components/SavedLocations/SavedLocations.test.tsx#L138-L154). When London’s refresh fails, the user sees an error and the previous temperature of 8°C.
- **Options considered** — Check the rendered result and public callbacks or inspect the component’s internal state.
- **Decision & justification** — I test observable behavior. If I switch from `useState` to `useReducer` and the behavior and public interface stay the same, the component tests should still pass.
- **Concepts explained** — The alert, temperature and `onRefreshed` callback are observable. The choice of state hook is an implementation detail. Vitest mocks let the test simulate a failed request without accessing the network.
- **TODO** — The testing strategy is documented. The two interrupted refresh cases above still need tests.

## 2026-12-15 — Component refactoring and storage updates

- **Did** — The AI-assisted refactor in `293bf33` extracted `WeatherSearch` and `UnitToggle` and split two test suites. In `9c661cf`, storage writes moved into an effect in `useLocalStorage`.
- **Options considered** — Write to storage while calculating the next state or persist the value after React commits the update.
- **Decision & justification** — I kept browser storage in `useLocalStorage` and saved location operations in `useSavedLocations` so they remain easy to reuse and test separately.
- **Concepts explained** — React can call an updater twice in Strict Mode. Two batched increments previously caused four writes. The updater now only calculates state, and the effect writes the final value once.
- **TODO** — Verification complete. All 57 tests passed with 92% statement coverage. Lint, formatting and the production build passed.
