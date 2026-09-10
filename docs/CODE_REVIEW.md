# Aegean code and bug review

## Living Economy review — September 10, 2026

The v3 expansion adds local inventories, automatic merchant routes, warehouses, class-based workforce and upkeep, crop/deposit restrictions, larger footprints, and road-connected civic services. Reviews and browser fixtures run in isolated contexts; the player’s existing save is not used for testing.

### Corrections found during implementation

- **Unstaffed theater still supplied services:** A connected theater with zero Citizen workers was marked idle but still satisfied household needs and colored the coverage overlay. Service eligibility now checks staffing, so an unstaffed theater does not provide coverage or satisfy promotion needs.
- **Paused military and culture buildings retained benefits:** Power and influence counted all structures regardless of road connection or pause state. Contributions now require access and active operation, with staffed structures weighted by their available workers.
- **Low-treasury rate preview overstated coin loss:** The ledger subtracted nominal upkeep even when the treasury could pay only part of it. Actual net change and consumption now use paid upkeep; the local balance separately shows taxes against the full operating cost. Shared currency rates in the header include the whole empire.
- **Cargo waiting at a full port disappeared from arrivals:** Arrival clears the ship’s destination, but cargo can remain aboard. The arrival list and route status now explicitly include docked ships waiting for warehouse space.
- **Empty stores concealed unmet demand:** Actual consumption becomes zero during a shortage. The dashboard now also shows missing industry inputs and unmet food rations, so a zero consumption value cannot be mistaken for adequate supply.
- **Geographic and footprint rules invalidated old cities:** v1/v2 migration preserves one-tile buildings and established access, including old production sites. Physical stock is transferred into local inventories and colony cargo without duplication, and over-capacity stock is retained.

- **Shipping drafts were reset by unrelated actions:** Changing the ship-construction port or commissioning a ship rebuilt the route form with defaults. Rerenders now preserve draft orders; successful route saves, cancellations, and deliberate edit switches clear them.
- **Rival transfers hid the supply source:** Acquisition used local tools but only neutral-island expeditions exposed a departure selector. Rival transfers now also let the player choose the paying warehouse.
- **Foreign-island banner dropped keyboard focus:** The HUD rebuilt an unchanged chart-navigation button each refresh. The banner now keeps the existing control while ownership is unchanged, preserving focus and Space activation.

- **Chapter rewards could be stranded on foreign shores:** Claiming a material reward while surveying a neutral or rival island placed goods in that island’s inventory, invalidating neutral saves. Rewards now use the active owned island or fall back to the capital.

### Verification

**104 unique unit/campaign tests and 38 browser scenarios passed.** The full `npm test` run passed 103 tests: 48 earned campaigns, 37 focused simulation/economy cases, and 18 storage cases. After the final reward-destination correction, all 38 focused cases passed, including its added neutral/rival regression. The full browser suite passed 38 scenarios in 28.9 seconds; the chapter-claim browser case passed again after that final correction. The production build and `git diff --check` also passed on the final source.

All 48 ruler × difficulty × patron combinations reached all eight chapters with paid construction and roads, local supplies, a real Delos-to-Naxos grape shipment, three Aristocrat homes, three owned islands, faith rank III, and a valid final save. Scripted victories took 1,840–5,680 simulated seconds; this excludes human planning and is a reachability check, not an estimate of typical play time.

Independent engine probes conserved 345 timber through partial unloading at a full warehouse, a route endpoint edit, and a pause. A 180-second advance matched 180 one-second advances for ships, inventories, and treasury. A scan of 840 island maps (40 seeds × three sizes × seven islands) found valid 2 × 2 coastal and required mineral sites on every applicable island.

Renderer checks cover full-footprint selection and demolition, preview invalidation, cached road/service overlays, all supported map sizes, and the existing multi-touch regression. Desktop visual checks covered the Economy, Shipping, and expanded Archipelago dialogs at 1280 × 800. A 1600 × 1000 check loaded an earned 234-resident, three-island victory save and inspected its merchant route editor, completed city, and coverage overlay without console errors.

The city remains an abstract simulation: workers are island-wide class pools, ship travel has fixed durations, and civic services use coverage radii. These checks establish specific behavior and reachable progression, not perfect balance or an absence of all bugs.

---

**Original review:** September 9, 2026, revision `820f43c` — the single-island prototype.

**Historical resolution update:** September 10, 2026 — Archipelago Edition (`ec17835`).

**Archipelago baseline status:** All four original findings have corrections in the current source. The full 25-test browser suite, 91 unit tests, and production build pass, including the additional campaign-replacement save-race, unlock-label, and inspector-focus regressions.

The original reproduction evidence is preserved below as historical context. Its source line numbers, resource totals, island coordinates, and eighteen-test count refer to the September 9 prototype, not the expanded campaign.

## Original finding corrections and Archipelago verification

| Original finding | Implemented correction | Current evidence |
| --- | --- | --- |
| P1 — Stale tab overwrites a newer save | [Save store](../src/storage.js) serializes writes, uses Web Locks where available, and compares the expected stored snapshot before every write. Conflicting tabs stop saving; [UI handling](../src/main.js) pauses and offers to load the latest campaign. Queued writes cannot outlive a reload generation. | All 14 storage tests pass, including conflict, stale replacement, lock/write ordering, migration reads, and storage failures. Multi-tab browser regressions pass. |
| P2 — Extra touch turns a pan into construction | [Renderer pointer handling](../src/renderer.js) retains the active pointer, ignores foreign movement, and blocks construction for the entire multi-touch gesture until every tracked pointer releases. | Targeted pointer regression passed for both lift orders, foreign movement, and cancellation. Real-input browser regression passes. |
| P2 — Focus escapes dialogs | [Native modal dialog](../src/main.js) uses `showModal()` so the background is inert, with explicit Tab handling and focus restoration. | Native-dialog focus regression passes in the browser suite. |
| P3 — Card selection loses focus | [Focus preservation](../src/main.js) restores the equivalent control after rendering; the global Space shortcut does not intercept focused buttons. | Keyboard construction focus and button-Space regression passes. |

### Historical Archipelago checks

| Check | Result at this documentation update |
| --- | --- |
| Simulation unit tests | 77 passed; covers economy, seeded terrain, multiple islands, society/research/religion progression, and save validation |
| Storage unit tests | 14 passed |
| Full Playwright suite | 25 passed in 16.1 seconds, including the campaign-replacement save-race regression |
| Renderer projection and cache checks | Passed at 24, 32, 40, and 48 tiles per side; tile/screen round-trips and construction invalidation verified |
| House-tier artwork | Three distinct tiers visually inspected in isolated Chrome; promotions rebuild the static scene and subsequent frames reuse it |
| Seed and map-version changes | Actual Chrome checks rebuilt terrain/scenery on seed or map-version changes; all 2,304 cached tiles matched engine terrain on the 48 × 48 test island |
| Steady rendering | Sixty consecutive frames reused terrain/scenery caches without additional natural-scenery drawing; this is a cache-behavior check, not a frame-rate guarantee |
| Independent terrain sampling | 357 island maps across 51 worlds had connected land, forest/rock/coast tiles, valid starting saves, and coastal founding harbors |
| Production build | Passed |

These checks used isolated contexts or in-memory state, leaving the player's existing browser save untouched. The 91 unit tests comprise 77 simulation cases and 14 storage cases. The review does not guarantee an absence of defects, and the expanded game has not received the same long-duration randomized review as the original prototype.

## Expansion review corrections

The final independent UI review found and corrected these additional cases:

- **Campaign replacement race:** Holding the browser save lock, submitting a new campaign, and dispatching `pagehide` queued a snapshot of the old campaign after the replacement. In-memory state changed to the new ruler while persisted state reverted to the old ruler. The interface now suppresses save requests and prevents closing setup while replacement is pending. A real Web Lock browser regression checks the stored snapshot before reload, so reload cannot conceal the failure.
- **Stale building unlock labels:** Promoting a household while paused did not change population or structure count, so visible construction cards retained their old locks. Successful promotions now refresh the construction menu immediately. A browser regression checks the Patron temple unlock without advancing simulation.
- **Inspector keyboard focus:** The regular HUD refresh replaced inspector action buttons and dropped focus to the document. Focus is now restored within the inspector for both promotion and navigation actions. A browser regression waits through a refresh and verifies Space activates the intended action without changing pause state.
- **Foreign household information:** Rival Settler homes returned an unavailable upgrade quote with no next tier, which the interface mistook for a fully promoted home. The inspector now displays the ownership requirement. Its generated output was verified against a rival tier-one house.
- **Paused voyage explanation:** The archipelago chart correctly pauses simulation but did not explain the stationary arrival timer. It now instructs the player to close the chart to continue the voyage, and management dialogs display a paused-time note.

These corrections add three browser regressions to the original 22 expansion scenarios. Simulation tests also complete all eight chapters using earned resources for all **48 ruler × difficulty × patron combinations**. Those tests demonstrate reachable progression, not a guarantee of ideal balance for every play style.

## Original findings and reproduction evidence

### 1. P1 — An older tab can overwrite newer saved progress

**Resolution:** Corrected in `src/storage.js` and conflict-aware UI saving. See the current verification table above. The following describes the original defect.

**Location:** `src/main.js`, lines 157–160; callers at lines 267–275.

**Source:** [Saving and lifecycle handlers](../src/main.js)

Every tab loads its own in-memory game and writes the entire state to the same `aegean-save-v1` storage key. Writes have no ownership, revision, or conflict check. A tab with an older state can overwrite a newer save during autosave, visibility changes, or its `beforeunload` handler.

**Reproduction:**

1. Open a new game in tab A and pause it.
2. Open the same URL in tab B, sharing the browser context, and pause it.
3. In tab A, build a home on the empty tile `(11, 9)`. Construction saves immediately.
4. Close tab B, allowing its unload handler to run.
5. Open the same URL in another tab.

**Observed:**

| Point | Tab A's in-memory buildings | Saved buildings |
| --- | ---: | ---: |
| Before construction | 20 | 20 |
| After tab A builds | 21 | 21 |
| After the older tab B closes | 21 | 20 |

The newly opened tab loads twenty buildings. The successful construction has disappeared from the save, although tab A still holds it in memory. More extensive city progress or a newly restarted island can be overwritten through the same mechanism.

**Recommended correction:** Establish a single writer for each save, or add explicit revision and conflict handling before writes. A tab that sees a newer external save must stop saving its stale snapshot and ask the player to reload or resolve the conflict. Suppress stale unload writes as well as periodic writes. A `storage` event handler can detect changes, but should be paired with a write-ownership or conflict policy.

**Regression case:** Use two pages in one isolated browser context. Build and save in A, close stale B, and verify that a new page still loads A's construction. Repeat for autosaving and a new-island reset.

**Original workaround:** The September 9 review advised using one open game tab until conflict protection was added.

### 2. P2 — A second touch can turn a pan into a paid construction

**Resolution:** Corrected with active-pointer ownership and a gesture-wide placement block. The following is the original reproduction.

**Location:** `src/renderer.js`, lines 298–302; related movement/release logic at lines 305–324.

**Source:** [Canvas pointer handlers](../src/renderer.js)

Every `pointerdown` replaces the active pointer and resets its `dragged` flag. Movement also accepts events from any pointer ID. When a second finger arrives during a drag, the renderer forgets that a pan is in progress. Releasing the touches can then be interpreted as a construction click.

**Reproduction:**

1. Start with a fresh, paused game and select a home.
2. Begin a one-finger pan and move it thirty pixels.
3. Place a second finger over an empty land tile.
4. Lift the touches.

**Observed in Chrome using CDP touch events:** A home was created at `(11, 9)`, building count increased **20 → 21**, and drachmae decreased **500 → 440**. The same input path also causes camera jumps: moving one finger ten pixels with another held 150 pixels away moved the camera 140 pixels in the opposite direction.

**Recommended correction:** Track one active pointer and ignore additional pointer IDs, including their move/cancel/release events, until the gesture ends. Alternatively, implement an explicit multi-pointer gesture state. Any gesture that becomes a pan or multi-touch interaction must suppress placement until all participating pointers are released.

**Regression case:** Dispatch actual multi-touch input with a construction tool selected. Assert that resources and building count remain unchanged and camera motion follows the intended gesture.

**Scope:** Touchscreen and touch-device input. Ordinary single-pointer desktop placement passed the existing browser tests.

### 3. P2 — Modal dialogs allow focus to escape into background controls

**Resolution:** Replaced by a native modal dialog with focus preservation. The following is the original reproduction.

**Location:** `src/main.js`, lines 252–257; dialog/backdrop construction at line 190.

**Source:** [Modal creation and keyboard handling](../src/main.js)

The keyboard trap wraps only when focus is exactly on the modal's first or last button. The backdrop covers the game area, leaving the header buttons interactive. Clicking the header moves focus outside the dialog; the trap then allows Tab to continue through the background interface despite `aria-modal="true"`.

**Reproduction:**

1. Open **Visit the harbor**.
2. Click the header's **Save progress** button, which remains visible and clickable.
3. Press Tab: focus moves to the background **How to play** button.
4. Press Tab again: focus moves to the island canvas, while the harbor dialog remains open.

**Impact:** Keyboard and assistive-technology users can lose the active dialog and traverse unrelated controls. The modal's declared behavior and actual interaction behavior disagree.

**Recommended correction:** Make the background interface inert while a modal is open, or use a native modal dialog with `showModal()`. If retaining a custom trap, also redirect focus when its current target is outside the dialog, and ensure pointer input cannot activate background controls.

**Regression case:** While each dialog is open, attempt to click header controls and cycle Tab/Shift+Tab. Assert that focus and activation stay inside the active dialog, then verify that closing it restores focus to a connected invoking control.

### 4. P3 — Selecting a building removes keyboard focus

**Resolution:** Equivalent controls retain focus after rendering, and the pause shortcut does not steal Space from focused buttons. The following is the original reproduction.

**Location:** `src/main.js`, lines 90–103.

**Source:** [Construction-card rendering and selection](../src/main.js)

Selecting a building calls `renderCards()`, which replaces every card using `innerHTML`. The focused button is destroyed, leaving focus on the document body. This disrupts keyboard navigation and changes the meaning of the next Space key.

**Reproduction:**

1. Pause the game.
2. Use the keyboard to focus **Hearth & home**.
3. Press Space to select it.
4. Inspect focus: it is now on `BODY`.
5. Press Space again.

**Observed:** The second Space resumes simulation through the global shortcut instead of operating the construction button. Tab navigation also starts over at the header rather than continuing from the selected card.

**Recommended correction:** Update existing card state without replacing the focused element, or restore focus to the replacement with the same `data-build` value after rendering. Preserve expected behavior when category changes rebuild the menu as well.

**Regression case:** Focus a card, select it with Space, verify focus remains on that card, then check subsequent Space and Tab behavior without changing the simulation's pause state unexpectedly.

## Historical verification — September 9 prototype

All browser checks used isolated Chrome contexts and did not alter the player's existing browser save.

| Check | Result |
| --- | --- |
| `npm test` | 9/9 simulation tests passed |
| `npm run test:browser` | 9/9 Playwright tests passed |
| `npm run build` | Production bundle built successfully |
| Randomized reachable-state checks | 100,000 advance/build/demolish/trade/reward operations across 50 games preserved valid save round-trips; resource-rate previews did not mutate state |
| Campaign progression | Existing test completes all four chapters using ordinary construction, production, and trading |
| Desktop layout review | 1280 × 800, 1440 × 900, and 1600 × 1000 loaded without substantial rendering/layout defects |
| Two-tab save probe | Reproduced loss of a saved building when the stale tab unloaded |
| Multi-touch input probe | Reproduced unintended construction and camera displacement |
| Modal and construction keyboard probes | Reproduced both focus-handling findings |

## Historical review coverage and limits

Reviewed simulation accounting, production ordering, food and population behavior, chapter rewards, save validation and writes, construction interactions, camera input, dialogs, keyboard handling, responsive layouts, and the existing tests.

No additional actionable bug was found in core resource accounting or chapter progression. That is bounded by the scenarios reviewed, not a guarantee of correctness. The eighteen existing tests cover useful single-tab paths but omit save concurrency, multi-pointer gestures, and the focus sequences above.

Desktop mouse-and-keyboard play is the primary supported target. Phone layouts, other browser engines, extended memory/performance behavior, and fully keyboard-driven map navigation were not comprehensively validated. Decorative roads, island-wide civic effects, terrain-independent production, fixed seasons, and the absence of a game-over condition were intentional prototype scope choices documented in the [archived V0 guide](GAME_GUIDE_V0.md), rather than bugs.
