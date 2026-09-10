# Aegean · The Living Economy

An original single-player Ancient Greece city builder for the browser. Choose a ruler, grow a society from Settlers to Aristocrats, research technologies, honor a patron deity, and unite a league of islands through production, colonization, and diplomacy.

## Play locally

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. `npm run build` creates the static bundle in `dist/`; `npm run preview` serves it locally.

## Features

- Four rulers with different civic, military, maritime, and trading perks.
- Three difficulty levels and reproducible seeded worlds: seven islands, each 32 × 32, 40 × 40, or 48 × 48 tiles.
- Two rival leagues that expand, gain power, levy weaker empires, and negotiate trade pacts and colony transfers.
- Twenty-four building types, fifteen resources, crop fertilities and mineral deposits, and timed settling expeditions.
- Local inventories, connected warehouses, merchant ships, and automatic two-way routes with cargo reserves.
- Production and workforce dashboards, citizen-class jobs, operating costs, and workplace pause controls.
- Road-connected settlements, civic service coverage, multi-tile buildings, and planted farm plots.
- Three citizen tiers with household upgrades, recurring needs, and distinct architecture.
- Nine technologies with prerequisites, four patron deities, and three stages of religious development.
- Eight chapters leading to a great monument and victory, followed by free play.
- Isometric landscape art, camera controls, local saving, legacy-save migration, and protection against stale-tab saves.

Physical goods belong to each island; drachmae and knowledge are shared. Production continues across your empire, and automatic shipping connects local economies. Roads connect buildings to the harbor, while agoras, temples, and theaters serve nearby homes. Rival competition uses strategic power, economic pressure, and diplomacy; this edition has no tactical battles.

## Getting started

Build a third home and a bakery beside the harbor road, keep food supplied, and claim chapter rewards. Use **Economy** to check stocks, workers, upkeep, and idle industries; the map coverage button shows connections and civic services. Agoras generate knowledge for the research tree. Open **Civilization** to research technologies, inspect citizen needs, upgrade full households, and choose a patron. Research **Navigation**, build a coastal shipyard, then use **Archipelago** to send settlers to unclaimed shores. Choose the departure island with the necessary local supplies. Close dialogs and let simulation time advance for expeditions to arrive. Then commission a merchant ship in **Shipping** and create a route between your islands. Keep reserves at the source so exports do not starve its industries or people.

| Control | Action |
| --- | --- |
| Drag the map | Pan |
| Mouse wheel / zoom buttons | Zoom |
| `Home` | Fit the island in view |
| `Space` outside buttons / pause button | Pause or resume |
| `Esc` | Cancel construction or close a dialog |
| `G` | Toggle the grid |
| `M` / Aegean wordmark | Open the archipelago |
| `1` / `2` / `3` / `4` | Select home / road / woodcutter / farm |

Saves stay in this browser and site origin, including the port. Save manually with the toolbar; actions also save progress and autosave runs every fifteen seconds. A stale tab pauses and asks to load the latest campaign. Starting a new campaign replaces the current v3 save after submitting setup. There is no cloud account or offline progress.

## Documentation and checks

- [Game and feature guide](docs/GAME_GUIDE.md)
- [Archived V0 game guide](docs/GAME_GUIDE_V0.md)
- [Code review and resolution record](docs/CODE_REVIEW.md)

```sh
npm test
npm run test:browser
npm run build
```

Browser tests use installed Google Chrome and an isolated browser context. They start or reuse Vite on port 5173 by default. To use another test origin:

```sh
AEGEAN_BASE_URL=http://127.0.0.1:5174 npm run test:browser
```

The game uses JavaScript modules, Canvas 2D, HTML/CSS, and Vite. Graphics are drawn in code; Google Fonts have local fallbacks. No backend is required. The setting, economy, and ruler bonuses are fictional game systems inspired by Ancient Greece.
