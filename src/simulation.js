import { footprintSize, footprintTiles, buildingAt, islandPlan } from './planning.js';
import { PHYSICAL_RESOURCES, SHIP_CAPACITY, SHIP_COST, SHIPPING_TIME, emptyInventory, specialization, allocateWorkforce } from './economy.js';
export { PHYSICAL_RESOURCES, SHIP_CAPACITY, SHIP_COST, SHIPPING_TIME } from './economy.js';
export const MAP_SIZE = 24;
export const RESOURCE_KEYS = ['coins', 'wood', 'stone', 'grain', 'bread', 'olives', 'oil', 'fish', 'clay', 'pottery', 'grapes', 'wine', 'iron', 'tools', 'knowledge'];
export const PRODUCTION_INTERVAL = 8;
export const PRICES = {
  wood: { buy: 5, sell: 2 }, stone: { buy: 6, sell: 3 }, grain: { buy: 3, sell: 1 },
  bread: { buy: 7, sell: 3 }, olives: { buy: 4, sell: 2 }, oil: { buy: 12, sell: 7 },
  fish: { buy: 6, sell: 2 }, clay: { buy: 5, sell: 2 }, pottery: { buy: 14, sell: 7 },
  grapes: { buy: 5, sell: 2 }, wine: { buy: 16, sell: 8 }, iron: { buy: 9, sell: 4 }, tools: { buy: 22, sell: 11 },
};
export const RULERS = {
  pericles: { name: 'Pericles', title: 'The visionary', description: 'Let learning and civic life shape your empire.', perk: 'Civic and culture buildings cost 20% less. Agoras and academies produce +1 knowledge.', color: '#69bbb5' },
  leonidas: { name: 'Leonidas', title: 'The guardian', description: 'Build a steadfast league of protected cities.', perk: 'Barracks provide 50% more power. Every island gains +5 happiness.', color: '#d98365' },
  themistocles: { name: 'Themistocles', title: 'The navigator', description: 'An empire connected by the wine-dark sea.', perk: 'Colonies cost 25% less and arrive in 60s instead of 90s. Fisheries produce +1 fish.', color: '#73a9d4' },
  artemisia: { name: 'Artemisia', title: 'The diplomat', description: 'Turn trade and alliances into lasting influence.', perk: 'Harbor sale prices +25%. Gifts grant +25 relation; pacts cost 150 drachmae.', color: '#caa1d2' },
};
export const DIFFICULTIES = {
  easy: { name: 'Idyllic', description: 'Generous supplies, lighter food needs, and patient rivals.', supplies: 1.5, food: 14, tax: 0.65, rivalInterval: 1000 },
  normal: { name: 'Balanced', description: 'A measured contest of trade, growth, and island expansion.', supplies: 1, food: 12, tax: 0.55, rivalInterval: 700 },
  hard: { name: 'Rivalry', description: 'Scarce supplies, hungrier cities, and faster rival expansion.', supplies: 0.75, food: 10, tax: 0.45, rivalInterval: 450 },
};
export const WORLD_SIZES = {
  small: { name: 'Compact', size: 32, description: 'Seven islands, each on a 32 × 32 map.' },
  medium: { name: 'Expansive', size: 40, description: 'Seven islands, each on a 40 × 40 map.' },
  large: { name: 'Epic', size: 48, description: 'Seven islands, each on a 48 × 48 map.' },
};
export const CITIZEN_TIERS = {
  1: { name: 'Settlers', description: 'Founding families need food and shelter.', capacity: 12, tax: 1, needs: ['Food'] },
  2: { name: 'Citizens', description: 'Prosperous citizens expect an agora, olive oil, and pottery.', capacity: 18, tax: 1.6, needs: ['Food', 'Agora', 'Olive oil', 'Pottery'] },
  3: { name: 'Aristocrats', description: 'Leading households seek wine, theater, and an established civic religion.', capacity: 24, tax: 2.4, needs: ['Food', 'Agora', 'Olive oil', 'Pottery', 'Wine', 'Theater', 'Temple'] },
};
export const RESEARCH = {
  masonry: { name: 'Masonry', description: 'Work stone and clay to establish permanent industry.', cost: { knowledge: 12 }, prerequisites: [], unlocks: ['quarry', 'claypit'], era: 'Foundations' },
  pottery: { name: 'Ceramics', description: 'Fire clay into household goods and teaching materials.', cost: { knowledge: 18 }, prerequisites: ['masonry'], unlocks: ['potter'], era: 'Foundations' },
  civicLife: { name: 'Civic life', description: 'Promote Settlers to Citizens and establish theaters.', cost: { knowledge: 35 }, prerequisites: ['masonry'], unlocks: ['theater'], era: 'Polis' },
  navigation: { name: 'Navigation', description: 'Build shipyards and send settlers across the Aegean.', cost: { knowledge: 45 }, prerequisites: ['masonry'], unlocks: ['shipyard'], era: 'Polis' },
  metallurgy: { name: 'Metallurgy', description: 'Mine iron, craft tools, and equip hoplite garrisons.', cost: { knowledge: 40 }, prerequisites: ['masonry'], unlocks: ['mine', 'smithy', 'barracks'], era: 'Polis' },
  viticulture: { name: 'Viticulture', description: 'Establish vineyards and wineries for sophisticated households.', cost: { knowledge: 30 }, prerequisites: ['pottery'], unlocks: ['vineyard', 'winery'], era: 'Polis' },
  priesthood: { name: 'Sacred rites', description: 'Build temples and develop your patron’s civic cult.', cost: { knowledge: 30 }, prerequisites: ['masonry'], unlocks: ['temple'], era: 'Polis' },
  philosophy: { name: 'Philosophy', description: 'Promote Citizens to Aristocrats and prepare a Panhellenic sanctuary.', cost: { knowledge: 90 }, prerequisites: ['civicLife', 'pottery'], unlocks: [], era: 'Legacy' },
  architecture: { name: 'Monumental architecture', description: 'Crown a mature aristocratic society with a great monument.', cost: { knowledge: 120 }, prerequisites: ['philosophy', 'priesthood', 'metallurgy'], unlocks: ['monument'], era: 'Legacy' },
};
export const DEITIES = {
  athena: { name: 'Athena', title: 'Wisdom & craft', description: 'The protector of learning and civic ambition.', perk: 'Academies produce +1 knowledge per faith level.' },
  poseidon: { name: 'Poseidon', title: 'Sea & passage', description: 'The keeper of the sea lanes that bind your islands.', perk: 'Colonization costs 5% less per faith level; fisheries produce +1 fish per level.' },
  demeter: { name: 'Demeter', title: 'Harvest & abundance', description: 'The guardian of fields and the nourishment of your people.', perk: 'Wheat farms produce +1 grain per faith level.' },
  apollo: { name: 'Apollo', title: 'Harmony & the arts', description: 'The patron of music, celebration, and flourishing communities.', perk: 'Every island gains +3 happiness per faith level.' },
};
const HOUSE_UPGRADE_COSTS = { 2: { coins: 120, wood: 25, pottery: 10, oil: 6 }, 3: { coins: 320, stone: 35, tools: 15, wine: 12 } };
const FAITH_LEVELS = ['No patron', 'Hearth cult', 'Civic cult', 'Panhellenic sanctuary'];

const definition = (name, category, description, cost, inputs = {}, outputs = {}, population = 0, requires = {}) =>
  ({ name, category, description, cost, inputs, outputs, population, size: 1, requires });
export const BUILDINGS = {
  road: definition('Stone road', 'Civic', 'Connect homes and workplaces to the harbor or a connected warehouse.', { coins: 3, wood: 1 }),
  house: definition('Hearth & home', 'Civic', 'A Settler home for 12 people. Upgrade to Citizens (18) and Aristocrats (24).', { coins: 60, wood: 12, stone: 4 }, {}, {}, 12),
  lumber: definition('Woodcutter', 'Production', 'Produces 5 timber every 8 seconds.', { coins: 65, wood: 15 }, {}, { wood: 5 }),
  quarry: definition('Stone quarry', 'Production', 'Produces 4 stone. Marble islands yield +2 stone.', { coins: 80, wood: 20 }, {}, { stone: 4 }),
  farm: definition('Wheat farm', 'Production', 'Produces 6 grain. Fertile islands yield +2 grain.', { coins: 50, wood: 15 }, {}, { grain: 6 }),
  bakery: definition('Bakery', 'Production', 'Turns 3 grain into 4 bread. Citizens prefer bread over fish and grain.', { coins: 100, wood: 24, stone: 12 }, { grain: 3 }, { bread: 4 }),
  olive: definition('Olive grove', 'Production', 'Produces 5 olives. Olive islands yield +2 olives.', { coins: 70, wood: 18 }, {}, { olives: 5 }),
  press: definition('Olive press', 'Production', 'Turns 3 olives into 2 olive oil. Oil improves happiness.', { coins: 130, wood: 28, stone: 20 }, { olives: 3 }, { oil: 2 }),
  market: definition('Agora', 'Civic', 'Improves island happiness by 10 and produces 1 knowledge per cycle. Supports Citizens.', { coins: 140, wood: 30, stone: 25 }, {}, { knowledge: 1 }),
  temple: definition('Patron temple', 'Culture', 'Improves island happiness by 20 and produces 4 devotion per cycle for your patron.', { coins: 350, wood: 50, stone: 100 }, {}, {}, 0, { tier: 2, homes: 1 }),
  harbor: definition('Trading harbor', 'Civic', 'The hub of this island’s road network, local stores, and harbor trade.', { coins: 0 }),
  fisher: { ...definition('Fishing wharf', 'Production', 'Produces 5 fish on a coastal tile. Fish feed citizens.', { coins: 75, wood: 20 }, {}, { fish: 5 }), coastal: true },
  claypit: definition('Clay pit', 'Production', 'Produces 5 clay for pottery workshops.', { coins: 90, wood: 20 }, {}, { clay: 5 }),
  potter: definition('Pottery workshop', 'Production', 'Turns 3 clay into 2 pottery. Pottery supports schools.', { coins: 140, wood: 25, stone: 20 }, { clay: 3 }, { pottery: 2 }),
  vineyard: definition('Vineyard', 'Production', 'Produces 5 grapes. Fertile islands yield +2 grapes.', { coins: 110, wood: 25 }, {}, { grapes: 5 }),
  winery: definition('Winery', 'Production', 'Turns 3 grapes into 2 wine. Wine improves happiness.', { coins: 180, wood: 30, stone: 25 }, { grapes: 3 }, { wine: 2 }),
  mine: { ...definition('Iron mine', 'Production', 'Requires a rocky tile. Produces 4 iron; volcanic islands yield +2.', { coins: 150, wood: 30, stone: 25 }, {}, { iron: 4 }), terrains: ['rock'] },
  smithy: definition('Bronze & iron works', 'Production', 'Turns 3 iron and 2 timber into 2 tools.', { coins: 210, wood: 35, stone: 35 }, { iron: 3, wood: 2 }, { tools: 2 }),
  school: definition('Academy', 'Culture', 'Turns 1 pottery into 3 knowledge. Requires 24 empire citizens.', { coins: 260, wood: 40, stone: 50 }, { pottery: 1 }, { knowledge: 3 }, 0, { population: 24 }),
  theater: definition('Theater', 'Culture', 'Improves island happiness by 12 and provides 20 influence. Requires 48 citizens.', { coins: 320, wood: 40, stone: 80 }, {}, {}, 0, { population: 48, tier: 2, homes: 1 }),
  barracks: definition('Hoplite barracks', 'Military', 'Adds 30 power to protect your standing among rivals.', { coins: 200, wood: 30, stone: 35, tools: 8 }),
  shipyard: { ...definition('Shipyard', 'Military', 'Coastal shipyard unlocks colonization and provides 20 naval power.', { coins: 240, wood: 60, stone: 30, tools: 10 }), coastal: true },
  warehouse: definition('Warehouse', 'Civic', 'Adds 200 storage per good when connected to the harbor. Its footprint can connect road branches.', { coins: 130, wood: 30, stone: 20 }),
  monument: definition('Panhellenic monument', 'Culture', 'A lasting wonder and 100 influence. Requires 120 citizens and 100 knowledge.', { coins: 1800, wood: 160, stone: 320, tools: 60, knowledge: 100 }, {}, {}, 0, { population: 120, knowledge: 100, tier: 3, homes: 3, religion: 3 }),
};

for (const [type, building] of Object.entries(BUILDINGS)) {
  building.size = ['farm', 'olive', 'vineyard'].includes(type) ? 3 : ['road', 'house', 'harbor', 'fisher'].includes(type) ? 1 : 2;
  building.workforce = { tier: ['school', 'winery', 'theater', 'barracks'].includes(type) ? 2 : 1, required: ['road', 'house', 'harbor', 'market', 'temple', 'warehouse', 'monument'].includes(type) ? 0 : ['mine', 'smithy'].includes(type) ? 4 : 3 };
  building.upkeep = ['road', 'house', 'harbor', 'warehouse'].includes(type) ? 0 : ['farm', 'lumber', 'fisher', 'market'].includes(type) ? 1 : 2;
  building.serviceRadius = ['market', 'temple', 'theater'].includes(type) ? 8 : 0;
}

const LIMIT = 1_000_000_000;
const emptyResources = () => Object.fromEntries(RESOURCE_KEYS.map(key => [key, 0]));
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const owns = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
const playerIslands = state => state.islands.filter(island => island.owner === 'player');
const countOn = (island, type) => island.buildings.filter(building => building.type === type).length;
const houseTier = building => building.tier ?? 1;
const capacityOn = island => island.buildings.filter(building => building.type === 'house').reduce((sum, building) => sum + CITIZEN_TIERS[houseTier(building)].capacity, 0);
const tierHomes = (state, tier) => playerIslands(state).reduce((sum, island) => sum + island.buildings.filter(building => building.type === 'house' && houseTier(building) >= tier).length, 0);
const buildingResearch = type => Object.keys(RESEARCH).find(id => RESEARCH[id].unlocks.includes(type));
export const getActiveIsland = state => state.islands.find(island => island.id === state.activeIslandId) || state.islands[0];
export const getBuildingCount = (state, type, island) => island ? countOn(island, type) : playerIslands(state).reduce((sum, item) => sum + countOn(item, type), 0);
export const getPopulationCapacity = (state, island) => island ? capacityOn(island) : playerIslands(state).reduce((sum, item) => sum + capacityOn(item), 0);

export const getBuildingFootprint = buildingOrType => footprintSize(buildingOrType, BUILDINGS);
export const getBuildingAt = (island, x, y) => buildingAt(island, x, y, BUILDINGS);
export const getIslandSpecialization = island => specialization(island);
export function getLocalResources(state, island = getActiveIsland(state)) { return { ...island.inventory, ...state.resources }; }
export function getEmpireResources(state) {
  const result = { ...emptyInventory(), ...state.resources };
  for (const island of playerIslands(state)) for (const key of PHYSICAL_RESOURCES) result[key] += island.inventory[key];
  return result;
}
function getPlan(island) {
  let allocation;
  return islandPlan(island, BUILDINGS, getTile, (building, connectedIds) => {
    if (!BUILDINGS[building.type].workforce.required) return true;
    allocation ||= allocateWorkforce(houseCensus(island), island.buildings, BUILDINGS, connectedIds);
    return allocation.ratios[BUILDINGS[building.type].workforce.tier] > 0;
  });
}
export function getStorageCapacity(state, island = getActiveIsland(state)) {
  const connected = getPlan(island).connectedBuildingIds;
  return 200 + island.buildings.filter(building => building.type === 'warehouse' && !building.paused && connected.includes(building.id)).length * 200;
}
export function getPlanningOverlay(state, island = getActiveIsland(state)) {
  const { hasService, ...plan } = getPlan(island);
  const traits = specialization(island), deposits = [];
  for (let y = 0; y < island.size; y++) for (let x = 0; x < island.size; x++) {
    const terrain = getTile(x, y, island).terrain;
    if (terrain === 'rock') for (const resource of traits.deposits.filter(key => key !== 'clay')) deposits.push({ x, y, resource });
    if (terrain === 'sand' && traits.deposits.includes('clay')) deposits.push({ x, y, resource: 'clay' });
  }
  return { ...plan, deposits, fertilities: traits.fertilities };
}
export const getIslandLogistics = getPlanningOverlay;
function siteRequirement(type, island, building) {
  const traits = specialization(island), crop = { farm: 'grain', olive: 'olives', vineyard: 'grapes' }[type];
  if (building?.legacyAccess) return '';
  if (crop && !traits.fertilities.includes(crop)) return `This island has no ${crop} fertility. Import it or settle a suitable island.`;
  const deposit = { quarry: 'stone', claypit: 'clay', mine: 'iron' }[type];
  if (deposit && !traits.deposits.includes(deposit)) return `This island has no ${deposit} deposits.`;
  return '';
}
export function getPlacementStatus(state, type, x, y, island = getActiveIsland(state)) {
  const available = getBuildingAvailability(state, type, island);
  const fail = reason => ({ ok: false, reason, message: reason, footprint: BUILDINGS[type]?.size || 1, connected: false, warnings: [] });
  if (!available.available) return fail(available.reason);
  const building = { id: -1, type, x, y, footprint: BUILDINGS[type].size };
  for (const tile of footprintTiles(building, BUILDINGS)) {
    if (!getTile(tile.x, tile.y, island).buildable) return fail('The entire building footprint must be on land.');
    if (getBuildingAt(island, tile.x, tile.y)) return fail('Another building occupies part of this footprint.');
  }
  const site = siteRequirement(type, island);
  if (site) return fail(site);
  const tile = getTile(x, y, island);
  if (BUILDINGS[type].coastal && !tile.coastal) return fail('Place the building’s corner on a coastal tile beside the sea.');
  if (['mine', 'quarry'].includes(type) && tile.terrain !== 'rock') return fail('Place this building’s corner on a rocky deposit.');
  if (type === 'claypit' && tile.terrain !== 'sand') return fail('Clay pits need a sandy coastal deposit.');
  const cost = getBuildingCost(state, type);
  if (!canPay(state, cost, island)) return fail(`Not enough ${Object.entries(cost).filter(([key, amount]) => getLocalResources(state, island)[key] < amount).map(([key]) => key).join(' or ')} on ${island.name}.`);
  const connected = getPlan({ ...island, buildings: [...island.buildings, building] }).connectedBuildingIds.includes(-1);
  return { ok: true, reason: '', message: '', footprint: building.footprint, connected, warnings: connected || type === 'road' ? [] : ['Connect this building to the harbor with roads before it can operate.'] };
}
function islandOperation(state, island) {
  const plan = getPlan(island), census = houseCensus(island);
  const allocation = allocateWorkforce(census, island.buildings, BUILDINGS, plan.connectedBuildingIds);
  const capacity = 200 + island.buildings.filter(building => building.type === 'warehouse' && !building.paused && plan.connectedBuildingIds.includes(building.id)).length * 200;
  const statuses = island.buildings.map(building => {
    const definition = BUILDINGS[building.type], workers = definition.workforce;
    const connected = plan.connectedBuildingIds.includes(building.id);
    const staffing = workers.required ? allocation.ratios[workers.tier] : 1;
    const site = siteRequirement(building.type, island, building);
    const inputsReady = canPay(state, definition.inputs, island);
    const room = Object.entries(definition.outputs).every(([key, amount]) => !PHYSICAL_RESOURCES.includes(key) || island.inventory[key] + outputFor(state, island, building.type, key, amount) <= capacity);
    const baseEfficiency = !building.paused && connected && !site ? staffing : 0;
    const efficiency = inputsReady && room ? baseEfficiency : 0;
    const reason = building.paused ? 'Paused by you' : !connected ? 'No road connection' : site || (!room ? 'Storage full' : !inputsReady ? 'Waiting for local inputs' : !staffing ? `No ${CITIZEN_TIERS[workers.tier].name} workers` : staffing < 1 ? 'Workforce shortage' : 'Operating');
    return { id: building.id, connected, legacyAccess: Boolean(building.legacyAccess), paused: Boolean(building.paused), operating: efficiency > 0, efficiency, baseEfficiency, status: reason, reason, workers: { tier: workers.tier, required: workers.required, assigned: workers.required * baseEfficiency }, upkeep: !building.paused && connected ? definition.upkeep : 0, inputs: { ...definition.inputs }, outputs: { ...definition.outputs }, coverage: Object.fromEntries(['market', 'temple', 'theater'].map(type => [type, plan.hasService(building, type)])) };
  });
  return { plan, census, allocation, capacity, statuses };
}
export function getBuildingStatus(state, id, island = getActiveIsland(state)) { return getEconomyReport(state, island).statuses.find(building => building.id === id) || null; }
export function toggleBuilding(state, id) {
  const island = getActiveIsland(state), building = island.buildings.find(item => item.id === id);
  if (island.owner !== 'player' || !building || ['house', 'road', 'harbor'].includes(building.type)) return { ok: false, message: 'Choose an owned workplace to pause.' };
  building.paused = !building.paused;
  return { ok: true, message: `${BUILDINGS[building.type].name} ${building.paused ? 'paused. Workers and upkeep released.' : 'resumed.'}` };
}

const terrainParameters = new WeakMap();
function mapParameters(island) {
  const key = `${island.seed}:${island.size}:${island.biome}`;
  const cached = terrainParameters.get(island);
  if (cached?.key === key) return cached;
  const random = salt => { const value = Math.sin((island.seed + salt * 7919) * 0.0174533) * 43758.5453; return value - Math.floor(value); };
  const patch = (salt, radius) => {
    const angle = random(salt) * Math.PI * 2;
    const distance = 3 + random(salt + 1) * 3.8;
    return { x: 11.5 + Math.cos(angle) * distance, y: 11.5 + Math.sin(angle) * distance, radius: radius + random(salt + 2) * 1.2 };
  };
  const params = { key, phase: random(1) * Math.PI * 2, phase2: random(2) * Math.PI * 2, stretch: 0.9 + random(3) * 0.18,
    rocks: [patch(10, island.biome === 'volcanic' || island.biome === 'marble' ? 2.4 : 1.8), patch(20, 1.2)],
    forests: [patch(30, island.biome === 'olive' ? 3 : 2.3), patch(40, 1.8)],
  };
  terrainParameters.set(island, params);
  return params;
}
function terrainAt(x, y, island) {
  const size = island?.size || MAP_SIZE;
  if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= size || y >= size) return 'water';
  const legacy = !island || island.legacy;
  if (legacy) {
    const distance = Math.hypot(x - 11.5, (y - 11.5) * 1.03);
    const radius = 10.2 + 0.55 * Math.sin(y * 0.9) + 0.35 * Math.cos(x * 0.7);
    if (distance > radius) return 'water';
    if (distance > radius - 1.15) return 'sand';
    if ((x - 15) ** 2 + (y - 6) ** 2 < 11 || (x - 18) ** 2 + (y - 15) ** 2 < 5) return 'rock';
    if ((x - 7) ** 2 + (y - 7) ** 2 < 14 || (x - 14) ** 2 + (y - 17) ** 2 < 15) return 'forest';
    return 'grass';
  }
  const unit = size / 24;
  const px = (x + 0.5) / unit - 0.5, py = (y + 0.5) / unit - 0.5;
  if (island.mapVersion !== 2) {
    const phase = (island.seed % 997) / 159;
    const distance = Math.hypot(px - 11.5, (py - 11.5) * 1.03);
    const radius = 10.2 + 0.55 * Math.sin(py * 0.9 + phase) + 0.35 * Math.cos(px * 0.7 - phase);
    if (distance > radius) return 'water';
    if (distance > radius - 1.15) return 'sand';
    if ((px - 15) ** 2 + (py - 6) ** 2 < 11 || (px - 18) ** 2 + (py - 15) ** 2 < 5) return 'rock';
    if ((px - 7) ** 2 + (py - 7) ** 2 < 14 || (px - 14) ** 2 + (py - 17) ** 2 < 15) return 'forest';
    return 'grass';
  }
  const params = mapParameters(island);
  const dx = px - 11.5, dy = (py - 11.5) * params.stretch;
  const angle = Math.atan2(dy, dx);
  const distance = Math.hypot(dx, dy);
  const radius = 9.0 + 1.2 * Math.sin(angle * 3 + params.phase) + 0.7 * Math.sin(angle * 5 + params.phase2) + 0.35 * Math.sin(angle * 7 - params.phase);
  if (distance > radius) return 'water';
  if (distance > radius - 0.85) return 'sand';
  if (params.rocks.some(patch => (px - patch.x) ** 2 + (py - patch.y) ** 2 < patch.radius ** 2)) return 'rock';
  if (params.forests.some(patch => (px - patch.x) ** 2 + (py - patch.y) ** 2 < patch.radius ** 2)) return 'forest';
  return 'grass';
}
export function getTile(x, y, island) {
  const terrain = terrainAt(x, y, island);
  return { terrain, buildable: terrain !== 'water', coastal: terrain !== 'water' && [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([dx, dy]) => terrainAt(x + dx, y + dy, island) === 'water') };
}
function normalizeConfig(config = {}) {
  return {
    ruler: owns(RULERS, config.ruler) ? config.ruler : 'pericles',
    difficulty: owns(DIFFICULTIES, config.difficulty) ? config.difficulty : 'normal',
    size: owns(WORLD_SIZES, config.size) ? config.size : 'medium',
    seed: Number.isInteger(config.seed) && config.seed >= 0 && config.seed <= LIMIT ? config.seed : 431,
  };
}
function makeIslands(config) {
  return [
    ['naxos', 'Naxos', 'fertile', 'player'], ['corinth', 'Corinth', 'marble', 'corinthians'],
    ['rhodes', 'Rhodes', 'olive', 'rhodians'], ['paros', 'Paros', 'marble', 'neutral'],
    ['melos', 'Melos', 'volcanic', 'neutral'], ['delos', 'Delos', 'fertile', 'neutral'],
    ['chios', 'Chios', 'olive', 'neutral'],
  ].map(([id, name, biome, owner], index) => ({ id, name, biome, owner, mapVersion: 2, size: WORLD_SIZES[config.size].size, seed: (config.seed + index * 137) % (LIMIT + 1), buildings: [], population: 0, happiness: 72 }));
}
function addBuilding(state, island, type, x, y) {
  const building = { id: state.nextId++, type, x, y, footprint: BUILDINGS[type].size, paused: false, workProgress: 0, ...(type === 'house' ? { tier: 1 } : {}) };
  island.buildings.push(building);
  return building;
}
function foundIsland(state, island, starter = false) {
  const center = Math.floor(island.size / 2);
  let coast;
  for (let x = 0; x < center; x++) if (getTile(x, center + 1, island).coastal) { coast = x; break; }
  addBuilding(state, island, 'harbor', coast, center + 1);
  for (let x = coast + 1; x <= center + 5; x++) addBuilding(state, island, 'road', x, center + 1);
  addBuilding(state, island, 'house', center - 2, center);
  if (specialization(island).fertilities.includes('grain')) addBuilding(state, island, 'farm', center + 2, center - 2);
  if (starter) {
    addBuilding(state, island, 'market', center - 2, center + 2);
    addBuilding(state, island, 'house', center, center);
    addBuilding(state, island, 'lumber', center - 6, center - 1);
  }
  island.population = starter ? 18 : 6;
  island.happiness = 78;
}
export function createGame(config = {}) {
  config = normalizeConfig(config || {});
  const supplies = DIFFICULTIES[config.difficulty].supplies;
  const state = {
    version: 3, config, resources: { coins: Math.floor(650 * supplies), knowledge: 0 },
    islands: makeIslands(config), activeIslandId: 'naxos', nextId: 1, tick: 0, day: 1,
    productionProgress: 0, produced: emptyResources(), objectiveIndex: 0, completedObjectives: [], tradeCount: 0,
    rivals: [
      { id: 'corinthians', name: 'Corinthian League', leader: 'Archon Dorian', relation: 30, power: 60, progress: 0, glory: 10, pact: false },
      { id: 'rhodians', name: 'Rhodian League', leader: 'Admiral Lysandra', relation: 40, power: 50, progress: 0, glory: 8, pact: false },
    ], expeditions: [], nextExpeditionId: 1, ships: [], tradeRoutes: [], nextShipId: 1, nextRouteId: 1, log: [], gameStatus: 'playing', freeplay: false, research: [], religion: { patron: null, devotion: 0, level: 0 },
  };
  for (const island of state.islands) island.inventory = emptyInventory();
  for (const island of state.islands.filter(island => island.owner !== 'neutral')) foundIsland(state, island, island.owner === 'player');
  for (const [key, value] of Object.entries({ wood: 150, stone: 100, grain: 40, bread: 50 })) state.islands[0].inventory[key] = Math.floor(value * supplies);
  return state;
}
export function setActiveIsland(state, id) {
  if (!state.islands.some(island => island.id === id)) return { ok: false, message: 'Island not found.' };
  state.activeIslandId = id;
  return { ok: true, message: `Viewing ${getActiveIsland(state).name}.` };
}
export function getEmpireStats(state) {
  const islands = playerIslands(state);
  const population = islands.reduce((sum, island) => sum + island.population, 0);
  const happiness = population ? Math.round(islands.reduce((sum, island) => sum + island.happiness * island.population, 0) / population) : 0;
  const operating = {};
  for (const island of islands) {
    const plan = getPlan(island), allocation = allocateWorkforce(houseCensus(island), island.buildings, BUILDINGS, plan.connectedBuildingIds);
    for (const building of island.buildings) {
      if (building.paused || !plan.connectedBuildingIds.includes(building.id)) continue;
      const workers = BUILDINGS[building.type].workforce;
      operating[building.type] = (operating[building.type] || 0) + (workers.required ? allocation.ratios[workers.tier] : 1);
    }
  }
  const power = Math.floor((operating.barracks || 0) * (state.config.ruler === 'leonidas' ? 45 : 30) + (operating.shipyard || 0) * 20 + population / 4);
  const influence = Math.floor(population / 2 + (operating.temple || 0) * 25 + (operating.theater || 0) * 20 + (operating.monument || 0) * 100 + state.rivals.filter(rival => rival.pact).length * 30);
  const glory = Math.floor(state.objectiveIndex * 10 + islands.length * 4 + influence / 12 + power / 15);
  return { population, happiness, islands: islands.length, power, influence, glory, victoryProgress: Math.round(state.objectiveIndex / 8 * 100) };
}
export function getBuildingCost(state, type) {
  if (!owns(BUILDINGS, type)) return {};
  const building = BUILDINGS[type];
  const multiplier = state.config.ruler === 'pericles' && ['Civic', 'Culture'].includes(building.category) ? 0.8 : 1;
  return Object.fromEntries(Object.entries(building.cost).map(([key, amount]) => [key, Math.ceil(amount * multiplier)]));
}
export function getBuildingAvailability(state, type, island = getActiveIsland(state)) {
  if (!owns(BUILDINGS, type)) return { available: false, reason: 'Choose a building first.' };
  if (island.owner !== 'player') return { available: false, reason: 'Settle or acquire this island to build here.' };
  if (type === 'harbor') return { available: false, reason: 'Each colony receives one protected harbor.' };
  const technology = buildingResearch(type);
  if (technology && !state.research.includes(technology)) return { available: false, reason: `Research ${RESEARCH[technology].name} to unlock this building.` };
  const { requires } = BUILDINGS[type];
  if (requires.tier && tierHomes(state, requires.tier) < requires.homes) return { available: false, reason: `Requires ${requires.homes} ${CITIZEN_TIERS[requires.tier].name} household${requires.homes > 1 ? 's' : ''}.` };
  if (requires.religion && state.religion.level < requires.religion) return { available: false, reason: `Requires faith level ${requires.religion}: ${FAITH_LEVELS[requires.religion]}.` };
  if (requires.population && getEmpireStats(state).population < requires.population) return { available: false, reason: `Requires ${requires.population} empire citizens.` };
  if (requires.knowledge && state.resources.knowledge < requires.knowledge) return { available: false, reason: `Requires ${requires.knowledge} knowledge in your stores.` };
  const site = siteRequirement(type, island);
  if (site) return { available: false, reason: site };
  return { available: true, reason: '' };
}
const resourcePool = (state, key, island = getActiveIsland(state)) => PHYSICAL_RESOURCES.includes(key) ? island.inventory : state.resources;
const canPay = (state, cost, island = getActiveIsland(state)) => Object.entries(cost).every(([key, amount]) => resourcePool(state, key, island)[key] >= amount);
function pay(state, cost, island = getActiveIsland(state)) { for (const [key, amount] of Object.entries(cost)) resourcePool(state, key, island)[key] -= amount; }
function addGoods(state, goods, island = getActiveIsland(state)) { for (const [key, amount] of Object.entries(goods)) { const pool = resourcePool(state, key, island); pool[key] = Math.min(LIMIT, pool[key] + amount); } }
export function getResearchStatus(state, id) {
  if (!owns(RESEARCH, id)) return { available: false, reason: 'Choose a technology.', completed: false };
  const technology = RESEARCH[id];
  const completed = state.research.includes(id);
  if (completed) return { available: false, reason: 'Already researched.', completed: true };
  const missing = technology.prerequisites.filter(key => !state.research.includes(key));
  if (missing.length) return { available: false, reason: `First research ${missing.map(key => RESEARCH[key].name).join(' and ')}.`, completed: false };
  if (!canPay(state, technology.cost)) return { available: false, reason: `Requires ${technology.cost.knowledge} knowledge. Agoras and academies produce knowledge.`, completed: false };
  return { available: true, reason: '', completed: false };
}
export function researchTechnology(state, id) {
  const status = getResearchStatus(state, id);
  if (!status.available) return { ok: false, message: status.reason };
  pay(state, RESEARCH[id].cost);
  state.research.push(id);
  record(state, 'research', `${RESEARCH[id].name} has been discovered. ${RESEARCH[id].description}`);
  return { ok: true, message: `${RESEARCH[id].name} researched.` };
}
function houseCensus(island) {
  const houses = island.buildings.filter(building => building.type === 'house');
  const capacity = capacityOn(island);
  const census = houses.map(building => {
    const share = capacity ? island.population * CITIZEN_TIERS[houseTier(building)].capacity / capacity : 0;
    return { building, population: Math.floor(share), fraction: share % 1 };
  });
  let remainder = island.population - census.reduce((sum, home) => sum + home.population, 0);
  for (const home of [...census].sort((a, b) => b.fraction - a.fraction || a.building.id - b.building.id)) if (remainder-- > 0) home.population++;
  return census;
}
function demandFor(state, island = getActiveIsland(state)) {
  const demand = { food: 0, oil: 0, pottery: 0, wine: 0 }, connected = getPlan(island).connectedBuildingIds;
  const census = houseCensus(island).filter(home => connected.includes(home.building.id));
  const population = census.reduce((sum, home) => sum + home.population, 0);
  const citizens = census.filter(home => houseTier(home.building) >= 2).reduce((sum, home) => sum + home.population, 0);
  const aristocrats = census.filter(home => houseTier(home.building) === 3).reduce((sum, home) => sum + home.population, 0);
  demand.food = Math.ceil(population / DIFFICULTIES[state.config.difficulty].food);
  demand.oil = Math.ceil(citizens / 36); demand.pottery = Math.ceil(citizens / 36); demand.wine = Math.ceil(aristocrats / 24);
  return demand;
}
function suppliedNeeds(state, demand = demandFor(state), island = getActiveIsland(state)) {
  const goods = island.inventory;
  return { food: goods.bread + goods.fish + Math.floor(goods.grain / 2) >= demand.food, oil: goods.oil >= demand.oil, pottery: goods.pottery >= demand.pottery, wine: goods.wine >= demand.wine };
}
export function getCitizenSummary(state, island) {
  const islands = island ? [island] : playerIslands(state);
  const supplied = productionCycle(productionSnapshot(state)).supplies;
  return Object.entries(CITIZEN_TIERS).map(([key, definition]) => {
    const tier = Number(key);
    const census = islands.flatMap(item => houseCensus(item).filter(home => houseTier(home.building) === tier).map(home => ({ ...home, island: item })));
    const population = census.reduce((sum, home) => sum + home.population, 0);
    const service = type => census.every(home => !home.population || getPlan(home.island).hasService(home.building, type));
    const hasGoods = key => census.every(home => !home.population || supplied[home.island.id]?.[key]);
    const needs = [{ label: 'Road access', satisfied: census.every(home => getPlan(home.island).connectedBuildingIds.includes(home.building.id)) }, { label: 'Food', satisfied: hasGoods('food') }];
    if (tier >= 2) needs.push({ label: 'Agora', satisfied: service('market') }, { label: 'Olive oil', satisfied: hasGoods('oil') }, { label: 'Pottery', satisfied: hasGoods('pottery') });
    if (tier >= 3) needs.push({ label: 'Wine', satisfied: hasGoods('wine') }, { label: 'Theater', satisfied: service('theater') }, { label: 'Temple', satisfied: service('temple') });
    return { tier, name: definition.name, population, homes: census.length, capacity: census.length * definition.capacity, needs };
  });
}
export function getHouseUpgrade(state, buildingId) {
  const island = getActiveIsland(state);
  const building = island.buildings.find(item => item.id === buildingId);
  if (island.owner !== 'player' || !building || building.type !== 'house') return { available: false, reason: 'Select one of your homes.', cost: {}, targetTier: null, requirements: [] };
  const tier = houseTier(building);
  if (tier === 3) return { available: false, reason: 'This aristocratic home is fully upgraded.', cost: {}, targetTier: null, requirements: [] };
  const targetTier = tier + 1;
  const cost = { ...HOUSE_UPGRADE_COSTS[targetTier] };
  const technology = tier === 1 ? 'civicLife' : 'philosophy';
  const home = houseCensus(island).find(item => item.building.id === buildingId);
  const requirements = [
    requirement(RESEARCH[technology].name, Number(state.research.includes(technology)), 1),
    requirement('Residents in this home', home.population, CITIZEN_TIERS[tier].capacity),
    requirement('Local agora coverage', Number(getPlan(island).hasService(building, 'market')), 1),
    requirement('Road connection', Number(getPlan(island).connectedBuildingIds.includes(building.id)), 1),
    requirement('Food supply', Number(suppliedNeeds(state).food), 1),
  ];
  if (tier === 2) requirements.push(requirement('Local theater coverage', Number(getPlan(island).hasService(building, 'theater')), 1), requirement('Local temple coverage', Number(getPlan(island).hasService(building, 'temple')), 1), requirement('Faith level', state.religion.level, 2), requirement('Oil supply', Number(suppliedNeeds(state).oil), 1), requirement('Pottery supply', Number(suppliedNeeds(state).pottery), 1));
  for (const [key, amount] of Object.entries(cost)) requirements.push(requirement(key, getLocalResources(state)[key], amount));
  const missing = requirements.find(item => !item.complete);
  return { available: !missing, reason: missing ? `Requires ${missing.target} ${missing.label.toLowerCase()}.` : '', cost, targetTier, requirements };
}
export function upgradeHouse(state, buildingId) {
  const upgrade = getHouseUpgrade(state, buildingId);
  if (!upgrade.available) return { ok: false, message: upgrade.reason };
  const building = getActiveIsland(state).buildings.find(item => item.id === buildingId);
  pay(state, upgrade.cost);
  building.tier = upgrade.targetTier;
  record(state, 'citizens', `A household in ${getActiveIsland(state).name} has advanced to ${CITIZEN_TIERS[upgrade.targetTier].name}.`);
  return { ok: true, message: `Home upgraded to ${CITIZEN_TIERS[upgrade.targetTier].name}. Capacity is now ${CITIZEN_TIERS[upgrade.targetTier].capacity}.`, building };
}
export function choosePatron(state, id) {
  if (!owns(DEITIES, id)) return { ok: false, message: 'Choose a patron deity.' };
  if (state.religion.patron) return { ok: false, message: 'Your league has already chosen its patron.' };
  state.religion = { patron: id, devotion: 0, level: 1 };
  record(state, 'religion', `${DEITIES[id].name} is the patron of your league. Your Hearth cult has begun.`);
  return { ok: true, message: `${DEITIES[id].name} now blesses your league. Agoras and temples generate devotion.` };
}
export function getReligionStatus(state) {
  const { patron, level, devotion } = state.religion;
  const nextLevel = level < 3 ? level + 1 : null;
  const nextCost = level === 1 ? { coins: 250, oil: 12 } : level === 2 ? { coins: 650, oil: 25, wine: 25 } : {};
  const devotionCost = level === 1 ? 100 : level === 2 ? 250 : 0;
  const requirements = level === 1 ? [requirement('Sacred rites research', Number(state.research.includes('priesthood')), 1), requirement('Temples', getBuildingCount(state, 'temple'), 1), requirement('Devotion', devotion, devotionCost)]
    : level === 2 ? [requirement('Philosophy research', Number(state.research.includes('philosophy')), 1), requirement('Temples', getBuildingCount(state, 'temple'), 2), requirement('Devotion', devotion, devotionCost)] : [];
  for (const [key, amount] of Object.entries(nextCost)) requirements.push(requirement(key, getLocalResources(state)[key], amount));
  const missing = requirements.find(item => !item.complete);
  return { patron, level, name: FAITH_LEVELS[level], devotion, nextLevel, nextName: nextLevel ? FAITH_LEVELS[nextLevel] : null, nextCost, devotionCost, requirements, rewards: patron ? DEITIES[patron].perk : 'Choose a patron to begin earning devotion.', available: Boolean(patron && nextLevel && !missing), completed: level === 3, reason: !patron ? 'Choose a patron deity first.' : !nextLevel ? 'Your sanctuary has reached its highest standing.' : missing ? `Requires ${missing.target} ${missing.label.toLowerCase()}.` : '' };
}
export function advanceReligion(state) {
  const status = getReligionStatus(state);
  if (!status.available) return { ok: false, message: status.reason };
  pay(state, status.nextCost);
  state.religion.devotion -= status.devotionCost;
  state.religion.level++;
  record(state, 'religion', `Your league has established a ${FAITH_LEVELS[state.religion.level]}. ${DEITIES[state.religion.patron].name} grants a stronger blessing.`);
  return { ok: true, message: `${FAITH_LEVELS[state.religion.level]} established. Your patron’s blessing has grown stronger.` };
}

export function placeBuilding(state, type, x, y) {
  const island = getActiveIsland(state), status = getPlacementStatus(state, type, x, y, island);
  if (!status.ok) return { ok: false, message: status.reason };
  pay(state, getBuildingCost(state, type), island);
  const building = addBuilding(state, island, type, x, y);
  return { ok: true, message: `${BUILDINGS[type].name} built.${status.warnings.length ? ' Connect it to the harbor with roads.' : ''}`, building };
}
export function demolish(state, id) {
  const island = getActiveIsland(state);
  if (island.owner !== 'player') return { ok: false, message: 'You may only demolish your own buildings.' };
  const index = island.buildings.findIndex(building => building.id === id);
  if (index < 0) return { ok: false, message: 'No building selected.' };
  const building = island.buildings[index];
  if (building.type === 'harbor') return { ok: false, message: 'The trading harbor is protected.' };
  const cost = getBuildingCost(state, building.type);
  if (building.type === 'house') for (let tier = 2; tier <= houseTier(building); tier++) for (const [key, amount] of Object.entries(HOUSE_UPGRADE_COSTS[tier])) cost[key] = (cost[key] || 0) + amount;
  addGoods(state, Object.fromEntries(Object.entries(cost).map(([key, amount]) => [key, Math.floor(amount / 2)])), island);
  island.buildings.splice(index, 1);
  island.population = Math.min(island.population, capacityOn(island));
  return { ok: true, message: `${BUILDINGS[building.type].name} removed. Half its cost was returned.` };
}
export const demolition = demolish;
function outputFor(state, island, type, key, amount) {
  if ((island.biome === 'fertile' && ['grain', 'grapes'].includes(key)) || (island.biome === 'marble' && key === 'stone') || (island.biome === 'olive' && key === 'olives') || (island.biome === 'volcanic' && key === 'iron')) amount += 2;
  if ((state.config.ruler === 'pericles' && ['school', 'market'].includes(type) && key === 'knowledge') || (state.config.ruler === 'themistocles' && key === 'fish')) amount++;
  if (state.religion.patron === 'athena' && type === 'school' && key === 'knowledge') amount += state.religion.level;
  if (state.religion.patron === 'demeter' && type === 'farm' && key === 'grain') amount += state.religion.level;
  if (state.religion.patron === 'poseidon' && type === 'fisher' && key === 'fish') amount += state.religion.level;
  return amount;
}
function productionCycle(state) {
  const supplies = {}, reports = {};
  const difficulty = DIFFICULTIES[state.config.difficulty];
  for (const island of playerIslands(state)) {
    const operation = islandOperation(state, island), inventory = island.inventory;
    const supply = emptyResources(), demand = emptyResources(), required = emptyResources();
    const producers = island.buildings.filter(building => Object.keys(BUILDINGS[building.type].outputs).length);
    const stage = type => type === 'school' ? 2 : Object.keys(BUILDINGS[type].inputs).length ? 1 : 0;
    producers.sort((a, b) => stage(a.type) - stage(b.type) || a.id - b.id);
    const upkeep = operation.statuses.reduce((sum, building) => sum + building.upkeep, 0);
    const expectedTaxes = Math.floor(operation.census.filter(home => operation.plan.connectedBuildingIds.includes(home.building.id)).reduce((sum, home) => sum + home.population * CITIZEN_TIERS[houseTier(home.building)].tax, 0) * difficulty.tax);
    const funding = upkeep ? Math.min(1, (state.resources.coins + expectedTaxes) / upkeep) : 1;
    for (const building of producers) {
      const definition = BUILDINGS[building.type];
      const status = operation.statuses.find(item => item.id === building.id);
      if (!status.baseEfficiency) continue;
      for (const [key, amount] of Object.entries(definition.inputs)) required[key] += amount;
      const inputsReady = canPay(state, definition.inputs, island);
      const hasRoom = Object.entries(definition.outputs).every(([key, amount]) => !PHYSICAL_RESOURCES.includes(key) || inventory[key] + outputFor(state, island, building.type, key, amount) <= operation.capacity);
      status.efficiency = inputsReady && hasRoom ? status.baseEfficiency * funding : 0;
      status.operating = status.efficiency > 0;
      status.reason = status.status = !inputsReady ? 'Waiting for local inputs' : !hasRoom ? 'Storage full' : !funding ? 'Treasury cannot cover upkeep' : status.baseEfficiency < 1 ? 'Workforce shortage' : 'Operating';
      building.workProgress = (building.workProgress || 0) + status.baseEfficiency * funding;
      if (!inputsReady || !hasRoom) building.workProgress = Math.min(1, building.workProgress);
      if (building.workProgress < 1 - 1e-9 || !canPay(state, definition.inputs, island)) continue;
      const outputs = Object.fromEntries(Object.entries(definition.outputs).map(([key, amount]) => [key, outputFor(state, island, building.type, key, amount)]));
      if (Object.entries(outputs).some(([key, amount]) => PHYSICAL_RESOURCES.includes(key) && inventory[key] + amount > operation.capacity)) continue;
      pay(state, definition.inputs, island);
      for (const [key, amount] of Object.entries(definition.inputs)) demand[key] += amount;
      for (const [key, amount] of Object.entries(outputs)) {
        const pool = resourcePool(state, key, island), added = Math.min(amount, LIMIT - pool[key]);
        pool[key] += added; supply[key] += added; state.produced[key] = Math.min(LIMIT, state.produced[key] + added);
      }
      building.workProgress = Math.max(0, building.workProgress - 1);
    }
    const needs = demandFor(state, island), supplied = suppliedNeeds(state, needs, island);
    for (const key of ['oil', 'pottery', 'wine']) required[key] += needs[key];
    const foodAvailable = inventory.bread + inventory.fish + Math.floor(inventory.grain / 2);
    const shortages = Object.fromEntries(PHYSICAL_RESOURCES.map(key => [key, Math.max(0, required[key] - inventory[key] - demand[key])]));
    shortages.food = Math.max(0, needs.food - foodAvailable);
    required.food = needs.food; required.coins = upkeep;
    supplies[island.id] = supplied;
    for (const key of ['oil', 'pottery', 'wine']) { const used = Math.min(inventory[key], needs[key]); inventory[key] -= used; demand[key] += used; }
    let foodRemaining = needs.food;
    for (const key of ['bread', 'fish']) { const eaten = Math.min(inventory[key], foodRemaining); inventory[key] -= eaten; demand[key] += eaten; foodRemaining -= eaten; }
    const grainEaten = Math.min(inventory.grain, foodRemaining * 2); inventory.grain -= grainEaten; demand.grain += grainEaten;
    const fed = grainEaten >= foodRemaining * 2;
    const tierSatisfied = home => operation.plan.connectedBuildingIds.includes(home.building.id) && fed && (houseTier(home.building) === 1 || (supplied.oil && supplied.pottery && operation.plan.hasService(home.building, 'market') && (houseTier(home.building) === 2 || (supplied.wine && operation.plan.hasService(home.building, 'theater') && operation.plan.hasService(home.building, 'temple')))));
    const unhappy = operation.census.filter(home => !tierSatisfied(home)).reduce((sum, home) => sum + home.population, 0);
    const serviceBonus = operation.census.reduce((sum, home) => sum + home.population * ((operation.plan.hasService(home.building, 'market') ? 10 : 0) + (operation.plan.hasService(home.building, 'temple') ? 20 : 0) + (operation.plan.hasService(home.building, 'theater') ? 12 : 0)), 0) / Math.max(1, island.population);
    const penalty = island.population ? Math.round(30 * unhappy / island.population) : 0;
    const target = clamp((fed ? 62 : 18) + Math.round(serviceBonus) + (inventory.oil >= 2 ? 6 : 0) + (inventory.wine >= 2 ? 6 : 0) + (state.config.ruler === 'leonidas' ? 5 : 0) + (state.religion.patron === 'apollo' ? state.religion.level * 3 : 0) - penalty, 0, 100);
    island.happiness += clamp(target - island.happiness, -6, 4);
    const taxes = Math.floor(operation.census.reduce((sum, home) => sum + (operation.plan.connectedBuildingIds.includes(home.building.id) ? home.population * (tierSatisfied(home) ? CITIZEN_TIERS[houseTier(home.building)].tax : 0.65) : 0), 0) * (island.happiness >= 40 ? difficulty.tax : 0.2));
    state.resources.coins = Math.min(LIMIT, state.resources.coins + taxes);
    const paidUpkeep = Math.min(state.resources.coins, upkeep); state.resources.coins -= paidUpkeep;
    supply.coins = taxes; demand.coins = paidUpkeep;
    if (!unhappy && fed && island.happiness >= 55) island.population = Math.min(capacityOn(island), island.population + Math.max(1, Math.floor(countOn(island, 'house') / 2)));
    if (state.religion.patron) {
      const devotion = island.buildings.filter(building => !building.paused && operation.plan.connectedBuildingIds.includes(building.id)).reduce((sum, building) => sum + (building.type === 'market' ? 1 : building.type === 'temple' ? 4 : 0), 0);
      state.religion.devotion = Math.min(LIMIT, state.religion.devotion + devotion);
    }
    reports[island.id] = { supply, demand, required, shortages, taxes, upkeep, paidUpkeep, statuses: operation.statuses };
  }
  return { supplies, reports };
}
function productionSnapshot(state) {
  return { ...state, resources: { ...state.resources }, produced: { ...state.produced }, religion: { ...state.religion }, islands: state.islands.map(island => ({ ...island, inventory: { ...island.inventory }, buildings: island.buildings.map(building => ({ ...building })) })) };
}
export function getRates(state) {
  const snapshot = productionSnapshot(state), before = getLocalResources(state);
  productionCycle(snapshot);
  const after = getLocalResources(snapshot);
  return Object.fromEntries(RESOURCE_KEYS.map(key => [key, after[key] - before[key]]));
}
export function getEconomyReport(state, island = getActiveIsland(state)) {
  const snapshot = productionSnapshot(state), projectedIsland = snapshot.islands.find(item => item.id === island.id);
  const projection = productionCycle(snapshot).reports[island.id] || { supply: emptyResources(), demand: emptyResources(), taxes: 0, upkeep: 0, paidUpkeep: 0 };
  const operation = islandOperation(state, island), resources = getLocalResources(state, island);
  const after = getLocalResources(snapshot, projectedIsland), net = Object.fromEntries(RESOURCE_KEYS.map(key => [key, after[key] - resources[key]]));
  net.coins = projection.taxes - projection.paidUpkeep;
  const forecast = Object.fromEntries(RESOURCE_KEYS.map(key => [key, { net: net[key], cyclesToEmpty: net[key] < 0 ? resources[key] / -net[key] : null }]));
  return { islandId: island.id, resources, capacity: operation.capacity, net, empireNet: { coins: snapshot.resources.coins - state.resources.coins, knowledge: snapshot.resources.knowledge - state.resources.knowledge }, supply: projection.supply, demand: projection.demand, required: projection.required || {}, shortages: projection.shortages || {},
    workforce: operation.allocation.rows.map(row => ({ ...row, name: CITIZEN_TIERS[row.tier].name })), taxes: projection.taxes, upkeep: projection.upkeep, balance: projection.taxes - projection.upkeep,
    statuses: projection.statuses || operation.statuses, forecast, ships: state.ships.filter(ship => ship.islandId === island.id || ship.destinationId === island.id), cargo: state.ships.reduce((goods, ship) => { for (const [key, amount] of Object.entries(ship.cargo)) goods[key] += amount; return goods; }, emptyInventory()),
  };
}
function record(state, type, message) {
  const event = { type, message, day: state.day };
  state.log.push(event);
  if (state.log.length > 40) state.log.shift();
  return event;
}
export function getShipCost() { return { ...SHIP_COST }; }
export function getShipAvailability(state, island = getActiveIsland(state)) {
  if (typeof island === 'string') island = state.islands.find(item => item.id === island);
  if (!island || island.owner !== 'player') return { available: false, reason: 'Choose one of your settled islands.' };
  if (!state.research.includes('navigation')) return { available: false, reason: 'Research Navigation first.' };
  if (!island.buildings.some(building => building.type === 'shipyard' && getBuildingStatus(state, building.id, island)?.operating)) return { available: false, reason: 'An operating, connected shipyard is required on this island.' };
  if (!canPay(state, SHIP_COST, island)) return { available: false, reason: 'Not enough local timber, tools, or drachmae to build a merchant ship.' };
  if (state.ships.length >= 30) return { available: false, reason: 'Your fleet has reached 30 ships.' };
  return { available: true, reason: '' };
}
export function buildShip(state, island = getActiveIsland(state)) {
  if (typeof island === 'string') island = state.islands.find(item => item.id === island);
  if (!island) return { ok: false, message: 'Choose one of your settled islands.' };
  const available = getShipAvailability(state, island);
  if (!available.available) return { ok: false, message: available.reason };
  pay(state, SHIP_COST, island);
  const id = state.nextShipId++, ship = { id, name: `Merchant ${id}`, islandId: island.id, routeId: null, cargo: {}, destinationId: null, remaining: 0, duration: 0 };
  state.ships.push(ship);
  return { ok: true, message: `${ship.name} is ready at ${island.name}. Assign a route to begin shipping.`, ship };
}
function routeProblem(state, route, id) {
  if (!route || typeof route.name !== 'string' || !route.name.trim() || route.name.length > 60) return 'Give the route a name of 1–60 characters.';
  const from = state.islands.find(island => island.id === route.fromIslandId), to = state.islands.find(island => island.id === route.toIslandId);
  if (!from || !to || from.id === to.id || from.owner !== 'player' || to.owner !== 'player') return 'Choose two different islands in your empire.';
  const ship = state.ships.find(item => item.id === route.shipId);
  if (!ship || (ship.routeId !== null && ship.routeId !== id)) return 'Choose a ship that is not assigned to another route.';
  for (const order of [route.outbound, route.inbound]) if (!order || !PHYSICAL_RESOURCES.includes(order.resource) || !Number.isInteger(order.amount) || order.amount < 0 || order.amount > SHIP_CAPACITY || !Number.isInteger(order.reserve) || order.reserve < 0 || order.reserve > LIMIT) return `Cargo orders need a physical good, 0–${SHIP_CAPACITY} units, and a nonnegative reserve.`;
  if (!route.outbound.amount && !route.inbound.amount) return 'Choose cargo for at least one direction.';
  if (typeof route.paused !== 'boolean') return 'Choose a valid route state.';
  return '';
}
export function createTradeRoute(state, options) {
  const route = { ...options, name: typeof options?.name === 'string' ? options.name.trim() : options?.name, paused: options?.paused ?? false };
  const problem = routeProblem(state, route, null);
  if (problem) return { ok: false, message: problem };
  const created = { id: state.nextRouteId++, name: route.name, shipId: route.shipId, fromIslandId: route.fromIslandId, toIslandId: route.toIslandId, outbound: { ...route.outbound }, inbound: { ...route.inbound }, paused: route.paused };
  state.tradeRoutes.push(created); state.ships.find(ship => ship.id === created.shipId).routeId = created.id;
  processShips(state, 0);
  return { ok: true, message: `${created.name} established. Cargo loads automatically above your reserve.`, route: created };
}
export function updateTradeRoute(state, id, patch) {
  const route = state.tradeRoutes.find(item => item.id === id);
  if (!route) return { ok: false, message: 'Route not found.' };
  if (patch?.shipId !== undefined && patch.shipId !== route.shipId) return { ok: false, message: 'Edit this ship’s route or create a route for another ship.' };
  const next = { ...route, ...patch, id, shipId: route.shipId, name: patch?.name === undefined ? route.name : typeof patch.name === 'string' ? patch.name.trim() : patch.name };
  const problem = routeProblem(state, next, id);
  if (problem) return { ok: false, message: problem };
  Object.assign(route, { name: next.name, fromIslandId: next.fromIslandId, toIslandId: next.toIslandId, outbound: { ...next.outbound }, inbound: { ...next.inbound }, paused: next.paused });
  processShips(state, 0);
  return { ok: true, message: 'Route updated. Cargo already at sea will finish its original delivery.' };
}
export function toggleTradeRoute(state, id) {
  const route = state.tradeRoutes.find(item => item.id === id);
  if (!route) return { ok: false, message: 'Route not found.' };
  route.paused = !route.paused; processShips(state, 0);
  return { ok: true, message: route.paused ? 'Route paused. Any cargo at sea will still be delivered.' : 'Route resumed.' };
}
function processShips(state, elapsed) {
  for (const ship of state.ships) {
    if (ship.destinationId) {
      ship.remaining = Math.max(0, ship.remaining - elapsed);
      if (ship.remaining > 0) continue;
      ship.islandId = ship.destinationId; ship.destinationId = null;
    }
    const island = state.islands.find(item => item.id === ship.islandId), capacity = getStorageCapacity(state, island);
    for (const [key, amount] of Object.entries(ship.cargo)) {
      const unloaded = Math.max(0, Math.min(amount, capacity - island.inventory[key]));
      island.inventory[key] += unloaded; ship.cargo[key] -= unloaded;
      if (ship.cargo[key] === 0) delete ship.cargo[key];
    }
    if (Object.keys(ship.cargo).length) continue;
    const route = state.tradeRoutes.find(item => item.id === ship.routeId);
    if (!route || route.paused) continue;
    const atFrom = island.id === route.fromIslandId, atTo = island.id === route.toIslandId;
    const destinationId = atFrom ? route.toIslandId : route.fromIslandId;
    if (atFrom || atTo) {
      const order = atFrom ? route.outbound : route.inbound;
      const loaded = Math.max(0, Math.min(order.amount, SHIP_CAPACITY, island.inventory[order.resource] - order.reserve));
      if (loaded) { island.inventory[order.resource] -= loaded; ship.cargo[order.resource] = loaded; }
    }
    ship.destinationId = destinationId; ship.duration = SHIPPING_TIME; ship.remaining = SHIPPING_TIME;
  }
}
export function getColonizationCost(state, islandId) {
  const multiplier = (state.config.ruler === 'themistocles' ? 0.75 : 1) * (state.religion.patron === 'poseidon' ? 1 - state.religion.level * 0.05 : 1);
  return Object.fromEntries(Object.entries({ coins: 350, wood: 80, stone: 40, tools: 10, bread: 20 }).map(([key, amount]) => [key, Math.ceil(amount * multiplier)]));
}
export function colonize(state, islandId) {
  const island = state.islands.find(item => item.id === islandId);
  if (!island || island.owner !== 'neutral') return { ok: false, message: 'Choose an unclaimed island.' };
  if (state.expeditions.some(expedition => expedition.islandId === islandId)) return { ok: false, message: 'A colony ship is already on its way.' };
  const origin = getActiveIsland(state);
  if (origin.owner !== 'player') return { ok: false, message: 'Send settlers from one of your own islands.' };
  if (!state.research.includes('navigation')) return { ok: false, message: 'Research Navigation before sending settlers.' };
  if (!origin.buildings.some(building => building.type === 'shipyard' && getBuildingStatus(state, building.id, origin)?.operating)) return { ok: false, message: 'Build a coastal shipyard before founding colonies.' };
  const cost = getColonizationCost(state, islandId);
  if (!canPay(state, cost)) return { ok: false, message: 'Your stores cannot yet supply this expedition.' };
  pay(state, cost);
  const duration = state.config.ruler === 'themistocles' ? 60 : 90;
  const expedition = { id: state.nextExpeditionId++, islandId, originIslandId: origin.id, duration, remaining: duration, cargo: { wood: Math.min(40, cost.wood), stone: Math.min(20, cost.stone), tools: Math.min(5, cost.tools), bread: cost.bread } };
  state.expeditions.push(expedition);
  record(state, 'expedition', `A colony ship has departed for ${island.name}.`);
  return { ok: true, message: `Colony ship sent to ${island.name}. Arrival in ${duration} seconds.`, expedition };
}
export function getTradePrices(state) {
  const pacts = state.rivals.filter(rival => rival.pact).length;
  return Object.fromEntries(Object.entries(PRICES).map(([key, price]) => {
    const sell = state.config.ruler === 'artemisia' ? Math.ceil(price.sell * 1.25) : price.sell;
    return [key, { buy: Math.max(sell + 1, price.buy - pacts), sell }];
  }));
}
export function trade(state, resource, direction, amount = 10) {
  const island = getActiveIsland(state);
  if (island.owner !== 'player') return { ok: false, message: 'Trade from one of your own harbors.' };
  if (!owns(PRICES, resource) || !['buy', 'sell'].includes(direction) || !Number.isInteger(amount) || amount <= 0 || amount > 10000) return { ok: false, message: 'Choose a valid trade.' };
  const total = getTradePrices(state)[resource][direction] * amount;
  if (direction === 'buy') {
    if (state.resources.coins < total) return { ok: false, message: 'Not enough drachmae for this trade.' };
    if (island.inventory[resource] + amount > getStorageCapacity(state, island)) return { ok: false, message: 'This island’s storage is full. Connect a warehouse to increase capacity.' };
    state.resources.coins -= total; island.inventory[resource] += amount;
  } else {
    if (island.inventory[resource] < amount) return { ok: false, message: `Not enough local ${resource} to sell.` };
    if (state.resources.coins + total > LIMIT) return { ok: false, message: 'Your treasury is full.' };
    island.inventory[resource] -= amount; state.resources.coins += total;
  }
  state.tradeCount = Math.min(LIMIT, state.tradeCount + 1);
  return { ok: true, message: `${direction === 'buy' ? 'Bought' : 'Sold'} ${amount} ${resource} at ${island.name} for ${total} drachmae.` };
}
export function getDiplomacyCost(state, rivalId, action) {
  return action === 'gift' ? { coins: 100 } : action === 'pact' ? { coins: state.config.ruler === 'artemisia' ? 150 : 200 } : {};
}
export function diplomacy(state, rivalId, action) {
  const rival = state.rivals.find(item => item.id === rivalId);
  if (!rival || !['gift', 'pact'].includes(action)) return { ok: false, message: 'Choose a diplomatic action.' };
  if (action === 'gift') {
    if (rival.relation >= 100) return { ok: false, message: 'Your relationship is already at its strongest.' };
    if (state.resources.coins < 100) return { ok: false, message: 'A diplomatic gift costs 100 drachmae.' };
    state.resources.coins -= 100;
    rival.relation = Math.min(100, rival.relation + (state.config.ruler === 'artemisia' ? 25 : 20));
    return { ok: true, message: `${rival.name} welcomes your gift. Relations are now ${rival.relation}.` };
  }
  if (rival.pact) return { ok: false, message: 'A trade pact is already in force.' };
  if (rival.relation < 60) return { ok: false, message: 'A trade pact requires at least 60 relations.' };
  const cost = state.config.ruler === 'artemisia' ? 150 : 200;
  if (state.resources.coins < cost) return { ok: false, message: `A trade pact costs ${cost} drachmae.` };
  state.resources.coins -= cost;
  rival.pact = true;
  state.resources.knowledge = Math.min(LIMIT, state.resources.knowledge + 20);
  record(state, 'diplomacy', `A trade pact with ${rival.name} lowers import prices and opens colony purchases.`);
  return { ok: true, message: 'Trade pact signed. Import prices reduced by 1 drachma per unit; gained 20 knowledge.' };
}
export function getAcquisitionCost() { return { coins: 1400, tools: 30 }; }
export function acquireIsland(state, islandId) {
  const island = state.islands.find(item => item.id === islandId);
  const rival = island && state.rivals.find(item => item.id === island.owner);
  if (!rival) return { ok: false, message: 'Choose a rival colony.' };
  if (!rival.pact) return { ok: false, message: 'Sign a trade pact with this island’s ruler first.' };
  if (state.islands.filter(item => item.owner === rival.id).length <= 1) return { ok: false, message: 'A rival will not sell its final island.' };
  const cost = getAcquisitionCost(state, islandId);
  if (!canPay(state, cost)) return { ok: false, message: 'Acquiring a colony costs 1,400 drachmae and 30 tools.' };
  pay(state, cost);
  island.owner = 'player';
  record(state, 'colony', `${island.name} has joined your league through a peaceful agreement.`);
  return { ok: true, message: `${island.name} has joined your empire.` };
}
function worldStep(state, elapsed, events) {
  processShips(state, elapsed);
  for (const expedition of state.expeditions) expedition.remaining = Math.max(0, expedition.remaining - elapsed);
  for (const expedition of state.expeditions.filter(item => item.remaining <= 0)) {
    const island = state.islands.find(item => item.id === expedition.islandId);
    island.owner = 'player';
    foundIsland(state, island);
    addGoods(state, expedition.cargo, island);
    events.push(record(state, 'colony', `${island.name} is settled. Your harbor, home, and expedition supplies await your guidance.`));
  }
  state.expeditions = state.expeditions.filter(item => item.remaining > 0);
  const interval = DIFFICULTIES[state.config.difficulty].rivalInterval;
  for (const rival of state.rivals) {
    rival.progress += elapsed;
    rival.glory = Math.min(100, rival.glory + elapsed / (interval * 0.45));
    rival.power = Math.min(500, rival.power + elapsed / 40);
    if (rival.progress < interval) continue;
    rival.progress -= interval;
    const neutrals = state.islands.filter(island => island.owner === 'neutral');
    const target = neutrals.length > 2 && neutrals.find(island => !state.expeditions.some(expedition => expedition.islandId === island.id));
    if (target) {
      target.owner = rival.id;
      foundIsland(state, target);
      events.push(record(state, 'rival', `${rival.name} has settled ${target.name}. Expand your league or negotiate a trade pact.`));
    } else if (!rival.pact && getEmpireStats(state).power < rival.power) {
      const levy = Math.min(state.resources.coins, state.config.difficulty === 'hard' ? 120 : 60);
      state.resources.coins -= levy;
      events.push(record(state, 'rival', `${rival.name} collected a ${levy} drachma sea levy. A trade pact or stronger defenses prevents it.`));
    }
  }
}
export function advance(state, seconds = 1) {
  if (!Number.isFinite(seconds) || seconds <= 0) return [];
  let remaining = Math.min(seconds, 3600, LIMIT - state.tick);
  const wasComplete = getObjective(state).complete;
  const events = [];
  processShips(state, 0);
  while (remaining > 0.0000001) {
    const arrival = state.expeditions.length ? Math.min(...state.expeditions.map(item => item.remaining)) : Infinity;
    const rivalry = Math.min(...state.rivals.map(rival => DIFFICULTIES[state.config.difficulty].rivalInterval - rival.progress));
    const sailing = state.ships.filter(ship => ship.destinationId && ship.remaining > 0);
    const cargoArrival = sailing.length ? Math.min(...sailing.map(ship => ship.remaining)) : Infinity;
    const step = Math.min(remaining, PRODUCTION_INTERVAL - state.productionProgress, arrival, rivalry, cargoArrival);
    state.tick += step;
    state.day = Math.floor(state.tick / 60) + 1;
    state.productionProgress += step;
    remaining -= step;
    worldStep(state, step, events);
    if (state.productionProgress >= PRODUCTION_INTERVAL - 0.0000001) { productionCycle(state); state.productionProgress = 0; processShips(state, 0); }
  }
  if (!wasComplete && getObjective(state).complete) events.push({ type: 'objective-ready', message: 'Your chapter is complete. Claim its reward.' });
  return events;
}
const requirement = (label, current, target) => ({ label, current, target, complete: current >= target });
export function getObjective(state) {
  const count = type => getBuildingCount(state, type);
  const empire = getEmpireStats(state);
  const objectives = [
    { title: 'A place to call home', description: 'Build a third home and lay the foundations of your league.', requirements: [requirement('Homes', count('house'), 3), requirement('Woodcutters', count('lumber'), 1), requirement('Wheat farms', count('farm'), 1)], reward: { coins: 180, wood: 40 } },
    { title: 'Bread for the people', description: 'Feed a growing polis with a dependable bread supply.', requirements: [requirement('Bakeries', count('bakery'), 1), requirement('Bread produced', state.produced.bread, 24)], reward: { coins: 250, stone: 40 } },
    { title: 'The olive coast', description: 'Turn the harvest into oil and begin harbor commerce.', requirements: [requirement('Olive groves', count('olive'), 1), requirement('Olive presses', count('press'), 1), requirement('Oil produced', state.produced.oil, 12), requirement('Harbor trades', state.tradeCount, 1)], reward: { coins: 300, wood: 50, stone: 40 } },
    { title: 'Artisans of the Aegean', description: 'Craft tools and pottery, research Civic life, and upgrade a full Settler home to Citizens.', requirements: [requirement('Citizens', empire.population, 36), requirement('Pottery produced', state.produced.pottery, 12), requirement('Tools produced', state.produced.tools, 12), requirement('Citizen households', tierHomes(state, 2), 1)], reward: { coins: 400, wood: 80, tools: 15 } },
    { title: 'Beyond the horizon', description: 'Build a coastal shipyard and settle a second island. Use merchant ships to connect its local stores to the rest of your empire.', requirements: [requirement('Shipyards', count('shipyard'), 1), requirement('Settled islands', empire.islands, 2)], reward: { coins: 500, stone: 80, wood: 80 } },
    { title: 'The age of reason', description: 'Let academies, theaters, Philosophy research, and diplomacy guide a prosperous league.', requirements: [requirement('Academies', count('school'), 1), requirement('Knowledge produced', state.produced.knowledge, 60), requirement('Theaters', count('theater'), 1), requirement('Trade pacts', state.rivals.filter(rival => rival.pact).length, 1), requirement('Philosophy researched', Number(state.research.includes('philosophy')), 1)], reward: { coins: 700, tools: 25, stone: 100 } },
    { title: 'A league of cities', description: 'Unite three islands, protect the sea lanes, and establish a Civic cult for your patron.', requirements: [requirement('Settled islands', empire.islands, 3), requirement('Citizens', empire.population, 120), requirement('Empire power', empire.power, 80), requirement('Faith level', state.religion.level, 2)], reward: { coins: 1000, wood: 100, stone: 160, tools: 30 } },
    { title: 'A legacy in marble', description: 'Advance three homes to Aristocrats, establish a Panhellenic sanctuary, and raise your great monument.', requirements: [requirement('Panhellenic monuments', count('monument'), 1), requirement('Citizens', empire.population, 156), requirement('Empire happiness', empire.happiness, 80), requirement('Settled islands', empire.islands, 3), requirement('Aristocratic households', tierHomes(state, 3), 3), requirement('Sanctuary level', state.religion.level, 3)], reward: { coins: 2000 } },
  ];
  if (state.objectiveIndex >= objectives.length) return { title: 'Your Aegean legacy', description: 'Your league has earned its place in history. Keep shaping the archipelago in free play.', requirements: [], complete: false, reward: {}, done: true };
  const objective = objectives[state.objectiveIndex];
  return { ...objective, complete: objective.requirements.every(item => item.complete), done: false };
}
export function claimObjective(state) {
  const objective = getObjective(state);
  if (!objective.complete || objective.done) return { ok: false, message: 'Complete every chapter requirement first.' };
  const rewardIsland = getActiveIsland(state).owner === 'player' ? getActiveIsland(state) : playerIslands(state)[0];
  addGoods(state, objective.reward, rewardIsland);
  state.completedObjectives.push(state.objectiveIndex);
  state.objectiveIndex++;
  if (state.objectiveIndex === 8) state.gameStatus = 'victory';
  record(state, state.gameStatus === 'victory' ? 'victory' : 'chapter', `${objective.title} is complete. Your chapter reward has arrived.`);
  return { ok: true, message: state.objectiveIndex === 8 ? 'Victory! Your Aegean league has become a civilization for the ages.' : 'Chapter complete. Your reward has arrived.', reward: objective.reward };
}
export function continueGame(state) {
  state.freeplay = true;
  state.gameStatus = 'playing';
  return { ok: true, message: 'Your empire continues in free play.' };
}

const finite = (value, max = LIMIT) => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= max;
const integer = (value, max = LIMIT) => finite(value, max) && Number.isInteger(value);
function validateLegacy(candidate) {
  const oldKeys = RESOURCE_KEYS.slice(0, 7);
  for (const field of ['resources', 'produced']) if (!candidate[field] || oldKeys.some(key => !integer(candidate[field][key]))) return null;
  if (!Array.isArray(candidate.buildings) || !candidate.buildings.length || candidate.buildings.length > MAP_SIZE * MAP_SIZE) return null;
  const ids = new Set(), tiles = new Set();
  for (const building of candidate.buildings) {
    if (!building || !integer(building.id) || !building.id || !Object.keys(BUILDINGS).slice(0, 11).includes(building.type) || !getTile(building.x, building.y).buildable) return null;
    const tile = `${building.x},${building.y}`;
    if (ids.has(building.id) || tiles.has(tile)) return null;
    ids.add(building.id); tiles.add(tile);
  }
  const legacyIsland = { buildings: candidate.buildings };
  if (countOn(legacyIsland, 'harbor') !== 1 || !integer(candidate.nextId) || candidate.nextId <= Math.max(...ids)) return null;
  if (!integer(candidate.population, countOn(legacyIsland, 'house') * 12) || !integer(candidate.happiness, 100)) return null;
  if (!finite(candidate.tick) || candidate.day !== Math.floor(candidate.tick / 60) + 1 || !finite(candidate.productionProgress, PRODUCTION_INTERVAL) || candidate.productionProgress >= PRODUCTION_INTERVAL) return null;
  if (!integer(candidate.tradeCount) || !integer(candidate.objectiveIndex, 4) || !Array.isArray(candidate.completedObjectives) || candidate.completedObjectives.length !== candidate.objectiveIndex || candidate.completedObjectives.some((value, index) => value !== index)) return null;
  const state = createGame();
  const island = state.islands[0];
  Object.assign(island, { size: MAP_SIZE, legacy: true, buildings: candidate.buildings.map(({ id, type, x, y }) => ({ id, type, x, y })), population: candidate.population, happiness: candidate.happiness });
  state.nextId = candidate.nextId;
  for (const other of state.islands.slice(1)) for (const building of other.buildings) building.id = state.nextId++;
  state.resources = { ...emptyResources(), ...Object.fromEntries(oldKeys.map(key => [key, candidate.resources[key]])) };
  state.produced = { ...emptyResources(), ...Object.fromEntries(oldKeys.map(key => [key, candidate.produced[key]])) };
  for (const key of ['tick', 'day', 'productionProgress', 'tradeCount']) state[key] = candidate[key];
  state.objectiveIndex = Math.min(candidate.objectiveIndex, 3);
  state.completedObjectives = Array.from({ length: state.objectiveIndex }, (_, index) => index);
  state.version = 2;
  grantExistingResearch(state);
  record(state, 'migration', 'Your original polis and stores are preserved. New archipelago chapters begin with the artisans.');
  return state;
}
function grantExistingResearch(state) {
  const grant = id => { if (!id || state.research.includes(id)) return; for (const parent of RESEARCH[id].prerequisites) grant(parent); state.research.push(id); };
  for (const island of playerIslands(state)) for (const building of island.buildings) { grant(buildingResearch(building.type)); if (building.type === 'house' && houseTier(building) >= 2) grant('civicLife'); if (building.type === 'house' && houseTier(building) === 3) grant('philosophy'); }
}
function validateV2(candidate) {
  try {
    if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) return null;
    if (candidate.version === 1) return validateLegacy(candidate);
    const oldProgression = candidate.research === undefined && candidate.religion === undefined;
    if (oldProgression) candidate = { ...candidate, research: [], religion: { patron: null, devotion: 0, level: 0 } };
    if (candidate.version !== 2 || !candidate.config || !owns(RULERS, candidate.config.ruler) || !owns(DIFFICULTIES, candidate.config.difficulty) || !owns(WORLD_SIZES, candidate.config.size) || !integer(candidate.config.seed)) return null;
    for (const field of ['resources', 'produced']) if (!candidate[field] || RESOURCE_KEYS.some(key => !integer(candidate[field][key]))) return null;
    if (!Array.isArray(candidate.rivals) || candidate.rivals.length !== 2) return null;
    const rivalIds = new Set();
    for (const rival of candidate.rivals) {
      if (!rival || !['corinthians', 'rhodians'].includes(rival.id) || rivalIds.has(rival.id) || typeof rival.name !== 'string' || rival.name.length > 80 || typeof rival.leader !== 'string' || rival.leader.length > 80 || !integer(rival.relation, 100) || !finite(rival.power, 500) || !finite(rival.progress, DIFFICULTIES[candidate.config.difficulty].rivalInterval) || rival.progress >= DIFFICULTIES[candidate.config.difficulty].rivalInterval || !finite(rival.glory, 100) || typeof rival.pact !== 'boolean') return null;
      rivalIds.add(rival.id);
    }
    if (!Array.isArray(candidate.islands) || candidate.islands.length !== 7) return null;
    const islandIds = new Set(), ids = new Set();
    for (const island of candidate.islands) {
      if (!island || !['naxos', 'corinth', 'rhodes', 'paros', 'melos', 'delos', 'chios'].includes(island.id) || islandIds.has(island.id) || typeof island.name !== 'string' || !island.name.length || island.name.length > 80 || !['fertile', 'marble', 'volcanic', 'olive'].includes(island.biome) || !['player', 'neutral', ...rivalIds].includes(island.owner) || !integer(island.seed)) return null;
      if (island.mapVersion !== undefined && island.mapVersion !== 2) return null;
      if (island.legacy !== undefined && (island.legacy !== true || island.id !== 'naxos')) return null;
      if (island.size !== (island.legacy ? MAP_SIZE : WORLD_SIZES[candidate.config.size].size)) return null;
      if (!Array.isArray(island.buildings) || island.buildings.length > island.size * island.size) return null;
      const tiles = new Set();
      for (const building of island.buildings) {
        if (!building || !integer(building.id) || !building.id || !owns(BUILDINGS, building.type) || !getTile(building.x, building.y, island).buildable) return null;
        if (building.tier !== undefined && (building.type !== 'house' || ![1, 2, 3].includes(building.tier))) return null;
        const tile = `${building.x},${building.y}`;
        if (ids.has(building.id) || tiles.has(tile)) return null;
        if (BUILDINGS[building.type].coastal && !getTile(building.x, building.y, island).coastal) return null;
        if (BUILDINGS[building.type].terrains && !BUILDINGS[building.type].terrains.includes(getTile(building.x, building.y, island).terrain)) return null;
        ids.add(building.id); tiles.add(tile);
      }
      if (island.owner === 'neutral' ? island.buildings.length !== 0 || island.population !== 0 : countOn(island, 'harbor') !== 1) return null;
      if (!integer(island.population, capacityOn(island)) || !integer(island.happiness, 100)) return null;
      islandIds.add(island.id);
    }
    if (!Array.isArray(candidate.research) || candidate.research.length > Object.keys(RESEARCH).length || new Set(candidate.research).size !== candidate.research.length || candidate.research.some(id => !owns(RESEARCH, id))) return null;
    if (oldProgression) grantExistingResearch(candidate);
    if (candidate.research.some(id => RESEARCH[id].prerequisites.some(parent => !candidate.research.includes(parent)))) return null;
    const faith = candidate.religion;
    if (!faith || !integer(faith.level, 3) || !integer(faith.devotion) || (faith.patron === null ? faith.level !== 0 || faith.devotion !== 0 : !owns(DEITIES, faith.patron) || faith.level < 1)) return null;
    if ((faith.level >= 2 && !candidate.research.includes('priesthood')) || (faith.level >= 3 && !candidate.research.includes('philosophy'))) return null;
    for (const island of playerIslands(candidate)) for (const building of island.buildings) {
      const technology = buildingResearch(building.type);
      if (technology && !candidate.research.includes(technology)) return null;
      if (building.type === 'house' && ((houseTier(building) >= 2 && !candidate.research.includes('civicLife')) || (houseTier(building) === 3 && (!candidate.research.includes('philosophy') || faith.level < 2)))) return null;
    }
    if (!playerIslands(candidate).length || !islandIds.has(candidate.activeIslandId) || !integer(candidate.nextId) || candidate.nextId <= Math.max(...ids)) return null;
    if (!finite(candidate.tick) || candidate.day !== Math.floor(candidate.tick / 60) + 1 || !finite(candidate.productionProgress, PRODUCTION_INTERVAL) || candidate.productionProgress >= PRODUCTION_INTERVAL) return null;
    if (!integer(candidate.tradeCount) || !integer(candidate.objectiveIndex, 8) || !Array.isArray(candidate.completedObjectives) || candidate.completedObjectives.length !== candidate.objectiveIndex || candidate.completedObjectives.some((value, index) => value !== index)) return null;
    if (!Array.isArray(candidate.expeditions) || candidate.expeditions.length > 4 || !integer(candidate.nextExpeditionId) || candidate.nextExpeditionId < 1) return null;
    const destinations = new Set(), expeditionIds = new Set();
    for (const expedition of candidate.expeditions) {
      const island = candidate.islands.find(item => item.id === expedition?.islandId);
      if (!expedition || !integer(expedition.id) || expedition.id < 1 || expedition.id >= candidate.nextExpeditionId || expeditionIds.has(expedition.id) || !island || island.owner !== 'neutral' || destinations.has(island.id) || expedition.duration !== (candidate.config.ruler === 'themistocles' ? 60 : 90) || !finite(expedition.remaining, expedition.duration) || expedition.remaining <= 0) return null;
      destinations.add(island.id); expeditionIds.add(expedition.id);
    }
    if (!Array.isArray(candidate.log) || candidate.log.length > 40 || candidate.log.some(event => !event || typeof event.type !== 'string' || event.type.length > 30 || typeof event.message !== 'string' || event.message.length > 300 || !integer(event.day) || event.day < 1 || event.day > candidate.day)) return null;
    if (!['playing', 'victory'].includes(candidate.gameStatus) || typeof candidate.freeplay !== 'boolean' || (candidate.gameStatus === 'victory' && candidate.objectiveIndex !== 8)) return null;
    return {
      version: 2, config: normalizeConfig(candidate.config), research: [...candidate.research], religion: { patron: faith.patron, devotion: faith.devotion, level: faith.level },
      resources: Object.fromEntries(RESOURCE_KEYS.map(key => [key, candidate.resources[key]])), produced: Object.fromEntries(RESOURCE_KEYS.map(key => [key, candidate.produced[key]])),
      islands: candidate.islands.map(island => ({ id: island.id, name: island.name, biome: island.biome, owner: island.owner, size: island.size, seed: island.seed, ...(island.mapVersion === 2 ? { mapVersion: 2 } : {}), ...(island.legacy ? { legacy: true } : {}), buildings: island.buildings.map(({ id, type, x, y, tier }) => ({ id, type, x, y, ...(tier === undefined ? {} : { tier }) })), population: island.population, happiness: island.happiness })),
      activeIslandId: candidate.activeIslandId, nextId: candidate.nextId, tick: candidate.tick, day: candidate.day, productionProgress: candidate.productionProgress,
      objectiveIndex: candidate.objectiveIndex, completedObjectives: [...candidate.completedObjectives], tradeCount: candidate.tradeCount,
      rivals: candidate.rivals.map(({ id, name, leader, relation, power, progress, glory, pact }) => ({ id, name, leader, relation, power, progress, glory, pact })),
      expeditions: candidate.expeditions.map(({ id, islandId, duration, remaining }) => ({ id, islandId, duration, remaining })), nextExpeditionId: candidate.nextExpeditionId,
      log: candidate.log.map(({ type, message, day }) => ({ type, message, day })), gameStatus: candidate.gameStatus, freeplay: candidate.freeplay,
    };
  } catch { return null; }
}

function migrateV2(candidate) {
  const state = { ...candidate, version: 3, resources: { coins: candidate.resources.coins, knowledge: candidate.resources.knowledge }, ships: [], tradeRoutes: [], nextShipId: 1, nextRouteId: 1,
    islands: candidate.islands.map(island => ({ ...island, inventory: emptyInventory(), buildings: island.buildings.map(building => ({ ...building, footprint: 1, paused: false, workProgress: 0, legacyAccess: true })) })),
  };
  const capital = playerIslands(state)[0];
  for (const key of PHYSICAL_RESOURCES) capital.inventory[key] = candidate.resources[key];
  const allocate = (requested, destination) => {
    for (const [key, amount] of Object.entries(requested)) { const transfer = Math.min(amount, capital.inventory[key]); capital.inventory[key] -= transfer; destination[key] = (destination[key] || 0) + transfer; }
  };
  for (const island of playerIslands(state).slice(1)) allocate({ wood: 25, stone: 12, grain: 12, bread: 12, tools: 5 }, island.inventory);
  state.expeditions = candidate.expeditions.map(expedition => {
    const cargo = {}; allocate({ wood: 20, stone: 10, bread: 10, tools: 3 }, cargo);
    return { ...expedition, originIslandId: capital.id, cargo };
  });
  record(state, 'migration', 'Your goods are now held locally. Existing buildings retain their compact footprints and legacy road access. Connect warehouses and merchant routes as your empire grows.');
  return state;
}
export function validateSave(candidate) {
  try {
    if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) return null;
    if (candidate.version === 1 || candidate.version === 2) { const old = validateV2(candidate); return old ? migrateV2(old) : null; }
    if (candidate.version !== 3 || !Array.isArray(candidate.research) || !candidate.religion || !candidate.resources || Object.keys(candidate.resources).some(key => !['coins', 'knowledge'].includes(key)) || !integer(candidate.resources.coins) || !integer(candidate.resources.knowledge)) return null;
    const base = validateV2({ ...candidate, version: 2, resources: { ...emptyResources(), ...candidate.resources } });
    if (!base) return null;
    for (const island of candidate.islands) {
      if (!island.inventory || PHYSICAL_RESOURCES.some(key => !integer(island.inventory[key])) || Object.keys(island.inventory).some(key => !PHYSICAL_RESOURCES.includes(key))) return null;
      if (island.owner === 'neutral' && PHYSICAL_RESOURCES.some(key => island.inventory[key] !== 0)) return null;
      const occupied = new Set();
      for (const building of island.buildings) {
        if ((building.footprint !== BUILDINGS[building.type].size && !(building.footprint === 1 && building.legacyAccess)) || typeof building.paused !== 'boolean' || !finite(building.workProgress, 1) || (building.legacyAccess !== undefined && typeof building.legacyAccess !== 'boolean')) return null;
        if (['house', 'road', 'harbor'].includes(building.type) && building.paused) return null;
        for (const tile of footprintTiles(building, BUILDINGS)) {
          const key = `${tile.x},${tile.y}`;
          if (!getTile(tile.x, tile.y, island).buildable || occupied.has(key)) return null;
          occupied.add(key);
        }
        if (!building.legacyAccess) {
          if (siteRequirement(building.type, island, building)) return null;
          if (['mine', 'quarry'].includes(building.type) && getTile(building.x, building.y, island).terrain !== 'rock') return null;
          if (building.type === 'claypit' && getTile(building.x, building.y, island).terrain !== 'sand') return null;
        }
      }
    }
    if (!Array.isArray(candidate.ships) || candidate.ships.length > 30 || !Array.isArray(candidate.tradeRoutes) || candidate.tradeRoutes.length > 30 || !integer(candidate.nextShipId) || !candidate.nextShipId || !integer(candidate.nextRouteId) || !candidate.nextRouteId) return null;
    const shipIds = new Set(), routeIds = new Set();
    const validCargo = cargo => cargo && typeof cargo === 'object' && !Array.isArray(cargo) && Object.entries(cargo).every(([key, amount]) => PHYSICAL_RESOURCES.includes(key) && integer(amount));
    const owned = id => candidate.islands.some(island => island.id === id && island.owner === 'player');
    for (const ship of candidate.ships) {
      if (!ship || !integer(ship.id) || !ship.id || ship.id >= candidate.nextShipId || shipIds.has(ship.id) || typeof ship.name !== 'string' || !ship.name.length || ship.name.length > 60 || !owned(ship.islandId) || !validCargo(ship.cargo) || Object.values(ship.cargo).reduce((sum, amount) => sum + amount, 0) > SHIP_CAPACITY || !finite(ship.remaining, SHIPPING_TIME) || ![0, SHIPPING_TIME].includes(ship.duration)) return null;
      if (ship.destinationId === null ? ship.remaining !== 0 : !owned(ship.destinationId) || ship.destinationId === ship.islandId || ship.remaining <= 0 || ship.duration !== SHIPPING_TIME) return null;
      if (ship.routeId !== null && (!integer(ship.routeId) || !ship.routeId)) return null;
      shipIds.add(ship.id);
    }
    for (const route of candidate.tradeRoutes) {
      if (!route || !integer(route.id) || !route.id || route.id >= candidate.nextRouteId || routeIds.has(route.id) || routeProblem(candidate, route, route.id)) return null;
      if (candidate.ships.find(ship => ship.id === route.shipId)?.routeId !== route.id) return null;
      routeIds.add(route.id);
    }
    for (const ship of candidate.ships) if (ship.routeId !== null && !candidate.tradeRoutes.some(route => route.id === ship.routeId && route.shipId === ship.id)) return null;
    for (const expedition of candidate.expeditions) if (!owned(expedition.originIslandId) || !validCargo(expedition.cargo) || Object.values(expedition.cargo).reduce((sum, amount) => sum + amount, 0) > 150) return null;
    return { ...base, version: 3, resources: { ...candidate.resources },
      islands: base.islands.map(island => { const original = candidate.islands.find(item => item.id === island.id); return { ...island, inventory: { ...original.inventory }, buildings: island.buildings.map(building => { const source = original.buildings.find(item => item.id === building.id); return { ...building, footprint: source.footprint, paused: source.paused, workProgress: source.workProgress, ...(source.legacyAccess === undefined ? {} : { legacyAccess: source.legacyAccess }) }; }) }; }),
      ships: candidate.ships.map(ship => ({ id: ship.id, name: ship.name, islandId: ship.islandId, routeId: ship.routeId, cargo: { ...ship.cargo }, destinationId: ship.destinationId, remaining: ship.remaining, duration: ship.duration })),
      tradeRoutes: candidate.tradeRoutes.map(route => ({ id: route.id, name: route.name, shipId: route.shipId, fromIslandId: route.fromIslandId, toIslandId: route.toIslandId, outbound: { ...route.outbound }, inbound: { ...route.inbound }, paused: route.paused })),
      nextShipId: candidate.nextShipId, nextRouteId: candidate.nextRouteId,
      expeditions: candidate.expeditions.map(expedition => ({ id: expedition.id, islandId: expedition.islandId, originIslandId: expedition.originIslandId, remaining: expedition.remaining, duration: expedition.duration, cargo: { ...expedition.cargo } })),
    };
  } catch { return null; }
}
