# Aegean: game and feature guide V0

Aegean is a single-player browser city builder set on the fictional Greek island of **Kallipolis**. Inspired by the settlement, production, and trade loop of Anno, it follows a small coastal community through four chapters toward a thriving polis.

This guide describes the implemented version at commit `820f43c`, reviewed on September 9, 2026. It is a playable first version with one island and an open-ended continuation after the final chapter.

## At a glance

| Area | Implemented features |
| --- | --- |
| World | Fixed 24 × 24 isometric map with an irregular island, beaches, grassland, forests, and rocky terrain |
| Construction | Ten buildable structure types, a founding harbor, placement previews, costs, inspection, and demolition |
| Economy | Seven resources, production chains, food consumption, citizen taxes, and fixed-price trading |
| Population | Housing capacity, arrivals, happiness, and settlement rank |
| Progression | Four chapters with visible requirements and rewards |
| Presentation | Procedural Greek architecture, terrain texture, trees, ships, waves, seagulls, and walking citizens |
| Controls | Mouse placement, drag-to-pan, wheel zoom, optional grid, camera reset, shortcuts, and time controls |
| Persistence | One local browser save with manual saving, autosaving, and validation on load |

## Your first settlement

A new island begins on Day 1 with **12 citizens**, capacity for **24**, and **78% happiness**. The starting buildings are two homes, a woodcutter, a wheat farm, an agora, a trading harbor, and fourteen road tiles.

| Resource | Starting quantity | Main uses |
| --- | ---: | --- |
| Drachmae | 500 | Construction and imports |
| Timber | 120 | Construction |
| Stone | 80 | Construction, especially the temple |
| Wheat | 30 | Bakery input and fallback food |
| Bread | 40 | Preferred citizen food |
| Olives | 0 | Olive-press input |
| Olive oil | 0 | Exports and a happiness bonus while at least two units are stored |

All building types are available immediately. Chapters guide your expansion; they do not unlock the construction menu.

A useful opening sequence is to build a third home, claim the first chapter, add a bakery, and then establish an olive grove and press. Add food production as your population grows. The starter woodcutter supplies timber; a quarry supplies the stone needed for later expansion.

## Building your island

Choose a construction category and a building, then click an empty land tile. The preview indicates whether the placement is valid. The selected tool remains active for repeated placement; press Escape to cancel it. Selecting the same building tool again also cancels it.

Every building occupies one tile. Sand, grass, forest, and rock tiles all permit construction; the sea does not. Natural trees or rock decorations disappear on an occupied tile. Production does not depend on its underlying terrain: a woodcutter can operate away from a forest, and a quarry can operate away from a rock patch.

Construction immediately deducts its cost. An occupied tile, water tile, or unaffordable building is rejected without spending resources. With no construction tool selected, click a building's tile to inspect its description and production recipe.

### Construction catalog

Costs use **D** for drachmae, **T** for timber, and **S** for stone. Production figures are per eight simulated seconds.

| Building | Menu | Construction cost | Function |
| --- | --- | --- | --- |
| Stone road | Settlement | 3 D, 1 T | Decorative road with connections drawn toward adjacent roads or buildings |
| Hearth & home | Settlement | 60 D, 12 T, 4 S | Capacity for 12 citizens |
| Agora | Settlement | 140 D, 30 T, 25 S | Adds 10 to the island's target happiness; additional agoras do not stack |
| Woodcutter | Production | 65 D, 15 T | Produces 5 timber |
| Stone quarry | Production | 80 D, 20 T | Produces 4 stone |
| Wheat farm | Production | 50 D, 15 T | Produces 6 wheat |
| Bakery | Production | 100 D, 24 T, 12 S | Consumes 3 wheat and produces 4 bread |
| Olive grove | Production | 70 D, 18 T | Produces 5 olives |
| Olive press | Production | 130 D, 28 T, 20 S | Consumes 3 olives and produces 2 olive oil |
| Temple of Athena | Culture | 350 D, 50 T, 100 S | Adds 20 to target happiness and fulfills a final-chapter requirement; additional temples do not stack |
| Trading harbor | Founding structure | Provided at the start | Enables the harbor market; cannot be built again or demolished |

Buildings have no workforce requirement or recurring maintenance charge. Production and civic effects apply across the island. Road connections, travel distance, and service radii do not affect them.

### Demolition

Select **Demolish**, then click a building to remove it. Half of each original construction cost is refunded, rounded down independently for each resource. This includes drachmae. The founding harbor is protected.

Removing a home immediately reduces housing capacity. If the current population exceeds the remaining capacity, population is reduced to that capacity. Natural terrain decorations return after a tile is cleared.

## Production and resources

The economy advances on a shared **eight-second simulation cycle**. Raw producers run before processors, so a farm or grove can supply its processor in the same cycle. A processor without enough inputs skips that cycle without consuming anything.

```mermaid
flowchart LR
    Woodcutter --> Timber --> Construction
    Quarry --> Stone --> Construction
    Farm[Wheat farm] --> Wheat
    Wheat --> Bakery --> Bread --> Citizens
    Wheat -->|Fallback food| Citizens
    Grove[Olive grove] --> Olives --> Press[Olive press] --> Oil[Olive oil]
    Oil --> Harbor[Harbor exports]
    Citizens --> Taxes[Drachmae from taxes]
    Taxes --> Construction
    Taxes --> Imports[Harbor imports]
```

The resource bar shows current stock and a prediction of the **net change next cycle**, including production, processing inputs, taxes, and food consumption. A positive bread output can therefore appear as a smaller net gain after the citizens eat. These figures are per cycle, not per second.

Goods use a common island inventory. There are no individual warehouses, hauling workers, shipment delays, or player-managed cargo ships. Animated ships are scenery; trades settle immediately through the harbor menu.

## Citizens, food, happiness, and taxes

Each home provides twelve housing spaces. On a fully supplied cycle with happiness of at least 55%, new arrivals are added up to the housing limit. Arrivals per cycle equal half the number of homes, rounded down, with a minimum of one.

### Food

For every twelve citizens, or part thereof, a cycle requires one unit of bread. Citizens consume available bread first. Each missing bread unit can be replaced with two wheat.

For example, 25 citizens need three bread. If only one bread is available, four wheat can cover the remaining demand. Incomplete food coverage reduces happiness and stops new arrivals. Hunger does not currently remove existing citizens or end the game.

### Happiness

Happiness moves toward a target each production cycle, rising by at most four points or falling by at most six points.

| Condition | Contribution to target happiness |
| --- | ---: |
| All food demand met | Base 62 |
| Food demand not fully met | Base 18 |
| At least one agora | +10 |
| At least one temple | +20 |
| At least two olive oil in storage | +6 |

Oil is not consumed by this happiness bonus. A supplied island with an agora, a temple, and oil targets 98% happiness. Multiple civic buildings of the same type do not multiply their bonus.

### Taxes and settlement rank

Citizens contribute taxes each cycle, after happiness changes and before new arrivals. Taxes are the population multiplied by 0.55 when happiness is at least 40%, or 0.20 otherwise, rounded down to whole drachmae.

The settlement panel also assigns a descriptive rank: **A humble beginning** below 36 citizens, **A growing community** from 36, and **A flourishing polis** from 60. Rank itself does not grant bonuses.

## Harbor trading

Choose **Visit the harbor** in the settlement panel. Every button trades a batch of ten units; prices are fixed. The simulation rests while the market dialog is open.

| Resource | Buy 10 for | Sell 10 for |
| --- | ---: | ---: |
| Timber | 50 D | 20 D |
| Stone | 60 D | 30 D |
| Wheat | 30 D | 10 D |
| Bread | 70 D | 30 D |
| Olives | 40 D | 20 D |
| Olive oil | 120 D | 70 D |

A purchase needs enough drachmae; a sale needs enough goods. Failed transactions leave inventory and treasury unchanged. Every successful purchase or sale counts toward the harbor-trade objective.

## The four chapters

Complete all requirements for a chapter and press **Complete chapter** to collect its reward and advance. Rewards are claimed once. Building and population requirements use the current island state. Production totals and trade counts accumulate from the beginning of the game, including activity before their chapter becomes active. Buying bread or oil does not count as producing it.

| Chapter | Requirements | Reward |
| --- | --- | --- |
| I — A place to call home | 3 homes, 1 woodcutter, 1 wheat farm | 150 D, 35 timber |
| II — Bread for the people | 1 bakery and 24 bread produced | 200 D, 30 stone |
| III — The olive coast | 1 olive grove, 1 olive press, 12 oil produced, 1 successful harbor trade | 250 D, 40 timber, 30 stone |
| IV — A city for the ages | 1 Temple of Athena and 60 citizens | 500 D |

Five homes provide room for the final population target. After all four chapters are claimed, construction, production, trading, and population growth continue. There is no fixed turn limit or game-over condition.

## Interface and controls

The top bar tracks resources and provides Save and Help. The left panel presents the current chapter and building inspection or advice. The right panel shows population, happiness, the harbor, and time controls. The bottom dock contains the three construction categories.

The minimap shows the island, buildings, and camera bounds on larger desktop layouts. Compact layouts hide it and permit construction-menu scrolling. Its current role is an overview; it is not a navigation control.

| Input | Action |
| --- | --- |
| Click a building card, then a land tile | Construct the selected building |
| Click a building tile with no tool selected | Inspect it |
| Drag with the left or middle mouse button | Pan the island |
| Mouse wheel / + and − buttons | Zoom |
| Home / compass button / Aegean wordmark | Center the island |
| G / grid button | Toggle the building grid |
| Escape | Cancel the active tool, or close the current dialog |
| 1 | Select a home |
| 2 | Select a road |
| 3 | Select a woodcutter |
| 4 | Select a wheat farm |
| Space while the map has focus / pause button | Pause or resume simulation |
| Speed button | Cycle through 1×, 2×, and 4× |

At 1×, one game day is sixty simulated seconds. Help, trading, and new-island confirmation dialogs suspend the simulation. A hidden browser page also suspends it. There is no offline catch-up on return. The displayed summer season is a fixed setting rather than a seasonal production system.

## Saving and starting again

Aegean keeps one versioned save in browser local storage. It saves on initialization, every fifteen seconds during the running page, after successful construction, demolition, trading, or chapter claims, and when the page becomes hidden or unloads. The toolbar also saves manually.

The saved state includes inventory, buildings, population, happiness, elapsed simulation time, production totals, and chapter progress. Camera position, selected tool, grid visibility, pause state, and simulation speed are session settings and are reset on reload.

Saves belong to the current browser profile and site origin, including the hostname and port. Opening another browser, using `localhost` instead of `127.0.0.1`, or changing the port accesses a different save. Clearing site data removes that origin's save. Save validation rejects malformed or incompatible state and starts a fresh island with a warning.

To start again, open **Help → New island** and confirm. This replaces the saved settlement. The review report documents any identified save-handling defects separately.

## Current scope

The implemented game focuses on one complete settlement economy. Expansion to additional islands, diplomacy, combat, research, multiplayer, randomized worlds, worker assignments, logistics networks, and changing seasons are outside this version. It is an original, fictional Greek-inspired scenario, not a reconstruction of a historical city.

The intended primary input is a desktop mouse and keyboard. Smaller-screen styles exist, but the current canvas has no keyboard tile-navigation interface and is not a fully accessible substitute for pointer-based play.

## Implementation and local development

The game uses JavaScript modules, Canvas 2D, HTML, and CSS. Vite provides local development and production bundling. The application has no backend. Runtime graphics are generated in code; interface fonts are requested from Google Fonts with local font fallbacks.

| File | Responsibility |
| --- | --- |
| `src/simulation.js` | Map terrain, building definitions, game state, resource accounting, food, population, trading, chapters, and save validation |
| `src/renderer.js` | Isometric drawing, camera transforms, map input, terrain cache, placement ghosts, animation, and minimap |
| `src/main.js` | Interface, event handlers, simulation loop, dialogs, and local persistence |
| `src/icons.js` | SVG interface icons and building-card illustrations |
| `src/style.css` | Visual theme and responsive layouts |
| `tests/simulation.test.js` | Economy, placement, progression, and validation tests |
| `tests/game.spec.js` | Browser workflows and desktop smoke tests |

Run from the project directory:

```sh
npm ci
npm run dev
```

Open the address printed by Vite. Create a static bundle with `npm run build`; the output is `dist/`. Serve that bundle locally with `npm run preview`.

Validation commands:

```sh
npm test
npm run test:browser
npm run build
```

Browser tests use Playwright with the installed Google Chrome application. The test configuration starts or reuses the development server on port 5173 and isolates each test's browser state. See [CODE_REVIEW.md](CODE_REVIEW.md) for the review findings and verification scope.
