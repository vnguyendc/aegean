export const MAP_SIZE = 24;
export const RESOURCE_KEYS = ['coins', 'wood', 'stone', 'grain', 'bread', 'olives', 'oil'];
export const PRODUCTION_INTERVAL = 8;
export const PRICES = {
  wood: { buy: 5, sell: 2 }, stone: { buy: 6, sell: 3 },
  grain: { buy: 3, sell: 1 }, bread: { buy: 7, sell: 3 },
  olives: { buy: 4, sell: 2 }, oil: { buy: 12, sell: 7 },
};

const definition = (name, category, description, cost, inputs = {}, outputs = {}, population = 0) =>
  ({ name, category, description, cost, inputs, outputs, population, size: 1 });

export const BUILDINGS = {
  road: definition('Stone road', 'Civic', 'Connect the streets of your growing polis.', { coins: 3, wood: 1 }),
  house: definition('Hearth & home', 'Civic', 'A home for up to 12 citizens. Citizens pay taxes and need food.', { coins: 60, wood: 12, stone: 4 }, {}, {}, 12),
  lumber: definition('Woodcutter', 'Production', 'Produces 5 timber every 8 seconds.', { coins: 65, wood: 15 }, {}, { wood: 5 }),
  quarry: definition('Stone quarry', 'Production', 'Produces 4 stone every 8 seconds.', { coins: 80, wood: 20 }, {}, { stone: 4 }),
  farm: definition('Wheat farm', 'Production', 'Produces 6 grain every 8 seconds. Grain can also feed citizens.', { coins: 50, wood: 15 }, {}, { grain: 6 }),
  bakery: definition('Bakery', 'Production', 'Turns 3 grain into 4 bread every 8 seconds.', { coins: 100, wood: 24, stone: 12 }, { grain: 3 }, { bread: 4 }),
  olive: definition('Olive grove', 'Production', 'Produces 5 olives every 8 seconds.', { coins: 70, wood: 18 }, {}, { olives: 5 }),
  press: definition('Olive press', 'Production', 'Turns 3 olives into 2 olive oil every 8 seconds.', { coins: 130, wood: 28, stone: 20 }, { olives: 3 }, { oil: 2 }),
  market: definition('Agora', 'Civic', 'An agora improves island happiness by 10. One is enough for the island.', { coins: 140, wood: 30, stone: 25 }),
  temple: definition('Temple of Athena', 'Culture', 'A landmark for your polis. Improves happiness by 20.', { coins: 350, wood: 50, stone: 100 }),
  harbor: definition('Trading harbor', 'Civic', 'Trade surplus goods and buy the resources your city needs.', { coins: 0 }),
};

const LIMIT = 1_000_000_000;
const emptyResources = () => Object.fromEntries(RESOURCE_KEYS.map(key => [key, 0]));
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const owns = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

export function getTile(x, y) {
  if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= MAP_SIZE || y >= MAP_SIZE) {
    return { terrain: 'water', buildable: false };
  }
  const distance = Math.hypot(x - 11.5, (y - 11.5) * 1.03);
  const radius = 10.2 + 0.55 * Math.sin(y * 0.9) + 0.35 * Math.cos(x * 0.7);
  let terrain = 'grass';
  if (distance > radius) terrain = 'water';
  else if (distance > radius - 1.15) terrain = 'sand';
  else if ((x - 15) ** 2 + (y - 6) ** 2 < 11 || (x - 18) ** 2 + (y - 15) ** 2 < 5) terrain = 'rock';
  else if ((x - 7) ** 2 + (y - 7) ** 2 < 14 || (x - 14) ** 2 + (y - 17) ** 2 < 15) terrain = 'forest';
  return { terrain, buildable: terrain !== 'water' };
}

export const getBuildingCount = (state, type) => state.buildings.filter(building => building.type === type).length;
export const getPopulationCapacity = state => getBuildingCount(state, 'house') * BUILDINGS.house.population;

export function createGame() {
  const starter = [
    ['harbor', 2, 13], ['market', 10, 12], ['house', 10, 10], ['house', 12, 10],
    ['lumber', 8, 9], ['farm', 13, 12],
    ...Array.from({ length: 7 }, (_, i) => ['road', i + 3, 13]),
    ['road', 9, 12], ...Array.from({ length: 6 }, (_, i) => ['road', i + 8, 11]),
  ];
  const buildings = starter.map(([type, x, y], index) => ({ id: index + 1, type, x, y }));
  return {
    version: 1, resources: { coins: 500, wood: 120, stone: 80, grain: 30, bread: 40, olives: 0, oil: 0 },
    buildings, nextId: buildings.length + 1, population: 12, happiness: 78,
    tick: 0, day: 1, productionProgress: 0, produced: emptyResources(),
    objectiveIndex: 0, completedObjectives: [], tradeCount: 0,
  };
}

export function placeBuilding(state, type, x, y) {
  if (!owns(BUILDINGS, type)) return { ok: false, message: 'Choose a building first.' };
  if (type === 'harbor') return { ok: false, message: 'Your island already has its trading harbor.' };
  if (!getTile(x, y).buildable) return { ok: false, message: 'Choose a tile on the island.' };
  if (state.buildings.some(building => building.x === x && building.y === y)) return { ok: false, message: 'This tile is already occupied.' };
  const specification = BUILDINGS[type];
  const missing = Object.entries(specification.cost).filter(([key, amount]) => state.resources[key] < amount);
  if (missing.length) return { ok: false, message: `Not enough ${missing.map(([key]) => key).join(' or ')}.` };
  for (const [key, amount] of Object.entries(specification.cost)) state.resources[key] -= amount;
  const building = { id: state.nextId++, type, x, y };
  state.buildings.push(building);
  return { ok: true, message: `${specification.name} built.`, building };
}

export function demolish(state, id) {
  const index = state.buildings.findIndex(building => building.id === id);
  if (index < 0) return { ok: false, message: 'No building selected.' };
  const building = state.buildings[index];
  if (building.type === 'harbor') return { ok: false, message: 'The trading harbor is protected.' };
  for (const [key, amount] of Object.entries(BUILDINGS[building.type].cost)) {
    state.resources[key] = Math.min(LIMIT, state.resources[key] + Math.floor(amount / 2));
  }
  state.buildings.splice(index, 1);
  state.population = Math.min(state.population, getPopulationCapacity(state));
  return { ok: true, message: `${BUILDINGS[building.type].name} removed. Half its material cost was returned.` };
}

export const demolition = demolish;

function productionCycle(state) {
  // Raw materials run first so an established chain does not depend on placement order.
  const producers = state.buildings.filter(building => Object.keys(BUILDINGS[building.type].outputs).length);
  producers.sort((a, b) => Object.keys(BUILDINGS[a.type].inputs).length - Object.keys(BUILDINGS[b.type].inputs).length);
  for (const building of producers) {
    const { inputs, outputs } = BUILDINGS[building.type];
    if (Object.entries(inputs).some(([key, amount]) => state.resources[key] < amount)) continue;
    for (const [key, amount] of Object.entries(inputs)) state.resources[key] -= amount;
    for (const [key, amount] of Object.entries(outputs)) {
      const added = Math.min(amount, LIMIT - state.resources[key]);
      state.resources[key] += added;
      state.produced[key] = Math.min(LIMIT, state.produced[key] + added);
    }
  }

  const foodNeeded = Math.ceil(state.population / 12);
  const breadEaten = Math.min(state.resources.bread, foodNeeded);
  state.resources.bread -= breadEaten;
  const remaining = foodNeeded - breadEaten;
  const grainEaten = Math.min(state.resources.grain, remaining * 2);
  state.resources.grain -= grainEaten;
  const fed = grainEaten >= remaining * 2;
  const targetHappiness = clamp((fed ? 62 : 18) + (getBuildingCount(state, 'market') ? 10 : 0)
    + (getBuildingCount(state, 'temple') ? 20 : 0) + (state.resources.oil >= 2 ? 6 : 0), 0, 100);
  state.happiness += clamp(targetHappiness - state.happiness, -6, 4);
  const taxes = Math.floor(state.population * (state.happiness >= 40 ? 0.55 : 0.2));
  state.resources.coins = Math.min(LIMIT, state.resources.coins + taxes);
  if (fed && state.happiness >= 55) {
    const arrivals = Math.max(1, Math.floor(getBuildingCount(state, 'house') / 2));
    state.population = Math.min(getPopulationCapacity(state), state.population + arrivals);
  }
}

export function getRates(state) {
  const snapshot = { ...state, resources: { ...state.resources }, produced: { ...state.produced } };
  productionCycle(snapshot);
  return Object.fromEntries(RESOURCE_KEYS.map(key => [key, snapshot.resources[key] - state.resources[key]]));
}

export function advance(state, seconds = 1) {
  if (!Number.isFinite(seconds) || seconds <= 0) return [];
  const elapsed = Math.min(seconds, 3600, LIMIT - state.tick);
  const wasComplete = getObjective(state).complete;
  state.tick += elapsed;
  state.day = Math.floor(state.tick / 60) + 1;
  state.productionProgress += elapsed;
  while (state.productionProgress >= PRODUCTION_INTERVAL) {
    productionCycle(state);
    state.productionProgress -= PRODUCTION_INTERVAL;
  }
  return !wasComplete && getObjective(state).complete
    ? [{ type: 'objective-ready', message: 'Your chapter is complete. Claim its reward.' }]
    : [];
}

export function trade(state, resource, direction, amount = 10) {
  if (!owns(PRICES, resource) || !['buy', 'sell'].includes(direction) || !Number.isInteger(amount) || amount <= 0 || amount > 10000) {
    return { ok: false, message: 'Choose a valid trade.' };
  }
  const total = PRICES[resource][direction] * amount;
  if (direction === 'buy') {
    if (state.resources.coins < total) return { ok: false, message: 'Not enough drachmae for this trade.' };
    if (state.resources[resource] + amount > LIMIT) return { ok: false, message: 'Your stores are full.' };
    state.resources.coins -= total;
    state.resources[resource] += amount;
  } else {
    if (state.resources[resource] < amount) return { ok: false, message: `Not enough ${resource} to sell.` };
    if (state.resources.coins + total > LIMIT) return { ok: false, message: 'Your treasury is full.' };
    state.resources[resource] -= amount;
    state.resources.coins += total;
  }
  state.tradeCount = Math.min(LIMIT, state.tradeCount + 1);
  return { ok: true, message: `${direction === 'buy' ? 'Bought' : 'Sold'} ${amount} ${resource} for ${total} drachmae.` };
}

const requirement = (label, current, target) => ({ label, current, target, complete: current >= target });

export function getObjective(state) {
  const count = type => getBuildingCount(state, type);
  const objectives = [
    {
      title: 'A place to call home', description: 'Lay the foundations of a new polis. Build one more home for arriving citizens.',
      requirements: [requirement('Homes', count('house'), 3), requirement('Woodcutter', count('lumber'), 1), requirement('Wheat farm', count('farm'), 1)],
      reward: { coins: 150, wood: 35 },
    },
    {
      title: 'Bread for the people', description: 'Build a bakery and turn the wheat harvest into bread. Production runs every 8 seconds.',
      requirements: [requirement('Bakery', count('bakery'), 1), requirement('Bread produced', state.produced.bread, 24)],
      reward: { coins: 200, stone: 30 },
    },
    {
      title: 'The olive coast', description: 'Plant an olive grove, build a press, and open your harbor to trade.',
      requirements: [requirement('Olive grove', count('olive'), 1), requirement('Olive press', count('press'), 1), requirement('Oil produced', state.produced.oil, 12), requirement('Harbor trades', state.tradeCount, 1)],
      reward: { coins: 250, wood: 40, stone: 30 },
    },
    {
      title: 'A city for the ages', description: 'Raise a temple to Athena and welcome 60 citizens. Five homes provide enough room.',
      requirements: [requirement('Temple of Athena', count('temple'), 1), requirement('Citizens', state.population, 60)],
      reward: { coins: 500 },
    },
  ];
  if (state.objectiveIndex >= objectives.length) {
    return { title: 'Your Aegean legacy', description: 'Your polis is thriving. Keep building, trading, and shaping your island.', requirements: [], complete: false, reward: {}, done: true };
  }
  const objective = objectives[state.objectiveIndex];
  return { ...objective, complete: objective.requirements.every(item => item.complete), done: false };
}

export function claimObjective(state) {
  const objective = getObjective(state);
  if (!objective.complete || objective.done) return { ok: false, message: 'Complete every chapter requirement first.' };
  for (const [key, amount] of Object.entries(objective.reward)) state.resources[key] = Math.min(LIMIT, state.resources[key] + amount);
  state.completedObjectives.push(state.objectiveIndex);
  state.objectiveIndex += 1;
  return { ok: true, message: state.objectiveIndex === 4 ? 'Your Aegean legacy begins. Your city is yours to keep growing.' : 'Chapter complete. Your reward has arrived.', reward: objective.reward };
}

export function validateSave(candidate) {
  try {
    if (!candidate || typeof candidate !== 'object' || candidate.version !== 1) return null;
    const finite = (value, max = LIMIT) => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= max;
    const integer = (value, max = LIMIT) => finite(value, max) && Number.isInteger(value);
    for (const field of ['resources', 'produced']) {
      if (!candidate[field] || typeof candidate[field] !== 'object') return null;
      if (RESOURCE_KEYS.some(key => !integer(candidate[field][key]))) return null;
    }
    if (!Array.isArray(candidate.buildings) || candidate.buildings.length < 1 || candidate.buildings.length > MAP_SIZE * MAP_SIZE) return null;
    const ids = new Set();
    const tiles = new Set();
    for (const building of candidate.buildings) {
      if (!building || !integer(building.id) || building.id === 0 || !owns(BUILDINGS, building.type) || !getTile(building.x, building.y).buildable) return null;
      const tile = `${building.x},${building.y}`;
      if (ids.has(building.id) || tiles.has(tile)) return null;
      ids.add(building.id);
      tiles.add(tile);
    }
    if (getBuildingCount(candidate, 'harbor') !== 1) return null;
    if (!integer(candidate.nextId) || candidate.nextId <= Math.max(...ids)) return null;
    if (!integer(candidate.population, getPopulationCapacity(candidate)) || !integer(candidate.happiness, 100)) return null;
    if (!finite(candidate.tick) || !integer(candidate.day) || candidate.day !== Math.floor(candidate.tick / 60) + 1) return null;
    if (!finite(candidate.productionProgress, PRODUCTION_INTERVAL) || candidate.productionProgress >= PRODUCTION_INTERVAL) return null;
    if (!integer(candidate.tradeCount) || !integer(candidate.objectiveIndex, 4)) return null;
    if (!Array.isArray(candidate.completedObjectives) || candidate.completedObjectives.length !== candidate.objectiveIndex
      || candidate.completedObjectives.some((value, index) => value !== index)) return null;
    return {
      version: 1, resources: Object.fromEntries(RESOURCE_KEYS.map(key => [key, candidate.resources[key]])),
      produced: Object.fromEntries(RESOURCE_KEYS.map(key => [key, candidate.produced[key]])),
      buildings: candidate.buildings.map(({ id, type, x, y }) => ({ id, type, x, y })),
      nextId: candidate.nextId, population: candidate.population, happiness: candidate.happiness,
      tick: candidate.tick, day: candidate.day, productionProgress: candidate.productionProgress,
      objectiveIndex: candidate.objectiveIndex, completedObjectives: [...candidate.completedObjectives], tradeCount: candidate.tradeCount,
    };
  } catch {
    return null;
  }
}
