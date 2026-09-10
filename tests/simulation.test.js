import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BUILDINGS, DIFFICULTIES, WORLD_SIZES, RULERS, PRICES, RESOURCE_KEYS, advance, claimObjective, createGame,
  demolish, getObjective, getRates, getTile, placeBuilding, trade, validateSave, getActiveIsland,
  getBuildingCost, getBuildingAvailability, getEmpireStats, getBuildingCount, setActiveIsland,
  colonize, getColonizationCost, getTradePrices, diplomacy, getDiplomacyCost, acquireIsland, continueGame,
  CITIZEN_TIERS, RESEARCH, DEITIES, getResearchStatus, researchTechnology, getHouseUpgrade, upgradeHouse, getCitizenSummary, choosePatron, getReligionStatus, advanceReligion, getPopulationCapacity,
} from '../src/simulation.js';

const clone = state => JSON.parse(JSON.stringify(state));
function freeTile(state, type) {
  const island = getActiveIsland(state);
  for (let y = 0; y < island.size; y++) for (let x = 0; x < island.size; x++) {
    const tile = getTile(x, y, island);
    if (!tile.buildable || island.buildings.some(building => building.x === x && building.y === y)) continue;
    if (['fisher', 'shipyard'].includes(type) && !tile.coastal) continue;
    if (type === 'mine' && tile.terrain !== 'rock') continue;
    return [x, y];
  }
  assert.fail(`No free tile for ${type}`);
}
function build(state, type) {
  const result = placeBuilding(state, type, ...freeTile(state, type));
  assert.equal(result.ok, true, result.message);
  return result.building;
}
function rich(state) { for (const key of RESOURCE_KEYS) state.resources[key] = 10000; state.research = Object.keys(RESEARCH); }
function colony(state, id = 'paros') {
  rich(state);
  if (!getBuildingCount(state, 'shipyard')) build(state, 'shipyard');
  assert.equal(colonize(state, id).ok, true);
  advance(state, 90);
  return state.islands.find(island => island.id === id);
}
function stockFor(state, type) {
  const cost = getBuildingCost(state, type);
  for (const [key, amount] of Object.entries(cost)) {
    if (key === 'coins' || key === 'knowledge' || state.resources[key] >= amount) continue;
    const needed = amount - state.resources[key];
    while (state.resources.coins < getTradePrices(state)[key].buy * needed + (cost.coins || 0)) advance(state, 80);
    assert.equal(trade(state, key, 'buy', needed).ok, true);
  }
  while (state.resources.coins < (cost.coins || 0) || state.resources.knowledge < (cost.knowledge || 0)) advance(state, 80);
}
function learn(state, id) {
  if (state.research.includes(id)) return;
  for (const parent of RESEARCH[id].prerequisites) learn(state, parent);
  for (let n = 0; state.resources.knowledge < RESEARCH[id].cost.knowledge && n < 100; n++) advance(state, 80);
  const result = researchTechnology(state, id); assert.equal(result.ok, true, result.message);
}
function buildEarned(state, type) { const technology = Object.keys(RESEARCH).find(id => RESEARCH[id].unlocks.includes(type)); if (technology) learn(state, technology); stockFor(state, type); return build(state, type); }

test('all setup choices create deterministic valid seven-island worlds with larger maps', () => {
  assert.equal(Object.keys(BUILDINGS).length, 23);
  assert.equal(RESOURCE_KEYS.length, 15);
  for (const ruler of Object.keys(RULERS)) for (const difficulty of Object.keys(DIFFICULTIES)) for (const size of Object.keys(WORLD_SIZES)) {
    const state = createGame({ ruler, difficulty, size });
    assert.deepEqual(createGame({ ruler, difficulty, size }), state);
    assert.deepEqual(validateSave(state), state);
    assert.equal(state.islands.length, 7);
    assert.equal(getActiveIsland(state).size, WORLD_SIZES[size].size);
    assert.equal(getEmpireStats(state).islands, 1);
    assert.equal(state.islands.filter(island => island.owner === 'neutral').length, 4);
  }
  const state = createGame();
  assert.equal(getTile(0, 0, getActiveIsland(state)).terrain, 'water');
  assert.equal(getTile(-1, 0).buildable, false);
  assert.deepEqual(createGame({ ruler: '__proto__', difficulty: 'unknown', size: 'constructor', seed: NaN }), state);
  assert.notDeepEqual(createGame({ seed: 10 }).islands, createGame({ seed: 11 }).islands);
});

test('placement failures are atomic and foreign islands cannot be altered', () => {
  const state = createGame();
  const before = clone(state);
  const occupied = getActiveIsland(state).buildings[0];
  for (const request of [['house', 0, 0], ['house', occupied.x, occupied.y], ['house', 2.5, 4], ['unknown', 10, 9], ['__proto__', 10, 9], ['harbor', 10, 9]]) {
    assert.equal(placeBuilding(state, ...request).ok, false);
    assert.deepEqual(state, before);
  }
  state.resources.coins = 0;
  const poor = clone(state);
  assert.equal(placeBuilding(state, 'house', ...freeTile(state, 'house')).ok, false);
  assert.deepEqual(state, poor);
  state.resources.coins = 500;
  const built = build(state, 'house');
  assert.equal(state.resources.coins, 500 - getBuildingCost(state, 'house').coins);
  assert.equal(getActiveIsland(state).buildings.filter(b => b.id === built.id).length, 1);
  for (const id of ['corinth', 'paros']) {
    setActiveIsland(state, id);
    const foreign = clone(state);
    assert.equal(placeBuilding(state, 'house', ...freeTile(state, 'house')).ok, false);
    assert.equal(demolish(state, built.id).ok, false);
    assert.deepEqual(state, foreign);
  }
  assert.equal(setActiveIsland(state, 'missing').ok, false);
});

test('coastal and rock requirements are enforced without spending resources', () => {
  const state = createGame(); rich(state);
  const island = getActiveIsland(state);
  let inland;
  for (let y = 0; y < island.size; y++) for (let x = 0; x < island.size; x++) {
    const tile = getTile(x, y, island);
    if (tile.buildable && !tile.coastal && tile.terrain !== 'rock' && !island.buildings.some(b => b.x === x && b.y === y)) inland = [x, y];
  }
  const before = clone(state);
  for (const type of ['fisher', 'shipyard', 'mine']) assert.equal(placeBuilding(state, type, ...inland).ok, false);
  assert.deepEqual(state, before);
  for (const type of ['fisher', 'shipyard', 'mine']) build(state, type);
  assert.ok(validateSave(state));
});

test('all four ruler perks change the corresponding economy or military behavior', () => {
  const pericles = createGame({ ruler: 'pericles' });
  const leonidas = createGame({ ruler: 'leonidas' });
  const themistocles = createGame({ ruler: 'themistocles' });
  const artemisia = createGame({ ruler: 'artemisia' });
  assert.equal(getBuildingCost(pericles, 'house').coins, 48);
  assert.equal(getBuildingCost(pericles, 'temple').stone, 80);
  assert.equal(getBuildingCost(pericles, 'mine').coins, BUILDINGS.mine.cost.coins);
  for (const state of [pericles, leonidas]) {
    rich(state); build(state, 'house'); getActiveIsland(state).population = 36;
    build(state, 'school'); build(state, 'barracks'); advance(state, 8);
  }
  assert.equal(pericles.produced.knowledge, 6);
  assert.equal(leonidas.produced.knowledge, 4);
  assert.equal(getEmpireStats(leonidas).power - getEmpireStats(pericles).power, 15);
  advance(pericles, 80); advance(leonidas, 80);
  assert.equal(getActiveIsland(leonidas).happiness - getActiveIsland(pericles).happiness, 5);
  for (const state of [themistocles, artemisia]) { rich(state); build(state, 'fisher'); advance(state, 8); }
  assert.equal(themistocles.produced.fish, artemisia.produced.fish + 1);
  assert.equal(getColonizationCost(themistocles, 'paros').coins, 263);
  assert.equal(getColonizationCost(artemisia, 'paros').coins, 350);
  build(themistocles, 'shipyard');
  assert.equal(colonize(themistocles, 'paros').expedition.duration, 60);
  assert.equal(getTradePrices(artemisia).oil.sell, 9);
  assert.equal(getTradePrices(themistocles).oil.sell, 7);
  assert.equal(diplomacy(artemisia, 'corinthians', 'gift').ok, true);
  assert.equal(artemisia.rivals[0].relation, 55);
  assert.equal(getDiplomacyCost(artemisia, 'corinthians', 'pact').coins, 150);
});

test('difficulty changes supplies, food needs, tax income, and rival expansion timing', () => {
  const easy = createGame({ difficulty: 'easy' });
  const hard = createGame({ difficulty: 'hard' });
  assert.ok(easy.resources.coins > hard.resources.coins);
  for (const state of [easy, hard]) {
    getActiveIsland(state).population = 24;
    getActiveIsland(state).buildings = getActiveIsland(state).buildings.filter(b => b.type !== 'farm');
    state.resources.coins = 0; state.resources.bread = 50;
  }
  advance(easy, 8); advance(hard, 8);
  assert.equal(easy.resources.bread, 48);
  assert.equal(hard.resources.bread, 47);
  assert.ok(easy.resources.coins > hard.resources.coins);
  advance(easy, 450); advance(hard, 450);
  assert.equal(easy.islands.filter(i => i.owner === 'neutral').length, 4);
  assert.equal(hard.islands.filter(i => i.owner === 'neutral').length, 2);
});

test('processing honors source ordering and academy inputs without depending on placement order', () => {
  const state = createGame(); rich(state);
  const island = getActiveIsland(state);
  build(state, 'house'); island.population = 36;
  build(state, 'school'); build(state, 'potter'); build(state, 'smithy'); build(state, 'bakery');
  island.buildings = island.buildings.filter(b => !['farm', 'lumber'].includes(b.type));
  for (const key of RESOURCE_KEYS) state.resources[key] = key === 'coins' ? 10000 : 0;
  advance(state, 8);
  for (const key of ['bread', 'pottery', 'tools']) assert.equal(state.produced[key], 0);
  assert.equal(state.produced.knowledge, 2);
  rich(state);
  build(state, 'mine'); build(state, 'lumber'); build(state, 'claypit'); build(state, 'farm');
  for (const key of RESOURCE_KEYS) state.resources[key] = 0;
  advance(state, 8);
  assert.equal(state.produced.bread, 4);
  assert.equal(state.produced.pottery, 2);
  assert.equal(state.produced.tools, 2);
  assert.equal(state.produced.knowledge, 8);
});

test('biome bonuses produce different yields for the same building', () => {
  const state = createGame();
  const island = getActiveIsland(state);
  island.population = 0;
  advance(state, 8);
  assert.equal(state.produced.grain, 8);
  state.research = ['masonry'];
  island.biome = 'marble';
  advance(state, 8);
  assert.equal(state.produced.grain, 14);
  build(state, 'quarry');
  advance(state, 8);
  assert.equal(state.produced.stone, 6);
});

test('rates are a read-only production preview including all owned islands', () => {
  const state = createGame(); colony(state);
  const before = clone(state);
  const rates = getRates(state);
  assert.deepEqual(state, before);
  advance(state, 8 - state.productionProgress);
  for (const key of RESOURCE_KEYS) assert.equal(state.resources[key] - before.resources[key], rates[key]);
});

test('food demand includes each island and shortage does not favor island ordering', () => {
  const state = createGame(); const second = colony(state);
  for (const island of state.islands.filter(i => i.owner === 'player')) { island.population = 6; island.buildings = island.buildings.filter(b => b.type !== 'farm'); }
  state.resources.bread = 10; state.resources.fish = 0; state.resources.grain = 0;
  advance(state, 8 - state.productionProgress);
  assert.equal(state.resources.bread, 8);
  assert.equal(second.population, 7);
  for (const key of ['bread', 'fish', 'grain']) state.resources[key] = 0;
  const before = clone(state);
  const reversed = clone(state); reversed.islands.reverse();
  advance(state, 80); advance(reversed, 80);
  for (const island of state.islands) {
    const other = reversed.islands.find(i => i.id === island.id);
    assert.equal(island.happiness, other.happiness);
    assert.equal(island.population, before.islands.find(i => i.id === island.id).population);
  }
});

test('trades are atomic, preserve accounting, and never permit a pact or ruler arbitrage loop', () => {
  const state = createGame(); const before = clone(state);
  for (const request of [['oil', 'sell', 10], ['coins', 'buy', 10], ['knowledge', 'buy', 10], ['wood', 'buy', -10], ['wood', 'buy', NaN], ['wood', 'buy', 0.5], ['wood', 'steal', 10]]) {
    assert.equal(trade(state, ...request).ok, false); assert.deepEqual(state, before);
  }
  assert.equal(trade(state, 'wood', 'buy', 10).ok, true);
  assert.equal(trade(state, 'wood', 'sell', 10).ok, true);
  assert.equal(state.resources.wood, before.resources.wood);
  assert.equal(state.resources.coins, before.resources.coins - (PRICES.wood.buy - PRICES.wood.sell) * 10);
  for (const ruler of Object.keys(RULERS)) for (const pactCount of [0, 1, 2]) {
    const game = createGame({ ruler }); game.rivals.forEach((rival, index) => { rival.pact = index < pactCount; });
    for (const price of Object.values(getTradePrices(game))) assert.ok(price.buy > price.sell);
  }
});

test('demolition refunds discounted cost once and protects capacity and the harbor', () => {
  const state = createGame(); const island = getActiveIsland(state); const before = clone(state);
  assert.equal(demolish(state, island.buildings.find(b => b.type === 'harbor').id).ok, false);
  assert.deepEqual(state, before);
  const house = build(state, 'house'); const coins = state.resources.coins; island.population = 36;
  assert.equal(demolish(state, house.id).ok, true);
  assert.equal(state.resources.coins, coins + 24);
  assert.equal(island.population, 24);
  assert.equal(demolish(state, house.id).ok, false);
});

test('colonization charges once, reserves a neutral destination, and arrives exactly at the boundary', () => {
  const state = createGame(); const before = clone(state);
  assert.equal(colonize(state, 'paros').ok, false); assert.deepEqual(state, before);
  rich(state); build(state, 'shipyard');
  const coins = state.resources.coins;
  assert.equal(colonize(state, 'paros').ok, true);
  assert.equal(state.resources.coins, coins - getColonizationCost(state, 'paros').coins);
  const sent = clone(state);
  assert.equal(colonize(state, 'paros').ok, false); assert.equal(colonize(state, 'corinth').ok, false); assert.deepEqual(state, sent);
  advance(state, 89.5);
  assert.equal(state.islands.find(i => i.id === 'paros').owner, 'neutral');
  assert.equal(state.expeditions[0].remaining, 0.5);
  assert.ok(validateSave(state));
  const restored = validateSave(state);
  advance(state, 0.5); advance(restored, 0.5);
  assert.deepEqual(restored, state);
  const island = state.islands.find(i => i.id === 'paros');
  assert.equal(island.owner, 'player'); assert.equal(island.buildings.length, 3); assert.equal(state.expeditions.length, 0);
  assert.ok(validateSave(state));
  setActiveIsland(state, 'paros'); build(state, 'house');
});

test('rivals expand around reservations and always leave two neutral island opportunities', () => {
  const state = createGame({ difficulty: 'hard' });
  advance(state, 400); rich(state); build(state, 'shipyard'); colonize(state, 'paros');
  advance(state, 50);
  assert.equal(state.islands.find(i => i.id === 'paros').owner, 'neutral');
  assert.equal(state.islands.filter(i => i.owner === 'neutral').length, 2);
  advance(state, 40);
  assert.equal(state.islands.find(i => i.id === 'paros').owner, 'player');
  advance(state, 3000);
  assert.equal(state.islands.filter(i => i.owner === 'neutral').length, 1);
  assert.equal(getEmpireStats(state).islands, 2);
  assert.ok(validateSave(state));
});

test('diplomacy and acquisition enforce relation, cost, ownership, and protected final islands', () => {
  const state = createGame(); const before = clone(state);
  assert.equal(diplomacy(state, 'missing', 'gift').ok, false);
  assert.equal(diplomacy(state, 'corinthians', 'pact').ok, false);
  assert.equal(acquireIsland(state, 'corinth').ok, false); assert.deepEqual(state, before);
  assert.equal(diplomacy(state, 'corinthians', 'gift').ok, true);
  assert.equal(diplomacy(state, 'corinthians', 'gift').ok, true);
  const coins = state.resources.coins;
  assert.equal(diplomacy(state, 'corinthians', 'pact').ok, true);
  assert.equal(state.resources.coins, coins - 200);
  assert.equal(state.resources.knowledge, 20);
  const signed = clone(state);
  assert.equal(diplomacy(state, 'corinthians', 'pact').ok, false); assert.equal(acquireIsland(state, 'corinth').ok, false); assert.deepEqual(state, signed);
  advance(state, 700); rich(state);
  const expansion = state.islands.find(i => i.owner === 'corinthians' && i.id !== 'corinth');
  assert.ok(expansion);
  assert.equal(acquireIsland(state, expansion.id).ok, true);
  assert.equal(expansion.owner, 'player');
  assert.equal(acquireIsland(state, 'corinth').ok, false);
});

test('pacts or adequate defenses prevent recurring sea levies', () => {
  const state = createGame({ difficulty: 'hard' });
  advance(state, 450); rich(state);
  const allied = clone(state); allied.rivals.forEach(rival => { rival.pact = true; });
  const defended = clone(state); for (let n = 0; n < 6; n++) build(defended, 'barracks');
  const defenseCoins = defended.resources.coins;
  const coins = state.resources.coins;
  advance(state, 450); advance(allied, 450); advance(defended, 450);
  assert.equal(allied.resources.coins - state.resources.coins, 240);
  assert.equal(defended.resources.coins - defenseCoins, allied.resources.coins - coins);
  assert.ok(state.log.some(event => event.message.includes('sea levy')));
});

test('simulation batching and save resume preserve world events and colony timing', () => {
  const state = createGame({ difficulty: 'hard' }); rich(state); build(state, 'shipyard'); colonize(state, 'paros');
  const batched = clone(state);
  advance(batched, 950);
  for (let n = 0; n < 950; n++) advance(state, 1);
  assert.deepEqual(state.resources, batched.resources);
  assert.deepEqual(state.islands, batched.islands);
  assert.deepEqual(state.log, batched.log);
  assert.equal(state.tick, batched.tick);
  for (let n = 0; n < 2; n++) assert.ok(Math.abs(state.rivals[n].glory - batched.rivals[n].glory) < 1e-8);
});

for (const ruler of Object.keys(RULERS)) for (const difficulty of Object.keys(DIFFICULTIES)) for (const patron of Object.keys(DEITIES)) test(`all eight chapters are reachable with earned resources: ${ruler}, ${difficulty}, ${patron}`, () => {
  const state = createGame({ ruler, difficulty });
  choosePatron(state, patron);
  assert.equal(claimObjective(state).ok, false);
  buildEarned(state, 'house'); assert.equal(claimObjective(state).ok, true);
  buildEarned(state, 'bakery'); advance(state, 48); assert.equal(claimObjective(state).ok, true);
  buildEarned(state, 'olive'); buildEarned(state, 'press'); advance(state, 48);
  assert.equal(trade(state, 'oil', 'sell', 10).ok, true); assert.equal(claimObjective(state).ok, true);
  buildEarned(state, 'quarry'); buildEarned(state, 'claypit'); buildEarned(state, 'potter'); buildEarned(state, 'mine'); buildEarned(state, 'smithy');
  learn(state, 'civicLife'); advance(state, 160);
  const homes = getActiveIsland(state).buildings.filter(building => building.type === 'house');
  assert.equal(upgradeHouse(state, homes[0].id).ok, true, getHouseUpgrade(state, homes[0].id).reason);
  assert.equal(claimObjective(state).ok, true);
  buildEarned(state, 'school');
  buildEarned(state, 'shipyard');
  while (state.resources.coins < 350 || state.resources.wood < 80 || state.resources.stone < 40 || state.resources.tools < 10) advance(state, 80);
  assert.equal(colonize(state, state.islands.find(island => island.owner === 'neutral').id).ok, true); advance(state, 90); assert.equal(claimObjective(state).ok, true);
  buildEarned(state, 'house'); buildEarned(state, 'house'); buildEarned(state, 'farm');
  advance(state, 160); buildEarned(state, 'theater'); learn(state, 'philosophy');
  while (state.resources.coins < 400) advance(state, 80);
  diplomacy(state, 'corinthians', 'gift'); diplomacy(state, 'corinthians', 'gift'); diplomacy(state, 'corinthians', 'pact');
  assert.equal(claimObjective(state).ok, true);
  const target = state.islands.find(island => island.owner === 'neutral');
  while (state.resources.coins < 350 || state.resources.wood < 80 || state.resources.stone < 40 || state.resources.tools < 10) advance(state, 80);
  assert.equal(colonize(state, target.id).ok, true); advance(state, 90);
  buildEarned(state, 'vineyard'); buildEarned(state, 'winery');
  buildEarned(state, 'potter'); buildEarned(state, 'claypit'); buildEarned(state, 'olive'); buildEarned(state, 'press'); buildEarned(state, 'farm');
  for (const island of state.islands.filter(i => i.owner === 'player')) {
    setActiveIsland(state, island.id);
    const needed = island.id === 'naxos' ? 5 : 4;
    while (getBuildingCount(state, 'house', island) < needed) buildEarned(state, 'house');
    if (!getBuildingCount(state, 'market', island)) buildEarned(state, 'market');
    buildEarned(state, 'temple');
    if (!getBuildingCount(state, 'barracks')) buildEarned(state, 'barracks');
  }
  advance(state, 400);
  assert.equal(advanceReligion(state).ok, true, getReligionStatus(state).reason);
  assert.equal(claimObjective(state).ok, true, JSON.stringify(getObjective(state)));
  setActiveIsland(state, 'naxos');
  for (const home of homes) {
    if ((home.tier || 1) === 1) { assert.equal(upgradeHouse(state, home.id).ok, true, getHouseUpgrade(state, home.id).reason); advance(state, 80); }
    assert.equal(upgradeHouse(state, home.id).ok, true, getHouseUpgrade(state, home.id).reason); advance(state, 80);
  }
  assert.equal(advanceReligion(state).ok, true, getReligionStatus(state).reason);
  buildEarned(state, 'monument'); advance(state, 80);
  assert.equal(claimObjective(state).ok, true, JSON.stringify(getObjective(state)));
  assert.equal(getObjective(state).done, true);
  assert.equal(state.gameStatus, 'victory');
  assert.ok(getEmpireStats(state).population >= 156);
  assert.equal(getCitizenSummary(state)[2].homes, 3);
  assert.equal(state.religion.level, 3);
  assert.equal(getEmpireStats(state).islands, 3);
  assert.ok(validateSave(state));
  const finished = clone(state); assert.equal(claimObjective(state).ok, false); assert.deepEqual(state, finished);
  assert.equal(continueGame(state).ok, true); assert.equal(state.gameStatus, 'playing'); assert.equal(state.freeplay, true);
  assert.ok(state.tick < 6000, `Campaign took ${state.tick} simulated seconds`);
});

function legacySave() {
  const types = [['harbor', 2, 13], ['market', 10, 12], ['house', 10, 10], ['house', 12, 10], ['lumber', 8, 9], ['farm', 13, 12]];
  return { version: 1, resources: { coins: 1234, wood: 88, stone: 72, grain: 11, bread: 30, olives: 9, oil: 14 }, produced: { coins: 0, wood: 123, stone: 15, grain: 9, bread: 11, olives: 2, oil: 4 },
    buildings: types.map(([type, x, y], index) => ({ id: index + 1, type, x, y })), nextId: 7, population: 21, happiness: 84, tick: 123.5, day: 3, productionProgress: 3.5, objectiveIndex: 4, completedObjectives: [0, 1, 2, 3], tradeCount: 9 };
}
test('version-one migration exactly preserves old island geometry, buildings, inventory, and production', () => {
  const legacy = legacySave(); const state = validateSave(legacy);
  assert.ok(state);
  assert.equal(state.version, 2);
  assert.equal(getActiveIsland(state).legacy, true);
  assert.equal(getActiveIsland(state).size, 24);
  assert.deepEqual(getActiveIsland(state).buildings, legacy.buildings);
  for (const key of Object.keys(legacy.resources)) { assert.equal(state.resources[key], legacy.resources[key]); assert.equal(state.produced[key], legacy.produced[key]); }
  assert.equal(getActiveIsland(state).population, 21);
  assert.equal(getActiveIsland(state).happiness, 84);
  assert.equal(state.tick, 123.5);
  assert.equal(state.tradeCount, 9);
  assert.equal(state.objectiveIndex, 3);
  assert.equal(new Set(state.islands.flatMap(i => i.buildings).map(b => b.id)).size, state.islands.flatMap(i => i.buildings).length);
  assert.deepEqual(validateSave(state), state);
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) assert.deepEqual(getTile(x, y, getActiveIsland(state)), getTile(x, y));
  const bad = legacySave(); bad.resources.coins = -1; assert.equal(validateSave(bad), null);
});

test('save validation rejects malformed state, overlapping tiles, impossible ownership, and invalid expeditions', () => {
  const mutations = [
    s => { s.version = 3; }, s => { s.resources.coins = NaN; }, s => { s.resources.wood = -1; },
    s => { s.resources.bread = Infinity; }, s => { delete s.produced; }, s => { s.config.ruler = '__proto__'; },
    s => { s.islands[1].buildings[0].id = s.islands[0].buildings[0].id; },
    s => { s.islands[0].buildings[1].x = s.islands[0].buildings[0].x; s.islands[0].buildings[1].y = s.islands[0].buildings[0].y; },
    s => { s.islands[0].buildings[1].x = -1; }, s => { s.islands[0].buildings[1].type = 'constructor'; },
    s => { s.islands[0].population = 9999; }, s => { s.islands[0].happiness = 101; }, s => { s.nextId = 1; },
    s => { s.day = 10; }, s => { s.productionProgress = 8; }, s => { s.completedObjectives = [0]; },
    s => { s.objectiveIndex = -1; }, s => { s.islands[0].buildings = s.islands[0].buildings.filter(b => b.type !== 'harbor'); },
    s => { s.islands[0].owner = 'neutral'; }, s => { s.islands[0].size = 1000; }, s => { s.islands.pop(); },
    s => { s.rivals[0].relation = 101; }, s => { s.rivals[0].progress = 10000; }, s => { s.rivals[0].id = s.rivals[1].id; },
    s => { s.activeIslandId = 'atlantis'; }, s => { s.expeditions.push({ id: 1, islandId: 'paros', remaining: 0, duration: 90 }); s.nextExpeditionId = 2; },
    s => { s.expeditions.push({ id: 1, islandId: 'corinth', remaining: 10, duration: 90 }); s.nextExpeditionId = 2; },
    s => { s.gameStatus = 'victory'; }, s => { s.log = [{ type: 'x', message: 'x', day: 10000 }]; },
  ];
  for (const mutate of mutations) { const state = createGame(); mutate(state); assert.equal(validateSave(state), null, String(mutate)); }
  for (const value of [null, undefined, [], {}, 4, 'hello']) assert.equal(validateSave(value), null);
  const original = createGame(); const restored = validateSave(original);
  restored.resources.coins = 0; restored.islands[0].buildings[0].x = 0; restored.rivals[0].relation = 1;
  assert.equal(original.resources.coins, 650); assert.notEqual(original.islands[0].buildings[0].x, 0); assert.equal(original.rivals[0].relation, 30);
});

test('fractional time and prolonged hunger keep all state bounded and saveable', () => {
  const state = createGame(); const before = clone(state);
  advance(state, NaN); advance(state, -1); advance(state, Infinity); assert.deepEqual(state, before);
  advance(state, 3.5); assert.deepEqual(state.resources, before.resources);
  advance(state, 4.5); assert.equal(state.produced.wood, 5);
  getActiveIsland(state).buildings = getActiveIsland(state).buildings.filter(b => b.type !== 'farm');
  state.resources.bread = 0; state.resources.grain = 0;
  advance(state, 3600);
  for (const amount of Object.values(state.resources)) assert.ok(Number.isFinite(amount) && amount >= 0);
  assert.ok(getActiveIsland(state).happiness < 40);
  assert.ok(validateSave(state));
});

test('research bootstraps from agoras and enforces a permanent prerequisite graph atomically', () => {
  const state = createGame({ ruler: 'leonidas' });
  const before = clone(state);
  assert.equal(researchTechnology(state, 'masonry').ok, false);
  assert.equal(researchTechnology(state, '__proto__').ok, false);
  assert.deepEqual(state, before);
  advance(state, 96);
  assert.equal(state.resources.knowledge, 12);
  assert.equal(getBuildingAvailability(state, 'quarry').available, false);
  assert.equal(researchTechnology(state, 'masonry').ok, true);
  assert.equal(state.resources.knowledge, 0);
  assert.equal(getBuildingAvailability(state, 'quarry').available, true);
  const unlocked = clone(state);
  assert.equal(researchTechnology(state, 'masonry').ok, false);
  assert.equal(researchTechnology(state, 'philosophy').ok, false);
  assert.deepEqual(state, unlocked);
  advance(state, 144);
  assert.equal(researchTechnology(state, 'pottery').ok, true);
  assert.equal(getBuildingAvailability(state, 'potter').available, true);
  assert.ok(validateSave(state));
});

test('house upgrades require full homes, research, local services and resources, then preserve tier capacity', () => {
  const state = createGame();
  const island = getActiveIsland(state);
  const house = island.buildings.find(building => building.type === 'house');
  const before = clone(state);
  assert.equal(upgradeHouse(state, house.id).ok, false);
  assert.equal(upgradeHouse(state, island.buildings[0].id).ok, false);
  assert.deepEqual(state, before);
  rich(state); island.population = 24;
  const oldCapacity = getPopulationCapacity(state);
  const quote = getHouseUpgrade(state, house.id);
  assert.equal(quote.available, true); assert.equal(quote.targetTier, 2);
  const coins = state.resources.coins;
  assert.equal(upgradeHouse(state, house.id).ok, true);
  assert.equal(state.resources.coins, coins - quote.cost.coins);
  assert.equal(house.tier, 2);
  assert.equal(getPopulationCapacity(state), oldCapacity + 6);
  assert.equal(getCitizenSummary(state).reduce((sum, tier) => sum + tier.population, 0), island.population);
  assert.equal(getCitizenSummary(state)[1].homes, 1);
  assert.equal(getBuildingAvailability(state, 'temple').available, true);
  assert.deepEqual(validateSave(state), state);
  const after = clone(state);
  assert.equal(upgradeHouse(state, house.id).ok, false);
  assert.deepEqual(state, after);
  setActiveIsland(state, 'corinth');
  assert.equal(upgradeHouse(state, state.islands[1].buildings.find(b => b.type === 'house').id).ok, false);
});

test('higher citizen classes pay more tax and consume luxuries; shortages stop growth without removing tiers', () => {
  const state = createGame({ ruler: 'leonidas' }); rich(state);
  const island = getActiveIsland(state); island.population = 24;
  const house = island.buildings.find(building => building.type === 'house');
  upgradeHouse(state, house.id);
  const settlers = clone(state); delete settlers.islands[0].buildings.find(b => b.id === house.id).tier;
  const money = state.resources.coins, oil = state.resources.oil, pottery = state.resources.pottery;
  advance(state, 8); advance(settlers, 8);
  assert.ok(state.resources.coins - money > settlers.resources.coins - money);
  assert.equal(state.resources.oil, oil - 1); assert.equal(state.resources.pottery, pottery - 1);
  state.resources.oil = 0; state.resources.pottery = 0;
  const population = island.population, happiness = island.happiness;
  advance(state, 160);
  assert.equal(island.population, population);
  assert.equal(house.tier, 2);
  assert.ok(island.happiness < happiness);
  assert.equal(getCitizenSummary(state)[1].needs.find(need => need.label === 'Olive oil').satisfied, false);
  state.resources.oil = 100; state.resources.pottery = 100;
  advance(state, 80);
  assert.ok(island.population > population);
  assert.ok(validateSave(state));
});

test('religion selection, advancement, and all four patron blessings have measurable effects', () => {
  for (const patron of Object.keys(DEITIES)) {
    const state = createGame({ ruler: 'leonidas' }); rich(state);
    const island = getActiveIsland(state); island.population = 24;
    const house = island.buildings.find(b => b.type === 'house'); upgradeHouse(state, house.id);
    build(state, 'school'); build(state, 'fisher'); build(state, 'temple');
    const unblessed = clone(state);
    assert.equal(advanceReligion(state).ok, false);
    assert.equal(choosePatron(state, patron).ok, true);
    const chosen = clone(state);
    assert.equal(choosePatron(state, patron).ok, false); assert.equal(choosePatron(state, '__proto__').ok, false); assert.deepEqual(state, chosen);
    advance(state, 8); advance(unblessed, 8);
    if (patron === 'athena') assert.equal(state.produced.knowledge, unblessed.produced.knowledge + 1);
    if (patron === 'demeter') assert.equal(state.produced.grain, unblessed.produced.grain + 1);
    if (patron === 'poseidon') { assert.equal(state.produced.fish, unblessed.produced.fish + 1); assert.ok(getColonizationCost(state).coins < getColonizationCost(unblessed).coins); }
    if (patron === 'apollo') {
      island.buildings = island.buildings.filter(b => b.type !== 'temple');
      unblessed.islands[0].buildings = unblessed.islands[0].buildings.filter(b => b.type !== 'temple');
      advance(state, 80); advance(unblessed, 80);
      assert.equal(island.happiness, unblessed.islands[0].happiness + 3);
      build(state, 'temple');
    }
    advance(state, 160);
    const status = getReligionStatus(state); const coins = state.resources.coins; const devotion = state.religion.devotion;
    assert.equal(status.available, true, status.reason);
    assert.equal(advanceReligion(state).ok, true);
    assert.equal(state.resources.coins, coins - status.nextCost.coins);
    assert.equal(state.religion.devotion, devotion - status.devotionCost);
    assert.equal(state.religion.level, 2);
    const unmet = clone(state); assert.equal(advanceReligion(state).ok, false); assert.deepEqual(state, unmet);
    build(state, 'temple'); advance(state, 240);
    assert.equal(advanceReligion(state).ok, true, getReligionStatus(state).reason);
    assert.equal(state.religion.level, 3);
    assert.equal(getReligionStatus(state).completed, true);
    const finished = clone(state); assert.equal(advanceReligion(state).ok, false); assert.deepEqual(state, finished);
    assert.ok(validateSave(state));
  }
});

test('aristocrat upgrades require philosophy and a civic cult and survive save, rate previews, and demolition', () => {
  const state = createGame(); rich(state);
  const island = getActiveIsland(state);
  build(state, 'house'); build(state, 'house'); island.population = 48;
  const home = island.buildings.find(b => b.type === 'house'); upgradeHouse(state, home.id); advance(state, 80);
  build(state, 'theater'); build(state, 'temple');
  assert.equal(getHouseUpgrade(state, home.id).available, false);
  choosePatron(state, 'athena'); advance(state, 160); advanceReligion(state);
  assert.equal(upgradeHouse(state, home.id).ok, true, getHouseUpgrade(state, home.id).reason);
  assert.equal(home.tier, 3);
  assert.equal(getPopulationCapacity(state), 60);
  const before = clone(state), rate = getRates(state);
  assert.deepEqual(state, before);
  const restored = validateSave(state); assert.deepEqual(restored, state);
  advance(state, 8 - state.productionProgress); advance(restored, 8 - restored.productionProgress);
  assert.deepEqual(restored, state);
  assert.equal(state.resources.wine - before.resources.wine, rate.wine);
  assert.ok(rate.wine < 0);
  const coins = state.resources.coins;
  assert.equal(demolish(state, home.id).ok, true);
  assert.equal(state.resources.coins - coins, Math.floor((getBuildingCost(state, 'house').coins + 120 + 320) / 2));
  assert.equal(getPopulationCapacity(state), 36);
});

test('additive v2 migration grants existing building research and preserves map geometry and stores', () => {
  const old = createGame(); rich(old); build(old, 'mine'); build(old, 'smithy');
  delete old.research; delete old.religion;
  old.islands.forEach(island => island.buildings.forEach(building => { delete building.tier; }));
  const before = clone(old), migrated = validateSave(old);
  assert.ok(migrated);
  assert.deepEqual(migrated.resources, before.resources);
  assert.deepEqual(migrated.islands, before.islands);
  assert.ok(migrated.research.includes('metallurgy')); assert.ok(migrated.research.includes('masonry'));
  assert.deepEqual(migrated.religion, { patron: null, devotion: 0, level: 0 });
  assert.deepEqual(old, before);
  assert.deepEqual(validateSave(migrated), migrated);
});

test('save validation rejects invalid research, faith, and household tiers', () => {
  const corruptions = [
    s => { s.research = ['architecture']; }, s => { s.research = ['masonry', 'masonry']; }, s => { s.research = ['__proto__']; },
    s => { s.research = null; }, s => { delete s.religion; }, s => { s.religion.patron = '__proto__'; },
    s => { s.religion.level = 3; }, s => { s.religion.devotion = -1; }, s => { s.religion.devotion = Infinity; },
    s => { s.religion = { patron: 'athena', level: 2, devotion: 0 }; },
    s => { s.islands[0].buildings.find(b => b.type === 'house').tier = 4; },
    s => { s.islands[0].buildings.find(b => b.type === 'house').tier = 2; },
    s => { s.islands[0].buildings[0].tier = 1; },
    s => { s.islands[0].mapVersion = 5; },
  ];
  for (const corrupt of corruptions) { const state = createGame(); corrupt(state); assert.equal(validateSave(state), null, String(corrupt)); }
});

test('seeds reproduce entire terrain grids and meaningfully change coastlines, forests, and rock deposits', () => {
  const terrainGrid = island => Array.from({ length: island.size ** 2 }, (_, index) => getTile(index % island.size, Math.floor(index / island.size), island).terrain);
  const first = createGame({ seed: 13579 }), same = createGame({ seed: 13579 }), second = createGame({ seed: 97531 });
  for (let index = 0; index < 7; index++) {
    const a = terrainGrid(first.islands[index]), b = terrainGrid(second.islands[index]);
    assert.deepEqual(a, terrainGrid(same.islands[index]));
    for (const terrain of ['water', 'forest', 'rock']) assert.ok(a.filter((tile, i) => (tile === terrain) !== (b[i] === terrain)).length > 12, `${first.islands[index].name}: ${terrain}`);
  }
  assert.notDeepEqual(terrainGrid(createGame({ seed: 0 }).islands[0]), terrainGrid(createGame({ seed: 1000000000 }).islands[0]));
  for (const size of Object.keys(WORLD_SIZES)) for (const seed of [0, 1, 13, 99, 431, 2048, 13579, 987654321, 1000000000]) {
    const state = createGame({ size, seed });
    assert.ok(validateSave(state), `${size}, seed ${seed}`);
    for (const island of state.islands) {
      const grid = terrainGrid(island);
      assert.ok(grid.includes('rock')); assert.ok(grid.includes('forest'));
      if (island.buildings.length) { const harbor = island.buildings.find(b => b.type === 'harbor'); assert.ok(getTile(harbor.x, harbor.y, island).coastal); }
    }
  }
});

test('multiple simultaneous colony voyages retain distinct reserved targets through rivalry and save resume', () => {
  const state = createGame({ difficulty: 'hard', seed: 2048 }); rich(state); build(state, 'shipyard'); advance(state, 400);
  assert.equal(colonize(state, 'paros').ok, true); assert.equal(colonize(state, 'chios').ok, true);
  assert.equal(new Set(state.expeditions.map(voyage => voyage.id)).size, 2);
  advance(state, 50);
  assert.equal(state.expeditions.length, 2);
  for (const id of ['paros', 'chios']) assert.equal(state.islands.find(island => island.id === id).owner, 'neutral');
  const restored = validateSave(state); assert.ok(restored);
  advance(state, 40); advance(restored, 40);
  assert.deepEqual(restored, state);
  assert.equal(getEmpireStats(state).islands, 3);
  assert.equal(state.expeditions.length, 0);
  for (const id of ['paros', 'chios']) { setActiveIsland(state, id); build(state, 'house'); }
  assert.ok(validateSave(state));
});

test('citizen need previews include the next production cycle without mutating a just-in-time economy', () => {
  const state = createGame(); rich(state);
  getActiveIsland(state).population = 24;
  upgradeHouse(state, getActiveIsland(state).buildings.find(b => b.type === 'house').id);
  for (const type of ['claypit', 'potter', 'school', 'olive', 'press']) build(state, type);
  for (const key of ['clay', 'pottery', 'olives', 'oil']) state.resources[key] = 0;
  const before = clone(state), summary = getCitizenSummary(state);
  assert.deepEqual(state, before);
  assert.equal(summary[1].needs.find(need => need.label === 'Pottery').satisfied, true);
  assert.equal(summary[1].needs.find(need => need.label === 'Olive oil').satisfied, true);
  advance(state, 8);
  assert.equal(state.resources.pottery, 0);
  assert.ok(getActiveIsland(state).population > before.islands[0].population);
  assert.equal(getCitizenSummary(state)[1].needs.find(need => need.label === 'Pottery').satisfied, true);
});
