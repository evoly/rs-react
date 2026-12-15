# Decision log — Weather Dashboard (Task 1)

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
- **Decision & justification** — The current code wraps `App` in one boundary and uses Vitest mocks. The reasons are unresolved because our discussion has yet to cover these choices.
- **Concepts explained** — A failed refresh can show an error beside the last known temperature. A child that throws during rendering triggers the boundary’s fallback.
- **TODO** — Record the reasons for the boundary placement and test strategy. Add a test for reloading during a refresh, both with and without cached weather.
