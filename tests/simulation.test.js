import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BUILDINGS, MAP_SIZE, PRICES, RESOURCE_KEYS, advance, claimObjective, createGame,
  demolish, getObjective, getRates, getTile, placeBuilding, trade, validateSave,
} from '../src/simulation.js';

const clone = state => JSON.parse(JSON.stringify(state));
function build(state, type) {
  for (let y = 3; y < MAP_SIZE; y++) {
    for (let x = 3; x < MAP_SIZE; x++) {
      if (getTile(x, y).buildable && !state.buildings.some(building => building.x === x && building.y === y)) {
        const result = placeBuilding(state, type, x, y);
        assert.equal(result.ok, true, result.message);
        return result.building;
      }
    }
  }
  assert.fail('No free building tile');
}

test('starter city is valid, deterministic, and fully on land', () => {
  const state = createGame();
  assert.deepEqual(createGame(), state);
  assert.deepEqual(validateSave(state), state);
  assert.deepEqual(getTile(-1, 0), { terrain: 'water', buildable: false });
  assert.equal(getTile(0, 0).terrain, 'water');
  assert.equal(getTile(11, 11).buildable, true);
  assert.equal(new Set(state.buildings.map(b => `${b.x},${b.y}`)).size, state.buildings.length);
});

test('placement failures are atomic; successful placement charges once', () => {
  const state = createGame();
  const before = clone(state);
  for (const request of [['house', 0, 0], ['house', 10, 10], ['house', 2.5, 4], ['unknown', 10, 9], ['__proto__', 10, 9], ['harbor', 10, 9]]) {
    assert.equal(placeBuilding(state, ...request).ok, false);
    assert.deepEqual(state, before);
  }
  state.resources.coins = 0;
  const poor = clone(state);
  assert.equal(placeBuilding(state, 'house', 11, 9).ok, false);
  assert.deepEqual(state, poor);
  state.resources.coins = 500;
  const built = build(state, 'house');
  assert.equal(state.resources.coins, 500 - BUILDINGS.house.cost.coins);
  assert.equal(state.buildings.filter(b => b.id === built.id).length, 1);
});

test('processing waits for inputs, and raw producers work regardless of placement order', () => {
  const state = createGame();
  state.buildings = state.buildings.filter(b => b.type !== 'farm');
  build(state, 'bakery');
  state.population = 0;
  state.resources.grain = 0;
  state.resources.bread = 0;
  advance(state, 8);
  assert.equal(state.produced.bread, 0);
  assert.equal(state.resources.bread, 0);
  build(state, 'farm');
  state.population = 0;
  advance(state, 8);
  assert.equal(state.produced.bread, 4);
  assert.equal(state.resources.bread, 4);
  assert.equal(state.resources.grain, 3);
});

test('rates are a read-only preview of the next production cycle', () => {
  const state = createGame();
  build(state, 'bakery');
  const before = clone(state);
  const rates = getRates(state);
  assert.deepEqual(state, before);
  advance(state, 8);
  for (const key of RESOURCE_KEYS) assert.equal(state.resources[key] - before.resources[key], rates[key]);
});

test('trades conserve resources and money and reject invalid trades atomically', () => {
  const state = createGame();
  const before = clone(state);
  for (const request of [['oil', 'sell', 10], ['coins', 'buy', 10], ['wood', 'buy', -10], ['wood', 'buy', NaN], ['wood', 'buy', 0.5], ['wood', 'steal', 10]]) {
    assert.equal(trade(state, ...request).ok, false);
    assert.deepEqual(state, before);
  }
  assert.equal(trade(state, 'wood', 'buy', 10).ok, true);
  assert.equal(state.resources.wood, before.resources.wood + 10);
  assert.equal(state.resources.coins, before.resources.coins - PRICES.wood.buy * 10);
  assert.equal(trade(state, 'wood', 'sell', 10).ok, true);
  assert.equal(state.resources.wood, before.resources.wood);
  assert.equal(state.resources.coins, before.resources.coins - (PRICES.wood.buy - PRICES.wood.sell) * 10);
  assert.equal(state.tradeCount, 2);
});

test('demolition refunds half cost, reduces capacity, and protects the harbor', () => {
  const state = createGame();
  const before = clone(state);
  assert.equal(demolish(state, state.buildings.find(b => b.type === 'harbor').id).ok, false);
  assert.deepEqual(state, before);
  const house = build(state, 'house');
  const coins = state.resources.coins;
  state.population = 36;
  assert.equal(demolish(state, house.id).ok, true);
  assert.equal(state.resources.coins, coins + 30);
  assert.equal(state.population, 24);
  assert.equal(demolish(state, house.id).ok, false);
});

test('all chapters are reachable through normal building, production and trading', () => {
  const state = createGame();
  const before = clone(state);
  assert.equal(claimObjective(state).ok, false);
  assert.deepEqual(state, before);
  build(state, 'house');
  assert.equal(getObjective(state).complete, true);
  assert.equal(claimObjective(state).ok, true);
  const firstClaim = clone(state);
  assert.equal(claimObjective(state).ok, false);
  assert.deepEqual(state, firstClaim);
  build(state, 'bakery');
  advance(state, 48);
  assert.equal(claimObjective(state).ok, true);
  build(state, 'olive');
  build(state, 'press');
  advance(state, 48);
  assert.equal(trade(state, 'oil', 'sell', 10).ok, true);
  assert.equal(claimObjective(state).ok, true);
  build(state, 'quarry');
  build(state, 'farm');
  build(state, 'bakery');
  build(state, 'house');
  build(state, 'house');
  advance(state, 160);
  build(state, 'temple');
  advance(state, 160);
  assert.equal(getObjective(state).complete, true);
  assert.equal(claimObjective(state).ok, true);
  assert.equal(getObjective(state).done, true);
  const finished = clone(state);
  assert.equal(claimObjective(state).ok, false);
  assert.deepEqual(state, finished);
  assert.deepEqual(state.completedObjectives, [0, 1, 2, 3]);
  assert.ok(validateSave(state));
});

test('save validation rejects malformed, nonfinite, overlapping and out-of-bounds state', () => {
  const mutations = [
    s => { s.version = 2; }, s => { s.resources.coins = NaN; }, s => { s.resources.wood = -1; },
    s => { s.resources.bread = Infinity; }, s => { delete s.produced; },
    s => { s.buildings[1].id = s.buildings[0].id; },
    s => { s.buildings[1].x = s.buildings[0].x; s.buildings[1].y = s.buildings[0].y; },
    s => { s.buildings[1].x = -1; }, s => { s.buildings[1].type = 'constructor'; },
    s => { s.population = 9999; }, s => { s.happiness = 101; }, s => { s.nextId = 1; },
    s => { s.day = 10; }, s => { s.productionProgress = 8; },
    s => { s.completedObjectives = [0]; }, s => { s.objectiveIndex = -1; },
    s => { s.buildings = s.buildings.filter(b => b.type !== 'harbor'); },
  ];
  for (const mutate of mutations) {
    const state = createGame();
    mutate(state);
    assert.equal(validateSave(state), null, String(mutate));
  }
  for (const value of [null, undefined, [], {}, 4, 'hello']) assert.equal(validateSave(value), null);
  const original = createGame();
  const restored = validateSave(original);
  restored.resources.coins = 0;
  restored.buildings[0].x = 0;
  assert.equal(original.resources.coins, 500);
  assert.equal(original.buildings[0].x, 2);
});

test('fractional time accumulates and long running hunger keeps state finite and nonnegative', () => {
  const state = createGame();
  const before = clone(state);
  advance(state, NaN);
  advance(state, -1);
  advance(state, Infinity);
  assert.deepEqual(state, before);
  advance(state, 3.5);
  assert.deepEqual(state.resources, before.resources);
  advance(state, 4.5);
  assert.equal(state.produced.wood, 5);
  state.buildings = state.buildings.filter(b => b.type !== 'farm');
  state.resources.bread = 0;
  state.resources.grain = 0;
  advance(state, 3600);
  for (const amount of Object.values(state.resources)) assert.ok(Number.isFinite(amount) && amount >= 0);
  assert.ok(state.happiness < 40);
  assert.ok(validateSave(state));
});
