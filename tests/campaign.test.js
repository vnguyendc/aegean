import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BUILDINGS, RULERS, DIFFICULTIES, DEITIES, RESEARCH, PHYSICAL_RESOURCES,
  createGame, getActiveIsland, setActiveIsland, getTile, getBuildingAt, getBuildingFootprint,
  getPlanningOverlay, getPlacementStatus, placeBuilding, getBuildingCost, getLocalResources,
  getStorageCapacity, getTradePrices, trade, advance, researchTechnology,
  choosePatron, getObjective, claimObjective, getEmpireStats, getPopulationCapacity,
  getHouseUpgrade, upgradeHouse, getReligionStatus, advanceReligion, colonize,
  getColonizationCost, getShipCost, buildShip, createTradeRoute, diplomacy, getDiplomacyCost,
  getCitizenSummary, validateSave,
} from '../src/simulation.js';

// This campaign driver uses only public game actions. Its layout search chooses legal
// sites and pays for every road; it never assigns stocks, citizens, research, or access.
function campaign(config, patron) {
  const state = createGame(config);
  const check = result => { assert.equal(result.ok, true, result.message); return result; };
  const island = () => getActiveIsland(state);
  const homes = () => island().buildings.filter(b => b.type === 'house');
  const count = type => island().buildings.filter(b => b.type === type).length;
  const at = id => check(setActiveIsland(state, id));
  const owned = () => state.islands.filter(i => i.owner === 'player');
  const directions = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  function maintain() {
    const active = island().id;
    for (const settlement of owned()) {
      at(settlement.id);
      const tiered = settlement.buildings.filter(b => b.type === 'house' && b.tier >= 2).length;
      const nobles = settlement.buildings.filter(b => b.type === 'house' && b.tier === 3).length;
      const imports = { ...(count('smithy') ? { iron: 35 } : {}), ...(count('winery') ? { grapes: 35 } : {}), ...(tiered ? { oil: 20, pottery: 25 } : {}), ...(nobles ? { wine: 20 } : {}) };
      const food = settlement.inventory.bread + settlement.inventory.fish + Math.floor(settlement.inventory.grain / 2);
      if (food < Math.ceil(settlement.population / DIFFICULTIES[config.difficulty].food) * 3) imports.grain = 50;
      for (const [resource, target] of Object.entries(imports)) {
        const missing = Math.min(target - settlement.inventory[resource], getStorageCapacity(state) - settlement.inventory[resource]);
        const amount = Math.min(missing, Math.floor(Math.max(0, state.resources.coins - 50) / getTradePrices(state)[resource].buy));
        if (amount > 0) check(trade(state, resource, 'buy', amount));
      }
    }
    at(active);
  }
  function waitFor(predicate, label, limit = 500) {
    for (let n = 0; n < limit && !predicate(); n++) { maintain(); advance(state, 80); }
    assert.ok(predicate(), `${label} blocked at ${state.tick}s on ${island().name}: ${JSON.stringify({ resources: getLocalResources(state), population: island().population, happiness: island().happiness, objective: getObjective(state) })}`);
  }
  function afford(cost) {
    while (Math.max(0, ...PHYSICAL_RESOURCES.map(key => cost[key] || 0)) > getStorageCapacity(state)) build('warehouse');
    waitFor(() => {
      const stocks = getLocalResources(state), prices = getTradePrices(state);
      const importCost = PHYSICAL_RESOURCES.reduce((sum, key) => sum + Math.max(0, (cost[key] || 0) - stocks[key]) * prices[key].buy, 0);
      return stocks.coins >= (cost.coins || 0) + importCost && stocks.knowledge >= (cost.knowledge || 0);
    }, `Funding ${JSON.stringify(cost)}`);
    for (const resource of PHYSICAL_RESOURCES) {
      const missing = (cost[resource] || 0) - island().inventory[resource];
      if (missing > 0) check(trade(state, resource, 'buy', missing));
    }
  }
  function learn(id) {
    if (state.research.includes(id)) return;
    for (const parent of RESEARCH[id].prerequisites) learn(parent);
    afford(RESEARCH[id].cost);
    check(researchTechnology(state, id));
  }
  function pathToRoad(x, y, size) {
    const blocked = (tx, ty) => tx >= x && tx < x + size && ty >= y && ty < y + size;
    const connected = new Set(getPlanningOverlay(state).connectedBuildingIds);
    const queue = [], parents = new Map();
    for (let ty = y - 1; ty <= y + size; ty++) for (let tx = x - 1; tx <= x + size; tx++) {
      if (blocked(tx, ty) || (tx < x || tx >= x + size) && (ty < y || ty >= y + size)) continue;
      const b = getBuildingAt(island(), tx, ty), key = `${tx},${ty}`;
      if (b && ['road', 'harbor', 'warehouse'].includes(b.type) && connected.has(b.id)) return [];
      if (b || !getTile(tx, ty, island()).buildable) continue;
      queue.push([tx, ty]); parents.set(key, null);
    }
    for (let n = 0; n < queue.length; n++) {
      const [tx, ty] = queue[n];
      for (const [dx, dy] of directions) {
        const nx = tx + dx, ny = ty + dy, key = `${nx},${ny}`;
        if (parents.has(key) || blocked(nx, ny) || !getTile(nx, ny, island()).buildable) continue;
        const b = getBuildingAt(island(), nx, ny);
        if (b && ['road', 'harbor', 'warehouse'].includes(b.type) && connected.has(b.id)) {
          const path = []; let cell = [tx, ty];
          while (cell) { path.push(cell); cell = parents.get(cell.join(',')); }
          return path;
        }
        if (!b) { parents.set(key, [tx, ty]); queue.push([nx, ny]); }
      }
    }
    return null;
  }
  function build(type) {
    const technology = Object.keys(RESEARCH).find(id => RESEARCH[id].unlocks.includes(type));
    if (technology) learn(technology);
    const cost = getBuildingCost(state, type); afford(cost);
    const size = getBuildingFootprint(type), center = island().size / 2, sites = [];
    for (let y = 0; y <= island().size - size; y++) for (let x = 0; x <= island().size - size; x++) {
      const anchor = getTile(x, y, island());
      if (BUILDINGS[type].coastal && !anchor.coastal || ['mine', 'quarry'].includes(type) && anchor.terrain !== 'rock' || type === 'claypit' && anchor.terrain !== 'sand') continue;
      let clear = true;
      for (let dy = 0; dy < size && clear; dy++) for (let dx = 0; dx < size; dx++) if (!getTile(x + dx, y + dy, island()).buildable || getBuildingAt(island(), x + dx, y + dy)) { clear = false; break; }
      if (!clear) continue;
      if (BUILDINGS[type].serviceRadius && homes().slice(0, 3).some(home => Math.hypot(x + (size - 1) / 2 - home.x, y + (size - 1) / 2 - home.y) > BUILDINGS[type].serviceRadius)) continue;
      sites.push({ x, y, distance: Math.hypot(x + (size - 1) / 2 - center, y + (size - 1) / 2 - center) });
    }
    sites.sort((a, b) => a.distance - b.distance);
    let choice;
    for (const site of sites.slice(0, 35)) {
      const path = pathToRoad(site.x, site.y, size);
      if (path && (!choice || site.distance + path.length * 2 < choice.score)) choice = { ...site, path, score: site.distance + path.length * 2 };
    }
    assert.ok(choice, `No valid connected ${type} site on ${island().name}`);
    afford({ ...cost, coins: (cost.coins || 0) + choice.path.length * getBuildingCost(state, 'road').coins, wood: (cost.wood || 0) + choice.path.length });
    for (const [x, y] of choice.path) check(placeBuilding(state, 'road', x, y));
    assert.ok(getPlacementStatus(state, type, choice.x, choice.y).ok, getPlacementStatus(state, type, choice.x, choice.y).reason);
    const result = check(placeBuilding(state, type, choice.x, choice.y));
    assert.ok(getPlanningOverlay(state).connectedBuildingIds.includes(result.building.id));
    return result.building;
  }
  function fillHomes() { waitFor(() => island().population === getPopulationCapacity(state, island()), 'Full homes'); }
  function promote(home) {
    afford(getHouseUpgrade(state, home.id).cost);
    waitFor(() => getHouseUpgrade(state, home.id).available, `Promoting home ${home.id}: ${getHouseUpgrade(state, home.id).reason}`);
    check(upgradeHouse(state, home.id));
  }
  function claim() {
    waitFor(() => getObjective(state).complete, `Chapter ${state.objectiveIndex + 1}`);
    check(claimObjective(state));
  }
  function settle(id) { afford(getColonizationCost(state, id)); check(colonize(state, id)); waitFor(() => state.islands.find(i => i.id === id).owner === 'player', `Settling ${id}`); }

  check(choosePatron(state, patron));
  assert.equal(claimObjective(state).ok, false);
  build('house'); claim();
  build('bakery'); claim();
  build('olive'); build('press'); waitFor(() => island().inventory.oil >= 10, 'Oil for harbor commerce'); check(trade(state, 'oil', 'sell', 10)); claim();
  // Keep a substantial Settler workforce as the city promotes its leading homes.
  build('farm'); build('bakery');
  while (homes().length < 6) build('house');
  build('warehouse'); build('claypit'); build('potter'); build('smithy');
  learn('civicLife'); fillHomes();
  const leadingHomes = homes().slice(0, 3);
  promote(leadingHomes[0]); claim();
  build('school'); build('shipyard');
  // The last two neutral islands are preserved by rival expansion and both grow grapes.
  settle('delos'); claim();
  at('delos'); build('vineyard');
  at('naxos'); afford(getShipCost()); const ship = check(buildShip(state)).ship;
  const route = check(createTradeRoute(state, { name: 'Delian harvest', shipId: ship.id, fromIslandId: 'naxos', toIslandId: 'delos', outbound: { resource: 'wood', amount: 20, reserve: 100 }, inbound: { resource: 'grapes', amount: 20, reserve: 0 } })).route;
  const grapesBefore = island().inventory.grapes;
  waitFor(() => island().inventory.grapes > grapesBefore, 'Grapes arriving on the merchant route');
  assert.equal(state.ships[0].routeId, route.id);
  build('farm'); build('bakery');
  while (homes().length < 10) build('house');
  fillHomes(); build('theater'); learn('philosophy');
  for (const rival of state.rivals) {
    while (rival.relation < 60) { afford(getDiplomacyCost(state, rival.id, 'gift')); check(diplomacy(state, rival.id, 'gift')); }
    afford(getDiplomacyCost(state, rival.id, 'pact')); check(diplomacy(state, rival.id, 'pact'));
  }
  claim(); settle('chios');
  build('olive'); build('press'); build('claypit'); build('potter'); build('winery'); build('barracks'); build('temple');
  for (const id of ['delos', 'chios']) {
    at(id);
    while (homes().length < 3) build('house');
    if (!count('farm')) build('farm');
    build('bakery'); build('market');
  }
  at('naxos'); afford(getReligionStatus(state).nextCost);
  waitFor(() => getReligionStatus(state).available, 'Civic cult'); check(advanceReligion(state));
  claim();
  // Retain Citizen homes for the theater, academy, winery, and barracks.
  for (const home of homes().slice(3, 5)) { fillHomes(); promote(home); }
  for (const home of leadingHomes) { fillHomes(); if (home.tier === 1) promote(home); fillHomes(); promote(home); }
  build('temple'); afford(getReligionStatus(state).nextCost);
  waitFor(() => getReligionStatus(state).available, 'Panhellenic sanctuary'); check(advanceReligion(state));
  build('monument'); claim();
  assert.equal(getObjective(state).done, true);
  assert.equal(state.gameStatus, 'victory');
  assert.ok(getEmpireStats(state).population >= 156);
  assert.equal(getCitizenSummary(state)[2].homes, 3);
  assert.equal(state.religion.level, 3);
  assert.equal(getEmpireStats(state).islands, 3);
  assert.ok(state.tradeCount > 0);
  assert.ok(state.produced.bread >= 24 && state.produced.tools >= 12 && state.produced.pottery >= 12);
  assert.ok(validateSave(state));
  const finished = structuredClone(state); assert.equal(claimObjective(state).ok, false); assert.deepEqual(state, finished);
  return state;
}

for (const ruler of Object.keys(RULERS)) for (const difficulty of Object.keys(DIFFICULTIES)) for (const patron of Object.keys(DEITIES)) {
  test(`earned eight-chapter campaign: ${ruler}, ${difficulty}, ${patron}`, context => {
    const state = campaign({ ruler, difficulty }, patron);
    context.diagnostic(`Victory after ${state.tick} simulated seconds; ${state.tradeCount} harbor trades.`);
  });
}
