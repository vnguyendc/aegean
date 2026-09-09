# Aegean code and bug review

**Reviewed:** September 9, 2026

**Game revision:** `820f43c` — Build Aegean, a playable ancient Greek island city builder

**Status:** Four open findings; this pass documents them without changing gameplay code.

The highest-priority issue is loss of saved progress when multiple tabs share the same game. The remaining findings affect touch gestures, modal focus containment, and keyboard construction controls. The existing eighteen tests pass; additional targeted browser probes reproduced the defects below.

## Findings

### 1. P1 — An older tab can overwrite newer saved progress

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

**Until fixed:** Use a single open game tab. Avoid duplicating a game tab while playing.

### 2. P2 — A second touch can turn a pan into a paid construction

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

## Verification performed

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

## Coverage and limits

Reviewed simulation accounting, production ordering, food and population behavior, chapter rewards, save validation and writes, construction interactions, camera input, dialogs, keyboard handling, responsive layouts, and the existing tests.

No additional actionable bug was found in core resource accounting or chapter progression. That is bounded by the scenarios reviewed, not a guarantee of correctness. The eighteen existing tests cover useful single-tab paths but omit save concurrency, multi-pointer gestures, and the focus sequences above.

Desktop mouse-and-keyboard play is the primary supported target. Phone layouts, other browser engines, extended memory/performance behavior, and fully keyboard-driven map navigation were not comprehensively validated. Decorative roads, island-wide civic effects, terrain-independent production, fixed seasons, and the absence of a game-over condition are intentional scope choices documented in the [game guide](GAME_GUIDE.md), rather than bugs.
