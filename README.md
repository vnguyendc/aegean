# Aegean

A browser city builder inspired by Ancient Greece. Establish an island settlement, produce goods, supply your citizens, and grow a prosperous polis. Its island, economy, and progression are fictional rather than a historical simulation.

## Documentation

- [Game and feature guide](docs/GAME_GUIDE.md)
- [Code and bug review](docs/CODE_REVIEW.md)

## Run locally

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. For a production bundle, run `npm run build`; `npm run preview` serves that bundle locally.

## Play

Select a building from the construction menu and click a valid tile to place it. Production runs every eight simulated seconds: farms supply grain, bakeries turn grain into bread, and olive groves and presses produce oil. Citizens consume food and pay taxes; additional homes provide room for arrivals. Complete the four chapters by building, producing, and trading, then continue growing your island.

Roads are decorative in this version. Production, food, and civic bonuses apply across the island without road connections or service radii. The harbor trade menu buys and sells batches of ten goods.

Use the pause and speed controls to manage time. Save from the toolbar before closing the game. Saves stay in this browser's local storage; there is no account or cloud synchronization. Clearing site data removes the saved settlement.

| Control | Action |
| --- | --- |
| Drag the map | Pan |
| Mouse wheel or zoom buttons | Zoom |
| `Home` | Center the island |
| `Space` | Pause or resume when the map has focus |
| `Esc` | Cancel construction or close a dialog |
| `G` | Toggle the building grid |
| `1` / `2` / `3` / `4` | Select home / road / woodcutter / farm |

Progress also autosaves every 15 seconds and after building or trading. Open help to start a new island; confirm only when you want to replace the current save.

## Verify

```sh
npm test
npm run test:browser
npm run build
```

Browser tests use the installed Google Chrome application and start the Vite development server automatically on port 5173. Playwright retains a trace and screenshot when a browser test fails.
