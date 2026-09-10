# Aegean: game and feature guide

**Archipelago Edition · September 10, 2026**

Aegean is an original single-player browser city builder inspired by Ancient Greece and the settlement, production, and trade loop of Anno. Begin on Naxos, develop new social classes, explore a seeded archipelago, and complete eight chapters toward a lasting league of cities. This guide describes the current implementation; the original September 9 prototype had one island and four chapters. Its [V0 game guide](GAME_GUIDE_V0.md) is preserved separately.

## At a glance

| System | Implemented scope |
| --- | --- |
| Rulers | Pericles, Leonidas, Themistocles, Artemisia |
| Difficulty | Idyllic, Balanced, Rivalry |
| World | Seven named islands; seeded coastlines, forests, and rock deposits; 32, 40, or 48 tiles per side |
| Construction | 23 building types including the provided harbor; 22 selectable construction types |
| Economy | 15 resources, production chains, island specialties, trade, shared empire inventory |
| Society | Settlers, Citizens, Aristocrats; manual household upgrades and recurring needs |
| Knowledge | Nine technologies across Foundations, Polis, and Legacy branches |
| Religion | Four patrons, devotion, three faith ranks |
| Rivals | Two expanding leagues, relations, gifts, pacts, sea levies, peaceful island transfers |
| Campaign | Eight chapters, a monument victory, optional free play |
| Saving | Local versioned saves, older-save migration, stale-tab conflict protection |

## Found a campaign

Choose a ruler, difficulty, island size, and numeric world seed. Reusing the same seed and size recreates the same terrain under the current map generator. The reroll button chooses another seed. The seven island names and their regional specialties remain fixed while their terrain varies.

| Ruler | Perks |
| --- | --- |
| Pericles | Civic and Culture construction costs 20% less, rounded up per resource; agoras and academies produce one additional knowledge per cycle |
| Leonidas | Barracks provide 45 power instead of 30; every owned island gains five target-happiness points |
| Themistocles | Colonization costs 25% less; expeditions take 60 rather than 90 simulated seconds; fisheries produce one additional fish |
| Artemisia | Harbor sale prices increase 25%, rounded up per unit; gifts grant 25 rather than 20 relations; trade pacts cost 150 rather than 200 drachmae |

Household promotion costs are fixed rather than discounted by Pericles's construction perk.

| Difficulty | Starting supplies | Food demand per island, each cycle | Base tax factor when happiness is at least 40 | Rival action interval |
| --- | ---: | --- | ---: | ---: |
| Idyllic | 150% | One food unit per 14 residents, rounded up | 0.65 | 1,000 simulated seconds |
| Balanced | 100% | One food unit per 12 residents, rounded up | 0.55 | 700 simulated seconds |
| Rivalry | 75%, rounded down | One food unit per 10 residents, rounded up | 0.45 | 450 simulated seconds |

Compact islands use **32 × 32** tiles, Expansive **40 × 40**, and Epic **48 × 48**. This is the size of each island's map, including surrounding water.

On Balanced, Naxos starts with **650 drachmae, 150 timber, 100 stone, 40 wheat, and 50 bread**; all other resource stocks start at zero. There are twelve residents, 24 housing spaces, and 78 happiness. The settlement includes two homes, a woodcutter, wheat farm, agora, protected harbor, and roads. Difficulty scales starting resources, not this founding population or layout.

A useful opening is a third home, bakery, and reliable material production. The founding agora supplies the first research points. Research Masonry for quarrying and clay, then develop pottery and oil before promoting a household. Choose a patron in Civilization → Religion to begin earning devotion.

## Explore and settle the archipelago

Press **M** or open **Archipelago**. Select an island on the chart, then use **Sail to your island** or **Survey the coast** to view its detailed terrain. Surveying is available before ownership; construction and demolition require your ownership.

| Island | Initial owner | Specialty |
| --- | --- | --- |
| Naxos | You | Fertile: wheat and grapes gain +2 output per producer per cycle |
| Corinth | Corinthian League | Marble: quarries gain +2 stone |
| Rhodes | Rhodian League | Olive: groves gain +2 olives |
| Paros | Unclaimed | Marble |
| Melos | Unclaimed | Volcanic: iron mines gain +2 iron |
| Delos | Unclaimed | Fertile |
| Chios | Unclaimed | Olive |

To found another colony:

1. Research **Navigation** and build a **Shipyard** on a coastal tile of an owned island. Metallurgy lets you produce the tools it needs; importing tools is another option.
2. Select an unclaimed island on the archipelago chart and choose **Send a settling expedition**.
3. Pay the displayed cost. The base cost is **350 drachmae, 80 timber, 40 stone, and 10 tools**, modified by Themistocles and Poseidon's blessing.
4. Close the dialog and allow 90 simulated seconds to pass, or 60 with Themistocles. Pausing or leaving a dialog open also pauses the voyage.
5. On arrival, the island becomes yours with a harbor, Settler home, wheat farm, and six residents. Visit it to expand its settlement.

You can send expeditions to several different unclaimed islands concurrently if you can afford them. An island can have only one expedition on the way. Rivals do not claim a destination reserved by your expedition.

**All owned islands use one shared inventory.** Their producers continue running while you view another island, and their residents consume from the same stores. Transport is included: there are no cargo loading rules, shipping routes, warehouses, or individually controlled merchant ships. Each island still has its own buildings, population, housing capacity, and happiness. Agoras, temples, and theaters serve their own island.

## Construction catalog

Choose a category and card, then click an empty valid tile. The preview checks ownership, unlocks, terrain, and resources. The tool remains selected for repeated construction; select it again or press Escape to cancel. With no tool selected, click a building to inspect it. A building occupies one tile regardless of its artwork.

Costs below are the base values before ruler discounts. **D** = drachmae, **T** = timber, **S** = stone. Recipes are per **eight simulated seconds**, before ruler, biome, or patron bonuses. Building requirements use your empire totals unless a local service or tile is specified.

| Building | Base construction cost | Function / restrictions |
| --- | --- | --- |
| Stone road | 3 D, 1 T | Decorative streets |
| Hearth & home | 60 D, 12 T, 4 S | Settler home with 12 spaces; upgrade in place |
| Agora | 140 D, 30 T, 25 S | +10 local target happiness; produces 1 knowledge; supports Citizens |
| Trading harbor | Provided | Protected founding structure; supplied to every colony |
| Woodcutter | 65 D, 15 T | Produces 5 timber |
| Stone quarry | 80 D, 20 T | Produces 4 stone; Masonry |
| Wheat farm | 50 D, 15 T | Produces 6 wheat |
| Bakery | 100 D, 24 T, 12 S | 3 wheat → 4 bread |
| Olive grove | 70 D, 18 T | Produces 5 olives |
| Olive press | 130 D, 28 T, 20 S | 3 olives → 2 oil |
| Fishing wharf | 75 D, 20 T | Produces 5 fish; coastal tile |
| Clay pit | 90 D, 20 T | Produces 5 clay; Masonry |
| Pottery workshop | 140 D, 25 T, 20 S | 3 clay → 2 pottery; Ceramics |
| Vineyard | 110 D, 25 T | Produces 5 grapes; Viticulture |
| Winery | 180 D, 30 T, 25 S | 3 grapes → 2 wine; Viticulture |
| Iron mine | 150 D, 30 T, 25 S | Produces 4 iron; Metallurgy and a rock tile |
| Bronze & iron works | 210 D, 35 T, 35 S | 3 iron + 2 timber → 2 tools; Metallurgy |
| Academy | 260 D, 40 T, 50 S | 1 pottery → 3 knowledge; 24 empire residents |
| Theater | 320 D, 40 T, 80 S | +12 local target happiness and 20 influence; Civic life, 48 residents, one Citizen-or-higher household |
| Patron temple | 350 D, 50 T, 100 S | +20 local target happiness; 4 devotion with a patron; Sacred rites and one Citizen-or-higher household |
| Hoplite barracks | 200 D, 30 T, 35 S, 8 tools | 30 power, or 45 with Leonidas; Metallurgy |
| Shipyard | 240 D, 60 T, 30 S, 10 tools | 20 power and access to expeditions; Navigation and a coastal tile |
| Panhellenic monument | 1,800 D, 160 T, 320 S, 60 tools, 100 knowledge | 100 influence; Monumental architecture, 120 residents, three Aristocrat homes, faith rank III, and 100 knowledge in stock |

The research tree opens several industries. Other buildings are available from the start unless the table lists a requirement. Apart from coastal fisheries/shipyards and rocky iron mines, producers may occupy any buildable land. A woodcutter does not need an adjacent forest, and a quarry does not require a rock tile. Biome bonuses apply island-wide.

**Demolish** removes a building and returns half its effective construction cost, rounded down per resource. Upgraded homes also refund half their accumulated promotion costs. Founding harbors cannot be removed. Losing housing immediately limits the island population to its remaining capacity. Terrain scenery returns to cleared tiles.

There are no workforce assignments, maintenance charges, road-connectivity requirements, or service radii. Multiple agoras, temples, and theaters do not stack their same-type local happiness bonuses; productive and empire-stat contributions still apply per building.

## Production, food, and society

The fifteen stored resources are drachmae, timber, stone, wheat, bread, olives, oil, fish, clay, pottery, grapes, wine, iron, tools, and knowledge. Devotion is a separate religious-progress counter.

Raw producers run before processors; academies run after pottery production. A processor without sufficient inputs skips that cycle without spending them. The top bar and Imperial stores expose stocks; rate indicators predict the net change next cycle, including consumption and taxes, across your owned islands.

```mermaid
flowchart LR
    Farm[Wheat farm] --> Wheat --> Bakery --> Bread
    Fishery[Fishing wharf] --> Fish
    Bread --> Food[Shared food supply]
    Fish --> Food
    Wheat -->|2 wheat per food unit| Food
    Grove[Olive grove] --> Olives --> Press[Olive press] --> Oil
    Clay[Clay pit] --> Potter[Pottery workshop] --> Pottery
    Pottery --> Academy --> Knowledge
    Agora --> Knowledge
    Vineyard --> Grapes --> Winery --> Wine
    Mine[Iron mine] --> Iron --> Smithy[Bronze & iron works] --> Tools
    Timber --> Smithy
```

Food demand is calculated for each owned island using the difficulty divisor, rounded up, then added together. The empire eats **bread first, fish second, and two wheat per remaining food unit**. Food scarcity is assessed across the whole shared inventory; visiting or reordering islands does not determine who receives food.

### Three household tiers

Open **Civilization → Citizens** to see tier populations, needs, and the households on the current island. Locate or inspect a home and choose **Upgrade household** when its requirements are met. A promotion consumes materials and increases capacity; it does not instantly create the additional residents.

| Tier | Capacity per home | Tax contribution when its tier needs are supplied | Ongoing needs |
| --- | ---: | ---: | --- |
| Settlers | 12 | 1× | Food |
| Citizens | 18 | 1.6× | Food, local agora, oil, pottery |
| Aristocrats | 24 | 2.4× | Citizen needs plus wine, local theater, local temple |

Citizens and Aristocrats together consume one oil and one pottery per 36 such residents on each island, rounded up. Aristocrats additionally consume one wine per 24 residents on each island, rounded up. Households therefore create recurring demand for upgraded production chains.

**Settlers → Citizens:** Research Civic life, fill the home to twelve residents, maintain a local agora and sufficient food, and pay **120 drachmae, 25 timber, 10 pottery, and 6 oil**.

**Citizens → Aristocrats:** Research Philosophy, fill the home to eighteen residents, maintain a local agora, theater, and temple, reach faith rank II, supply food/oil/pottery, and pay **320 drachmae, 35 stone, 15 tools, and 12 wine**.

Homes change appearance when promoted: Citizen compounds gain a blue awning and larger plastered residence; Aristocrat villas gain columns and a courtyard pool. Residents are distributed proportionally across housing capacity for household occupancy and tier accounting.

Happiness moves toward a target by at most +4 or −6 each cycle. Food, local services, oil/wine reserves, Leonidas, and Apollo affect the target; unmet higher-tier needs reduce it. A fed island with satisfied tier needs and at least 55 happiness gains residents up to capacity. Hunger or unmet luxury needs stops growth and lowers happiness/income; it does not automatically demolish or downgrade homes.

Taxes combine residents' tier contributions with the difficulty factor. Unsatisfied higher-tier households contribute less, and happiness below 40 uses a lower factor of 0.20. Tax and population calculations occur each production cycle.

## Research tree

Open **Civilization → Research tree**. Knowledge comes from agoras and academies, with a one-time 20-knowledge bonus for each newly signed trade pact. Research spends stockpiled knowledge immediately and remains unlocked for the campaign. It has no research timer or queue.

| Technology | Knowledge | Prerequisites | Unlocks |
| --- | ---: | --- | --- |
| Masonry | 12 | None | Stone quarry, clay pit |
| Ceramics | 18 | Masonry | Pottery workshop |
| Civic life | 35 | Masonry | Citizen promotion, theater |
| Navigation | 45 | Masonry | Shipyard and settling expeditions |
| Metallurgy | 40 | Masonry | Iron mine, metalworks, barracks |
| Viticulture | 30 | Ceramics | Vineyard, winery |
| Sacred rites | 30 | Masonry | Patron temple; prerequisite for faith rank II |
| Philosophy | 90 | Civic life, Ceramics | Aristocrat promotion; prerequisite for faith rank III |
| Monumental architecture | 120 | Philosophy, Sacred rites, Metallurgy | Panhellenic monument |

An unlocked building can still require population, advanced households, religion, or a suitable tile. Its card and research panel explain the next unmet requirement.

## Religion and patronage

Choose one patron in **Civilization → Religion**. This choice is made once per campaign and immediately establishes rank I, **Hearth cult**. There is no payment for choosing a patron.

| Patron | Bonus at each faith rank |
| --- | --- |
| Athena | Each academy produces +1 knowledge per rank |
| Demeter | Each wheat farm produces +1 wheat per rank |
| Poseidon | Colony costs fall 5% per rank; each fishery produces +1 fish per rank |
| Apollo | Each owned island gains +3 target happiness per rank |

With a patron selected, each agora generates **1 devotion** and each temple **4 devotion** per cycle. Devotion accumulates separately from knowledge and is spent when advancing religion.

| Faith rank | Requirements and offerings |
| --- | --- |
| I — Hearth cult | Choose a patron |
| II — Civic cult | Sacred rites, one temple, 100 devotion, 250 drachmae, 12 oil |
| III — Panhellenic sanctuary | Philosophy, two temples, 250 devotion, 650 drachmae, 25 oil, 25 wine |

Temple counts for rank advancement are empire totals. Higher faith strengthens the existing patron's bonus. Rank II supports Aristocrat promotion; rank III is required for the final monument.

## Trade and rivals

The harbor exchange buys or sells **ten units** per transaction. Knowledge cannot be bought or sold. Transactions settle immediately. Displayed prices include Artemisia and trade-pact adjustments; each active pact lowers unit import prices by one drachma, while imports remain more expensive than exports.

The **Corinthian League**, led by Archon Dorian, and **Rhodian League**, led by Admiral Lysandra, gain power and prestige over time. At difficulty-dependent intervals they claim available shores, leaving at least two islands unclaimed while considering your reserved expeditions. Once further settlement is unavailable, a rival without a pact can charge a sea levy if your power is below theirs: up to 60 drachmae on Idyllic/Balanced, or 120 on Rivalry.

Use **Council** to improve relations:

- A gift costs 100 drachmae and adds 20 relations, or 25 for Artemisia, up to 100.
- At 60 relations, a pact costs 200 drachmae, or 150 for Artemisia. It prevents that rival's sea levies, improves import prices, grants 20 knowledge, and enables colony purchases.
- On the world chart, **Negotiate island transfer** purchases a pact partner's additional island for 1,400 drachmae and 30 tools. A rival always keeps its final island.

Empire power comes from barracks, shipyards, and population. Influence comes from population, temples, theaters, monuments, and pacts. Rival power and prestige are strategic indicators. There are no tactical battles, commanded military units, invasions, or a separate defeat countdown in this edition.

## The eight chapters

Complete all displayed requirements and claim the chapter reward once. Building and population requirements use your current empire; production totals and trade counts accumulate throughout the campaign. Imported goods do not count as produced goods. Chapters guide your development alongside the research, society, and religion requirements.

| Chapter | Requirements |
| --- | --- |
| I — A place to call home | 3 homes, 1 woodcutter, 1 wheat farm |
| II — Bread for the people | 1 bakery; 24 bread produced |
| III — The olive coast | 1 grove, 1 press; 12 oil produced; 1 harbor trade |
| IV — Artisans of the Aegean | 36 residents; 12 pottery and 12 tools produced; 1 Citizen-or-higher household |
| V — Beyond the horizon | 1 shipyard; 2 settled islands |
| VI — The age of reason | 1 academy; 60 knowledge produced; 1 theater; 1 trade pact; Philosophy |
| VII — A league of cities | 3 settled islands; 120 residents; 80 power; faith rank II |
| VIII — A legacy in marble | 1 monument; 156 residents; 80 empire happiness; 3 settled islands; 3 Aristocrat households; faith rank III |

Rewards provide drachmae and, in earlier chapters, materials for the next stage. The final reward is 2,000 drachmae. Claiming chapter VIII opens the victory screen; **Continue your reign** resumes free play with your empire intact.

## Controls and time

| Input | Action |
| --- | --- |
| Building card, then valid tile | Construct |
| Building tile, with no active tool | Inspect / see house promotion |
| Left- or middle-button drag | Pan |
| Mouse wheel / zoom buttons | Zoom |
| Home / map compass button | Fit the island in view |
| G | Toggle construction grid |
| M / Aegean wordmark | Open Archipelago |
| Escape | Cancel the tool or close the dialog |
| 1 / 2 / 3 / 4 | Select home / road / woodcutter / farm |
| Space outside buttons and form controls / pause button | Pause or resume |
| Speed button | Cycle 1×, 2×, 4× |

Use the archipelago chart to navigate between islands. Opening an owned island initially brings its settlement into view; camera reset fits the wider island. The current campaign layout does not show a minimap.

One game day is sixty simulated seconds. All dialogs, explicit pause, and a hidden browser page suspend simulation, including expeditions and rival activity. Closing a dialog resumes the prior running state. There is no offline catch-up. Summer is a fixed presentation setting, not a seasonal production model.

## Saving and compatibility

Aegean stores its campaign under `aegean-save-v2` in browser local storage. Actions save progress, a timer saves every fifteen seconds, the toolbar saves manually, and page-hide/visibility handlers attempt a final save. Camera, active tool, grid, pause, and speed are session settings; the active island is part of the saved campaign.

Save state includes all islands, ownership, buildings and household tiers, resources, research, religion, rivals, expeditions, elapsed simulation time, production totals, and campaign progress. Same-origin writes are serialized with Web Locks where supported and compare the loaded save before writing. If another tab has saved newer state, the stale tab pauses and displays **Load latest campaign** instead of overwriting it.

Original v1 saves can migrate into the archipelago while retaining their 24 × 24 legacy terrain; the original v1 key remains as a backup. Older v2 saves retain their prior map generator when they lack the new map-version marker. New seeded campaigns use the current generator. Save migration preserves established buildings and progress rather than regenerating the occupied island.

Saves belong to the current browser profile and origin, including hostname and port. Another browser, `localhost` instead of `127.0.0.1`, or a different port accesses different local storage. Clearing site data removes saves. An unreadable save opens campaign setup with a warning; it is not automatically replaced until you submit a new campaign. **Help → Start a new campaign** opens setup, whose submit action replaces the current v2 save.

## Implementation and verification

The game uses JavaScript modules, Canvas 2D, HTML/CSS, and Vite, with no backend. Landscapes, buildings, portraits, and symbols are drawn in code. Terrain and static scenery are cached per island/seed/map version; building changes and household promotions refresh the scene. Ocean and citizen animation continue separately.

| File | Responsibility |
| --- | --- |
| `src/simulation.js` | Seeded terrain, economy, society, research, religion, rivals, expeditions, campaign, save validation/migration |
| `src/renderer.js` | Isometric art, cache, camera, pointer handling, placement previews |
| `src/main.js` | Interface coordination, actions, focus, dialogs, simulation loop |
| `src/campaign-ui.js` | Setup, archipelago, diplomacy, stores/trading, help |
| `src/progression-ui.js` | Citizen needs/promotions, research tree, religion |
| `src/storage.js` | Queued save writes, conflict protection, legacy-key reads |
| `src/icons.js` | Icons, building cards, ruler portraits, deity medallions |
| `src/style.css`, `src/campaign.css` | Theme, responsive layouts, campaign/progression presentation |
| `tests/simulation.test.js` | Economy, campaign, seeded worlds, citizen/research/religion and migration regressions |
| `tests/storage.test.js` | Save conflicts, serialization, storage failures, replacement |
| `tests/game.spec.js` | Isolated Chrome campaign, controls, save, touch, and keyboard workflows |

Run `npm ci`, then `npm run dev`. Verification commands are `npm test`, `npm run test:browser`, and `npm run build`. Browser tests use installed Google Chrome and a configurable isolated test origin. See [CODE_REVIEW.md](CODE_REVIEW.md) for verification status and the original review's resolution record.

Desktop pointer-and-keyboard play is the primary target. The canvas still has no keyboard tile-navigation mode. Multiplayer, individually routed cargo, tactical combat, changing seasons, and workforce assignments are outside the implemented scope. The setting and ruler/deity bonuses are fictional game mechanics rather than a historical simulation.
