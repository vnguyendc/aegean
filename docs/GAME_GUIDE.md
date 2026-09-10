# Aegean: game and feature guide

**The Living Economy · September 10, 2026**

Aegean is an original single-player browser city builder inspired by Ancient Greece and the settlement, production, and trade loop of Anno. Begin on Naxos, develop new social classes, explore a seeded archipelago, and complete eight chapters toward a lasting league of cities. This guide describes the current implementation; the original September 9 prototype had one island and four chapters. Its [V0 game guide](GAME_GUIDE_V0.md) is preserved separately.

## At a glance

| System | Implemented scope |
| --- | --- |
| Rulers | Pericles, Leonidas, Themistocles, Artemisia |
| Difficulty | Idyllic, Balanced, Rivalry |
| World | Seven named islands; seeded coastlines, forests, and rock deposits; 32, 40, or 48 tiles per side |
| Construction | 24 building types including the provided harbor; 23 selectable construction types |
| Economy | 13 local goods, two shared currencies, production chains, finite warehouses, shipping routes, workforce and upkeep |
| City planning | Roads, civic service coverage, 1 × 1 / 2 × 2 / 3 × 3 footprints |
| Society | Settlers, Citizens, Aristocrats; manual household upgrades and recurring needs |
| Knowledge | Nine technologies across Foundations, Polis, and Legacy branches |
| Religion | Four patrons, devotion, three faith ranks |
| Rivals | Two expanding leagues, relations, gifts, pacts, sea levies, peaceful island transfers |
| Campaign | Eight chapters, a monument victory, optional free play |
| Saving | Local versioned saves, older-save migration, stale-tab conflict protection |

## Found a campaign

Choose a ruler, difficulty, island size, and numeric world seed. Reusing the same seed and size recreates the same terrain under the current map generator. The reroll button chooses another seed. The seven island names and core resource specialties remain fixed while terrain varies. Seeds can add wheat fertility to some secondary islands; inspect each island on the chart for its actual fertilities and deposits.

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

On Balanced, Naxos starts with **650 drachmae, 150 timber, 100 stone, 40 wheat, and 50 bread**; all other resource stocks start at zero. There are eighteen residents, 24 housing spaces, and 78 happiness. The settlement includes two homes, a woodcutter, wheat farm, agora, protected harbor, and roads. Difficulty scales starting resources, not this founding population or layout.

A useful opening is a third home and bakery connected to the founding road, followed by reliable material production. Use Economy to check the local balance before expanding; reserve space for larger footprints and keep Settler homes to staff basic industries. The founding agora supplies the first research points. Research Masonry for quarrying and clay, then develop pottery and oil before promoting a household. Choose a patron in Civilization → Religion to begin earning devotion.

## Explore and settle the archipelago

Press **M** or open **Archipelago**. Select an island on the chart, then use **Sail to your island** or **Survey the coast** to view its detailed terrain. Surveying is available before ownership; construction and demolition require your ownership.

| Island | Initial owner | Specialty |
| --- | --- | --- |
| Naxos | You | Fertile: wheat gains +2 output per producer per cycle |
| Corinth | Corinthian League | Marble: quarries gain +2 stone |
| Rhodes | Rhodian League | Olive: groves gain +2 olives |
| Paros | Unclaimed | Marble |
| Melos | Unclaimed | Volcanic: iron mines gain +2 iron |
| Delos | Unclaimed | Fertile |
| Chios | Unclaimed | Olive |

Crop permissions and mineral availability create reasons to expand:

| Island | Core crop fertilities | Mineral deposits |
| --- | --- | --- |
| Naxos | Wheat, olives | Stone, clay |
| Corinth | Wheat | Stone, clay, iron |
| Rhodes | Olives, grapes | Stone |
| Paros | Wheat | Stone, clay, iron |
| Melos | Olives | Stone, iron |
| Delos | Wheat, grapes | Stone, clay |
| Chios | Wheat, olives, grapes | Stone |

Some seeds add wheat to secondary islands. The chart always shows the actual permissions. Naxos cannot grow grapes or mine iron: import those goods or settle islands that can produce them.

To found another colony:

1. Research **Navigation** and build a road-connected, staffed **Shipyard** on a coastal tile of an owned island. Metallurgy lets you produce the tools it needs; importing tools is another option.
2. Select an unclaimed island on the archipelago chart, choose its departure port, and choose **Send a settling expedition**.
3. Pay the displayed cost. The base cost is **350 drachmae, 80 timber, 40 stone, 10 tools, and 20 bread**, modified by Themistocles and Poseidon's blessing.
4. Close the dialog and allow 90 simulated seconds to pass, or 60 with Themistocles. Pausing or leaving a dialog open also pauses the voyage.
5. On arrival, the island becomes yours with a harbor road, Settler home, six residents, and a wheat farm if its soil supports wheat. The expedition carries a portion of its paid timber, stone, tools, and bread as starting stores. Visit it to expand, establish a fishery or farm, and arrange supplies by sea.

You can send expeditions to several different unclaimed islands concurrently if you can afford them. An island can have only one expedition on the way. Rivals do not claim a destination reserved by your expedition.

## Local stores and automatic shipping

**Every island has its own physical inventory.** Construction, promotions, offerings, imports, exports, production inputs, and household needs use the relevant island’s stores. Coins and knowledge are shared. Production continues on all owned islands while you view another.

Each island begins with room for **200 of each good**. Every connected, unpaused warehouse adds another **200 per good**. Production and imports respect this limit; demolition refunds and chapter rewards can leave preserved stocks above capacity. Goods are never silently discarded to enforce the limit.

Open **Shipping** to commission a merchant ship at an operating shipyard. It costs **250 drachmae, 40 timber, and 12 tools** from that port. Each ship holds **60 goods**, each leg takes **45 simulated seconds**, and the fleet limit is 30 ships.

To create an automatic route:

1. Choose an unassigned ship and two different owned ports.
2. Choose one outbound good, the maximum load, and the amount to keep at its source.
3. Choose the return cargo and reserve, or set its load to zero for an empty return.
4. Create the route and close the dialog to resume time.

Ships load only available stock above the reserve, sail, unload, and repeat. Cargo remains aboard if the destination has no room. Pause orders and edits never discard goods already aboard: the current delivery finishes before the ship waits or follows revised orders. The fleet shows cargo, ports, status, and arrival time. Economy shows approaching cargo and ships waiting to unload at the selected island.

For example, exporting timber while keeping 40 on Naxos protects its construction supply; returning iron from Melos can feed metalworks on Naxos. You must still build the local receiving industry and provide its workers.

## Construction catalog

Choose a category and card, then click a valid site. The preview checks ownership, unlocks, the entire footprint, terrain, fertility, and local materials. The tool remains selected for repeated construction; select it again or press Escape to cancel. With no tool selected, click any occupied tile to inspect the building.

Homes, roads, harbors, and fisheries occupy **1 × 1** tile. Farms, groves, and vineyards occupy **3 × 3**, including their planted fields. Other new structures occupy **2 × 2**. Amber placement warns that a road connection is still needed; construction can proceed, but the building will not operate until connected.

Costs below are the base values before ruler discounts. **D** = drachmae, **T** = timber, **S** = stone. Recipes are per **eight simulated seconds**, before ruler, biome, or patron bonuses. Building requirements use your empire totals unless a local service or tile is specified.

| Building | Base construction cost | Function / restrictions |
| --- | --- | --- |
| Stone road | 3 D, 1 T | Connects homes and workplaces to the harbor network |
| Warehouse | 130 D, 30 T, 20 S | +200 storage per good while connected and unpaused; joins adjacent road branches |
| Hearth & home | 60 D, 12 T, 4 S | Settler home with 12 spaces; upgrade in place |
| Agora | 140 D, 30 T, 25 S | +10 local target happiness; produces 1 knowledge; supports Citizens |
| Trading harbor | Provided | Protected founding structure; supplied to every colony |
| Woodcutter | 65 D, 15 T | Produces 5 timber |
| Stone quarry | 80 D, 20 T | Produces 4 stone; Masonry, stone deposits, rocky anchor tile |
| Wheat farm | 50 D, 15 T | Produces 6 wheat; wheat fertility |
| Bakery | 100 D, 24 T, 12 S | 3 wheat → 4 bread |
| Olive grove | 70 D, 18 T | Produces 5 olives; olive fertility |
| Olive press | 130 D, 28 T, 20 S | 3 olives → 2 oil |
| Fishing wharf | 75 D, 20 T | Produces 5 fish; coastal tile |
| Clay pit | 90 D, 20 T | Produces 5 clay; Masonry, clay deposits, sandy anchor tile |
| Pottery workshop | 140 D, 25 T, 20 S | 3 clay → 2 pottery; Ceramics |
| Vineyard | 110 D, 25 T | Produces 5 grapes; Viticulture and grape fertility |
| Winery | 180 D, 30 T, 25 S | 3 grapes → 2 wine; Viticulture |
| Iron mine | 150 D, 30 T, 25 S | Produces 4 iron; Metallurgy, iron deposits, rocky anchor tile |
| Bronze & iron works | 210 D, 35 T, 35 S | 3 iron + 2 timber → 2 tools; Metallurgy |
| Academy | 260 D, 40 T, 50 S | 1 pottery → 3 knowledge; 24 empire residents |
| Theater | 320 D, 40 T, 80 S | +12 local target happiness and 20 influence; Civic life, 48 residents, one Citizen-or-higher household |
| Patron temple | 350 D, 50 T, 100 S | +20 local target happiness; 4 devotion with a patron; Sacred rites and one Citizen-or-higher household |
| Hoplite barracks | 200 D, 30 T, 35 S, 8 tools | 30 power, or 45 with Leonidas; Metallurgy |
| Shipyard | 240 D, 60 T, 30 S, 10 tools | 20 power and access to expeditions; Navigation and a coastal tile |
| Panhellenic monument | 1,800 D, 160 T, 320 S, 60 tools, 100 knowledge | 100 influence; Monumental architecture, 120 residents, three Aristocrat homes, faith rank III, and 100 knowledge in stock |

The research tree opens several industries. Other buildings are available from the start unless the table lists a requirement. Coastal and deposit conditions apply to the building’s anchor corner; every occupied tile must be on land and clear of other structures. A woodcutter does not consume forest tiles. Fertility and mineral permissions apply across the island, alongside its regional output bonus.

**Demolish** removes a building and returns half its effective construction cost, rounded down per resource. Upgraded homes also refund half their accumulated promotion costs. Founding harbors cannot be removed. Losing housing immediately limits the island population to its remaining capacity. Terrain scenery returns to cleared tiles.

Roads must form a continuous orthogonal path to the founding harbor. A building connects when any part of its footprint touches that path; connected warehouse footprints can bridge road branches. Disconnected homes do not supply workers or taxes.

Connected, unpaused agoras, temples, and staffed theaters cover homes within **eight tiles** of their center. Homes need their own road access as well as the relevant service coverage. Same-type happiness bonuses do not stack. Toggle **Road & service coverage** on the map or from an inspector: connected roads are teal, disconnected structures are amber, and civic coverage is tinted on the ground.

## Workforce, upkeep, and the production dashboard

Workers are assigned automatically within each island, from its road-connected households. Keep a mix of social classes: promoting every Settler home removes the labor pool for basic industries. Adding a new Settler home redistributes existing residents and lets you rebuild that workforce.

| Workplace group | Workers needed | Drachmae upkeep per cycle |
| --- | --- | --- |
| Woodcutter, wheat farm, fishery | 3 Settlers | 1 |
| Quarry, grove, bakery, press, clay pit, pottery workshop, vineyard, shipyard | 3 Settlers | 2 |
| Iron mine, metalworks | 4 Settlers | 2 |
| Academy, winery, theater, barracks | 3 Citizens | 2 |
| Agora | None | 1 |
| Temple, monument | None | 2 |
| Road, home, harbor, warehouse | None | 0 |

Aristocrats pay higher taxes but do not replace other citizen classes in their jobs. A workforce shortage slows eligible buildings proportionally; complete recipe batches still consume whole input amounts. Connected, unpaused workplaces incur upkeep even when short of materials or workers. A low treasury can further slow production. Select **Pause building** in an inspector or the industry dashboard to release workers and stop that building’s upkeep.

Open **Economy** and choose a settlement:

- The summary shows local taxes minus operating costs, storage capacity, and industries needing attention.
- Workforce cards show each class’s available residents, assignments, jobs, and shortages.
- **Supply ledger** shows local stock, production, consumption, net change per eight-second cycle, and a stock outlook. Food ration and input-shortage warnings show unmet demand even when empty stores prevent consumption.
- **Industry & labor** lists connection or input problems, efficiency, staffing, and upkeep, with pause/resume and locate controls.

Rates preview the next production cycle. Stock forecasts assume that same balance continues; they exclude future shipments and changing population, so use the separate arrival list when planning imports. Dialogs pause all time, including the dashboard and shipping window.

## Production, food, and society

The thirteen physical goods are timber, stone, wheat, bread, olives, oil, fish, clay, pottery, grapes, wine, iron, and tools. Drachmae and knowledge are shared empire currencies. Devotion is a separate religious-progress counter.

Raw producers run before processors; academies run after pottery production. A processor without sufficient local inputs waits without spending them. Physical output also waits if its warehouse has no room for the batch. Staffing shortages slow work proportionally, accumulating progress toward complete recipe batches. The top bar shows the viewed island’s physical stocks, while drachmae and knowledge remain shared.

```mermaid
flowchart LR
    Farm[Wheat farm] --> Wheat --> Bakery --> Bread
    Fishery[Fishing wharf] --> Fish
    Bread --> Food[Local food supply]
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

Food demand is calculated and paid separately on each owned island using the difficulty divisor, rounded up. Residents eat **bread first, fish second, and two wheat per remaining food unit**. Goods on another island or aboard a ship cannot feed them until delivered.

### Three household tiers

Open **Civilization → Citizens** to see tier populations, needs, and the households on the current island. Locate or inspect a home and choose **Upgrade household** when its requirements are met. A promotion consumes materials and increases capacity; it does not instantly create the additional residents.

| Tier | Capacity per home | Tax contribution when its tier needs are supplied | Ongoing needs |
| --- | ---: | ---: | --- |
| Settlers | 12 | 1× | Food |
| Citizens | 18 | 1.6× | Food, local agora, oil, pottery |
| Aristocrats | 24 | 2.4× | Citizen needs plus wine, local theater, local temple |

Citizens and Aristocrats together consume one oil and one pottery per 36 such residents on each island, rounded up. Aristocrats additionally consume one wine per 24 residents on each island, rounded up. Households therefore create recurring demand for upgraded production chains.

**Settlers → Citizens:** Research Civic life, fill the home to twelve residents, maintain road access, local agora coverage, and sufficient local food, and pay **120 drachmae, 25 timber, 10 pottery, and 6 oil**.

**Citizens → Aristocrats:** Research Philosophy, fill the home to eighteen residents, maintain road access and local agora, theater, and temple coverage, reach faith rank II, supply food/oil/pottery, and pay **320 drachmae, 35 stone, 15 tools, and 12 wine**.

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

Open **Archipelago → Council** to improve relations:

- A gift costs 100 drachmae and adds 20 relations, or 25 for Artemisia, up to 100.
- At 60 relations, a pact costs 200 drachmae, or 150 for Artemisia. It prevents that rival's sea levies, improves import prices, grants 20 knowledge, and enables colony purchases.
- On the world chart, **Negotiate island transfer** purchases a pact partner's additional island for 1,400 drachmae and 30 tools. Choose which owned warehouse supplies the tools. A rival always keeps its final island.

Empire power comes from connected, unpaused barracks and shipyards, weighted by their staffing, plus population. Influence comes from population, connected and unpaused temples, theaters and monuments, and pacts; theater staffing affects its contribution. Rival power and prestige are strategic indicators. There are no tactical battles, commanded military units, invasions, or a separate defeat countdown in this edition.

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

Rewards provide drachmae and, in earlier chapters, materials for the next stage. Physical rewards go to the active owned island, or the capital while you survey foreign shores. The final reward is 2,000 drachmae. Claiming chapter VIII opens the victory screen; **Continue your reign** resumes free play with your empire intact.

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

Aegean stores its campaign under `aegean-save-v3` in browser local storage. Actions save progress, a timer saves every fifteen seconds, the toolbar saves manually, and page-hide/visibility handlers attempt a final save. Camera, active tool, grid, pause, and speed are session settings; the active island is part of the saved campaign.

Save state includes all islands, ownership, local inventories, building footprints and paused state, household tiers, work progress, ships and cargo, route orders, research, religion, rivals, expeditions, elapsed simulation time, production totals, and campaign progress. Same-origin writes are serialized with Web Locks where supported and compare the loaded save before writing. If another tab has saved newer state, the stale tab pauses and displays **Load latest campaign** instead of overwriting it.

Both v1 and v2 saves migrate to v3. Earlier keys remain untouched as backups. Old buildings keep their one-tile footprints and established access, including old crop sites, so upgrading the game does not invalidate an existing city. New construction follows the new rules. Shared physical stock moves to the capital, with small starter allocations transferred to existing colonies and voyages without duplicating goods. Stock above the new capacity is preserved; production waits until room becomes available. Original v1 islands retain their 24 × 24 terrain, and v2 islands retain their saved map version.

Saves belong to the current browser profile and origin, including hostname and port. Another browser, `localhost` instead of `127.0.0.1`, or a different port accesses different local storage. Clearing site data removes saves. An unreadable save opens campaign setup with a warning; it is not automatically replaced until you submit a new campaign. **Help → Start a new campaign** opens setup, whose submit action replaces the current v3 save.

## Implementation and verification

The game uses JavaScript modules, Canvas 2D, HTML/CSS, and Vite, with no backend. Landscapes, buildings, portraits, and symbols are drawn in code. Terrain and static scenery are cached per island/seed/map version; building changes and household promotions refresh the scene. Ocean and citizen animation continue separately.

| File | Responsibility |
| --- | --- |
| `src/simulation.js` | Seeded terrain, economy, society, research, religion, rivals, expeditions, campaign, save validation/migration |
| `src/economy.js` | Physical goods, shipping constants, island specialization, workforce allocation |
| `src/planning.js` | Footprints, occupancy, road networks, civic coverage |
| `src/economy-ui.js` | Supply ledger, industry dashboard, planning inspector, merchant route controls |
| `src/renderer.js` | Isometric art, cache, camera, pointer handling, placement previews |
| `src/main.js` | Interface coordination, actions, focus, dialogs, simulation loop |
| `src/campaign-ui.js` | Setup, archipelago, diplomacy, stores/trading, help |
| `src/progression-ui.js` | Citizen needs/promotions, research tree, religion |
| `src/storage.js` | Queued save writes, conflict protection, legacy-key reads |
| `src/icons.js` | Icons, building cards, ruler portraits, deity medallions |
| `src/style.css`, `src/campaign.css`, `src/economy.css` | Theme, responsive layouts, campaign/progression presentation |
| `tests/simulation.test.js` | Seeded worlds, core economy, society/research/religion and migration regressions |
| `tests/economy.test.js` | Footprints, networks, staffing, capacity, merchant routes, cargo and report accounting |
| `tests/campaign.test.js` | All 48 ruler/difficulty/patron combinations reach victory with earned resources and actual shipping |
| `tests/storage.test.js` | Save conflicts, serialization, storage failures, replacement |
| `tests/game.spec.js` | Isolated Chrome campaign, controls, save, touch, and keyboard workflows |

Run `npm ci`, then `npm run dev`. Verification commands are `npm test`, `npm run test:browser`, and `npm run build`. Browser tests use installed Google Chrome and a configurable isolated test origin. See [CODE_REVIEW.md](CODE_REVIEW.md) for verification status and the original review's resolution record.

Desktop pointer-and-keyboard play is the primary target. The canvas still has no keyboard tile-navigation mode. Multiplayer, manual ship steering, tactical combat, changing seasons, and individual worker pathfinding are outside the implemented scope. The setting and ruler/deity bonuses are fictional game mechanics rather than a historical simulation.
