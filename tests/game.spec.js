import { test, expect } from '@playwright/test';
import { createGame, getTile, getActiveIsland, getLocalResources, getBuildingAt, getPlacementStatus, getBuildingCost, getObjective, getHouseUpgrade, getReligionStatus, getEconomyReport, getBuildingStatus, getStorageCapacity, getShipCost, buildShip, createTradeRoute, toggleTradeRoute, placeBuilding, colonize, advance, researchTechnology, upgradeHouse, choosePatron, validateSave } from '../src/simulation.js';

import { SAVE_KEY, PREVIOUS_SAVE_KEY, LEGACY_SAVE_KEY } from '../src/storage.js';
const gameState = page => page.evaluate(() => window.__aegean.getState());
const currentBuildings = state => getActiveIsland(state).buildings;

async function openGame(page, found = true) {
  await page.goto('/');
  await page.waitForFunction(() => window.__aegean?.getState());
  if (found && await page.locator('#campaign-setup').isVisible()) {
    await page.locator('[data-action="start-campaign"]').click();
  }
  await expect(page.locator('#world')).toBeVisible();
}

async function seedSave(page, state, key = SAVE_KEY) {
  await page.addInitScript(({ raw, key }) => {
    if (localStorage.getItem(key) === null) localStorage.setItem(key, raw);
  }, { key, raw: typeof state === 'string' ? state : JSON.stringify(state) });
}

async function pauseGame(page) {
  if (!(await gameState(page)).paused) await page.locator('[data-action="pause"]').click();
  await expect.poll(async () => (await gameState(page)).paused).toBe(true);
}

async function tilePosition(page, { x, y }) {
  return page.evaluate(({ x, y }) => {
    const point = window.__aegean.renderer.tileToScreen(x, y);
    const bounds = document.querySelector('#world').getBoundingClientRect();
    return { x: point.x + bounds.x, y: point.y + bounds.y };
  }, { x, y });
}

async function freeVisibleTile(page, type = 'house', connected = false) {
  const state = await gameState(page);
  const island = getActiveIsland(state);
  const candidates = [];
  for (let y = 0; y < island.size; y++) {
    for (let x = 0; x < island.size; x++) {
      if (getTile(x, y, island).buildable && !getBuildingAt(island, x, y)) candidates.push({ x, y });
    }
  }
  candidates.sort((a, b) => Math.hypot(a.x - island.size / 2, a.y - island.size / 2) - Math.hypot(b.x - island.size / 2, b.y - island.size / 2));
  for (const tile of candidates) {
    const status = getPlacementStatus(state, type, tile.x, tile.y);
    if (!status.ok || (connected && !status.connected)) continue;
    const point = await tilePosition(page, tile);
    if (await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.id === 'world', point)) return tile;
  }
  throw new Error('No empty land tile is visible for a real canvas click.');
}

async function clickTile(page, tile) {
  const point = await tilePosition(page, tile);
  await page.mouse.click(point.x, point.y);
}

async function visibleHouse(page) {
  for (const house of currentBuildings(await gameState(page)).filter(building => building.type === 'house')) {
    const point = await tilePosition(page, house);
    if (await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.id === 'world', point)) return house;
  }
  throw new Error('No home is visible for a real canvas click.');
}

function suppliedCampaign(config = {}) {
  const state = createGame(config);
  for (const key of Object.keys(state.resources)) state.resources[key] = 4000;
  for (const island of state.islands.filter(island => island.owner === 'player')) {
    for (const key of Object.keys(island.inventory)) island.inventory[key] = 200;
  }
  return state;
}

function legacyV2Fixture(source = createGame()) {
  return {
    version: 2, config: source.config, resources: getLocalResources(source),
    islands: source.islands.map(island => ({
      id: island.id, name: island.name, biome: island.biome, owner: island.owner,
      size: island.size, seed: island.seed, mapVersion: island.mapVersion,
      buildings: island.buildings.filter(building => building.type !== 'warehouse').map(({ id, type, x, y, tier }) => ({ id, type, x, y, ...(tier ? { tier } : {}) })),
      population: island.population, happiness: island.happiness,
    })),
    activeIslandId: source.activeIslandId, nextId: source.nextId,
    tick: source.tick, day: source.day, productionProgress: source.productionProgress,
    produced: source.produced, objectiveIndex: source.objectiveIndex, completedObjectives: source.completedObjectives,
    tradeCount: source.tradeCount, rivals: source.rivals, expeditions: source.expeditions,
    nextExpeditionId: source.nextExpeditionId, log: source.log,
    gameStatus: source.gameStatus, freeplay: source.freeplay, research: source.research, religion: source.religion,
  };
}

const buildingIdentities = buildings => buildings.map(({ id, type, x, y, tier }) => ({ id, type, x, y, ...(tier ? { tier } : {}) }));

function buildCoastalShipyard(state) {
  for (const technology of ['masonry', 'navigation']) {
    if (!state.research.includes(technology)) expect(researchTechnology(state, technology).ok).toBe(true);
  }
  const island = getActiveIsland(state);
  for (let y = 0; y < island.size; y++) {
    for (let x = 0; x < island.size; x++) {
      const status = getPlacementStatus(state, 'shipyard', x, y);
      if (status.ok && status.connected) {
        expect(placeBuilding(state, 'shipyard', x, y).ok).toBe(true);
        return;
      }
    }
  }
  throw new Error('No coastal tile found for a shipyard fixture.');
}

function buildFixture(state, type, connected = true) {
  const island = getActiveIsland(state);
  for (let y = 0; y < island.size; y++) for (let x = 0; x < island.size; x++) {
    const status = getPlacementStatus(state, type, x, y);
    if (status.ok && status.connected === connected) {
      const result = placeBuilding(state, type, x, y);
      expect(result.ok).toBe(true);
      return result.building;
    }
  }
  throw new Error(`No valid ${connected ? 'connected' : 'disconnected'} ${type} fixture site.`);
}

function shippingFixture() {
  const state = suppliedCampaign({ ruler: 'themistocles' });
  buildCoastalShipyard(state);
  expect(colonize(state, 'paros').ok).toBe(true);
  advance(state, 60);
  getActiveIsland(state).inventory.wood = 100;
  expect(validateSave(state)).not.toBeNull();
  return state;
}

test('campaign setup applies ruler, difficulty, and large island choices', async ({ page }) => {
  await openGame(page, false);
  await expect(page.locator('#campaign-setup')).toBeVisible();
  await page.locator('.ruler-card').filter({ has: page.locator('input[value="artemisia"]') }).click();
  await expect(page.locator('input[name="ruler"][value="artemisia"]')).toBeChecked();
  await page.locator('select[name="difficulty"]').selectOption('easy');
  await page.locator('select[name="size"]').selectOption('large');
  await page.locator('input[name="seed"]').fill('271828');
  await page.locator('[data-action="start-campaign"]').click();
  await pauseGame(page);
  const state = await gameState(page);
  expect(state.config).toMatchObject({ ruler: 'artemisia', difficulty: 'easy', size: 'large', seed: 271828 });
  expect(state.islands).toHaveLength(7);
  expect(state.islands.every(island => island.size === 48)).toBe(true);
  expect(state.rivals).toHaveLength(2);
  expect(state.resources.coins).toBe(975);
});

test('game renders without errors or horizontal overflow at 1280 × 800', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await page.setViewportSize({ width: 1280, height: 800 });
  await openGame(page);
  await expect(page.locator('[data-build="house"]')).toBeVisible();
  await expect(page.locator('[data-action="help"]')).toBeVisible();
  await expect(page.locator('[data-action="world"]').first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test('pause and speed controls update the simulation', async ({ page }) => {
  await openGame(page);
  await pauseGame(page);
  await page.locator('[data-action="pause"]').click();
  await expect.poll(async () => (await gameState(page)).paused).toBe(false);
  const initialSpeed = (await gameState(page)).speed;
  await page.locator('[data-action="speed"]').click();
  await expect.poll(async () => (await gameState(page)).speed).not.toBe(initialSpeed);
});

test('construction retains keyboard focus and Space does not accidentally resume the game', async ({ page }) => {
  await openGame(page);
  await pauseGame(page);
  const house = page.locator('[data-build="house"]');
  await house.focus();
  await page.keyboard.press('Enter');
  await expect(house).toHaveAttribute('aria-pressed', 'true');
  await expect(house).toBeFocused();
  await page.keyboard.press('Space');
  expect((await gameState(page)).paused).toBe(true);
  await expect(house).toBeFocused();
  await house.click();
  await page.keyboard.press('Escape');
  await expect(house).toHaveAttribute('aria-pressed', 'false');
});

test('native dialogs block background controls and keep keyboard focus inside', async ({ page }) => {
  await openGame(page);
  await page.locator('[data-action="trade"]').click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate(element => element.matches(':modal'))).toBe(true);
  await page.locator('[data-action="save"]').focus();
  await expect(page.locator('[data-action="save"]')).not.toBeFocused();
  for (let index = 0; index < 18; index++) {
    await page.keyboard.press(index % 3 ? 'Tab' : 'Shift+Tab');
    expect(await dialog.evaluate(element => element.contains(document.activeElement))).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(page.locator('[data-action="trade"]')).toBeFocused();
  await page.locator('[data-action="help"]').click();
  await expect(dialog).toBeVisible();
  await page.locator('[data-action="close-modal"]').click();
  await expect(dialog).not.toBeVisible();
});

test('harbor trading charges resources and rejects a purchase without funds', async ({ page }) => {
  const state = createGame();
  state.resources.coins = 50;
  await seedSave(page, state);
  await openGame(page);
  await pauseGame(page);
  await page.locator('[data-action="trade"]').click();
  const buyWood = page.locator('[data-trade="buy"][data-resource="wood"]');
  const initial = getLocalResources(await gameState(page));
  await buyWood.click();
  await expect.poll(async () => getLocalResources(await gameState(page)).wood).toBe(initial.wood + 10);
  expect((await gameState(page)).resources.coins).toBe(0);
  const before = await gameState(page);
  await buyWood.click();
  await expect(page.getByText('Not enough drachmae for this trade.', { exact: true })).toBeVisible();
  const after = await gameState(page);
  expect(getLocalResources(after)).toEqual(getLocalResources(before));
  expect(after.tradeCount).toBe(before.tradeCount);
});

test('canvas placement charges ruler-adjusted cost, rejects occupied land, and survives reload', async ({ page }) => {
  await openGame(page);
  await pauseGame(page);
  const before = await gameState(page);
  const tile = await freeVisibleTile(page);
  const expectedResources = { ...getLocalResources(before) };
  for (const [key, cost] of Object.entries(getBuildingCost(before, 'house'))) expectedResources[key] -= cost;
  await page.locator('[data-build="house"]').click();
  await clickTile(page, tile);
  await expect.poll(async () => currentBuildings(await gameState(page)).length).toBe(currentBuildings(before).length + 1);
  const built = await gameState(page);
  expect(getLocalResources(built)).toEqual(expectedResources);
  expect(currentBuildings(built).find(building => building.x === tile.x && building.y === tile.y)?.type).toBe('house');
  await clickTile(page, tile);
  await expect(page.locator('#toast')).toContainText(/occup|overlap/i);
  expect(getLocalResources(await gameState(page))).toEqual(expectedResources);
  await page.locator('[data-action="save"]').click();
  await expect.poll(() => page.evaluate(key => JSON.parse(localStorage.getItem(key))?.islands[0].buildings.length, SAVE_KEY)).toBe(currentBuildings(built).length);
  await page.reload();
  await page.waitForFunction(() => window.__aegean?.getState());
  await pauseGame(page);
  expect(currentBuildings(await gameState(page))).toEqual(currentBuildings(built));
  expect(getLocalResources(await gameState(page))).toEqual(expectedResources);
});

test('multi-touch during a drag cannot place a building or spend resources', async ({ page, context }) => {
  await openGame(page);
  await pauseGame(page);
  await page.locator('[data-build="house"]').click();
  const before = await gameState(page);
  const point = await tilePosition(page, await freeVisibleTile(page));
  const cdp = await context.newCDPSession(page);
  const first = { id: 1, x: point.x, y: point.y };
  const moved = { ...first, x: point.x - 30 };
  const second = { id: 2, x: point.x + 25, y: point.y };
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [first] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [moved] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [moved, second] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [moved] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [first] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [moved] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [moved, second] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [second] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await cdp.detach();
  const after = await gameState(page);
  expect(currentBuildings(after)).toEqual(currentBuildings(before));
  expect(getLocalResources(after)).toEqual(getLocalResources(before));
});

test('zoom changes the map and Home restores the Center Island overview', async ({ page }) => {
  await openGame(page);
  await page.locator('[data-action="reset-camera"]').click();
  const initial = await page.evaluate(() => ({ ...window.__aegean.renderer.camera }));
  await page.locator('[data-action="zoom-in"]').click();
  await expect.poll(() => page.evaluate(() => window.__aegean.renderer.camera.zoom)).toBeGreaterThan(initial.zoom);
  await page.keyboard.press('Home');
  expect(await page.evaluate(() => ({ ...window.__aegean.renderer.camera }))).toEqual(initial);
});

test('a third home unlocks the chapter reward and advances the objective', async ({ page }) => {
  await openGame(page);
  await pauseGame(page);
  const claim = page.locator('[data-action="claim"]');
  await expect(claim).toBeDisabled();
  const tile = await freeVisibleTile(page);
  await page.locator('[data-build="house"]').click();
  await clickTile(page, tile);
  await expect(claim).toBeEnabled();
  const before = await gameState(page);
  const expectedResources = { ...getLocalResources(before) };
  for (const [key, reward] of Object.entries(getObjective(before).reward)) expectedResources[key] += reward;
  await claim.click();
  await expect(page.locator('#objective-title')).toHaveText('Bread for the people');
  await expect(claim).toBeDisabled();
  const after = await gameState(page);
  expect(getLocalResources(after)).toEqual(expectedResources);
  expect(after.objectiveIndex).toBe(1);
  expect(after.completedObjectives).toEqual([0]);
});

test('legacy saves retain their city, resources, and unchanged v1 backup', async ({ page }) => {
  const resources = { coins: 723, wood: 120, stone: 80, grain: 30, bread: 40, olives: 9, oil: 3 };
  const legacy = {
    version: 1, resources,
    buildings: [{ id: 1, type: 'harbor', x: 2, y: 13 }, { id: 2, type: 'house', x: 10, y: 10 }, { id: 3, type: 'farm', x: 13, y: 12 }],
    nextId: 4, population: 12, happiness: 78, tick: 0, day: 1, productionProgress: 0,
    produced: Object.fromEntries(Object.keys(resources).map(key => [key, 0])), objectiveIndex: 0, completedObjectives: [], tradeCount: 0,
  };
  expect(validateSave(legacy)).not.toBeNull();
  const raw = JSON.stringify(legacy);
  await seedSave(page, raw, LEGACY_SAVE_KEY);
  await openGame(page);
  await pauseGame(page);
  const state = await gameState(page);
  expect(state.version).toBe(3);
  expect(buildingIdentities(currentBuildings(state))).toEqual(legacy.buildings);
  expect(getLocalResources(state)).toMatchObject(resources);
  expect(getActiveIsland(state)).toMatchObject({ legacy: true, size: 24 });
  await expect.poll(() => page.evaluate(key => JSON.parse(localStorage.getItem(key))?.version, SAVE_KEY)).toBe(3);
  expect(await page.evaluate(key => localStorage.getItem(key), LEGACY_SAVE_KEY)).toBe(raw);
});

test('malformed progress remains untouched until the player explicitly founds a campaign', async ({ page }) => {
  await seedSave(page, '{broken-json');
  await openGame(page, false);
  await expect(page.locator('#campaign-setup')).toBeVisible();
  expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe('{broken-json');
  await page.locator('[data-action="start-campaign"]').click();
  await expect(page.locator('#campaign-setup')).not.toBeVisible();
  await expect.poll(() => page.evaluate(key => JSON.parse(localStorage.getItem(key))?.version, SAVE_KEY)).toBe(3);
});

test('a stale second tab cannot overwrite a city saved by the first tab', async ({ page, context }) => {
  await openGame(page);
  await pauseGame(page);
  await page.locator('[data-action="save"]').click();
  const second = await context.newPage();
  await openGame(second);
  await pauseGame(second);
  const initialCount = currentBuildings(await gameState(page)).length;
  const tile = await freeVisibleTile(page);
  await page.locator('[data-build="house"]').click();
  await clickTile(page, tile);
  await expect.poll(async () => currentBuildings(await gameState(page)).length).toBe(initialCount + 1);
  const latestBuildings = currentBuildings(await gameState(page));
  await page.locator('[data-action="save"]').click();
  await expect.poll(() => page.evaluate(key => JSON.parse(localStorage.getItem(key)).islands[0].buildings.length, SAVE_KEY)).toBe(latestBuildings.length);
  if (!(await second.getByRole('dialog').isVisible())) await second.locator('[data-action="save"]').click();
  await expect(second.getByRole('dialog')).toBeVisible();
  await second.close();
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)).islands[0].buildings, SAVE_KEY)).toEqual(latestBuildings);
});

test('new production, culture, and military buildings are present alongside new resources', async ({ page }) => {
  await openGame(page);
  await page.locator('[data-action="stock"]').first().click();
  await expect(page.locator('.inventory-item')).toHaveCount(14);
  for (const name of ['Fish', 'Clay', 'Pottery', 'Grapes', 'Wine', 'Iron', 'Tools', 'Knowledge']) await expect(page.getByRole('dialog').getByText(name, { exact: true })).toBeVisible();
  await page.locator('[data-action="close-modal"]').click();
  await page.locator('[data-category="Production"]').click();
  for (const type of ['fisher', 'claypit', 'potter', 'vineyard', 'winery', 'mine', 'smithy']) await expect(page.locator(`[data-build="${type}"]`)).toBeAttached();
  await page.locator('[data-category="Culture"]').click();
  for (const type of ['school', 'theater', 'monument']) await expect(page.locator(`[data-build="${type}"]`)).toBeAttached();
  await page.locator('[data-category="Military"]').click();
  for (const type of ['shipyard', 'barracks']) await expect(page.locator(`[data-build="${type}"]`)).toBeAttached();
});

test('world map visits rivals and dispatches a funded colony expedition', async ({ page }) => {
  const fixture = suppliedCampaign({ ruler: 'themistocles' });
  buildCoastalShipyard(fixture);
  expect(validateSave(fixture)).not.toBeNull();
  await seedSave(page, fixture);
  await openGame(page);
  await pauseGame(page);
  await page.locator('[data-action="world"]').first().click();
  await expect(page.locator('[data-world-island]')).toHaveCount(7);
  await page.locator('[data-world-island="corinth"]').click();
  await page.locator('[data-action="visit-island"][data-island="corinth"]').click();
  expect((await gameState(page)).activeIslandId).toBe('corinth');
  await page.locator('[data-action="world"]').first().click();
  await page.locator('[data-world-island="naxos"]').click();
  await page.locator('[data-action="visit-island"][data-island="naxos"]').click();
  await page.locator('[data-action="world"]').first().click();
  await page.locator('[data-world-island="paros"]').click();
  await page.locator('[data-action="colonize"][data-island="paros"]').click();
  const state = await gameState(page);
  expect(state.expeditions).toHaveLength(1);
  expect(state.expeditions[0]).toMatchObject({ islandId: 'paros', duration: 60, remaining: 60 });
  expect(state.islands.find(island => island.id === 'paros').owner).toBe('neutral');
  expect(state.resources.coins).toBeLessThan(fixture.resources.coins);
});

test('a saved approaching expedition arrives and its colony is playable', async ({ page }) => {
  const fixture = suppliedCampaign({ ruler: 'themistocles' });
  buildCoastalShipyard(fixture);
  expect(colonize(fixture, 'paros').ok).toBe(true);
  fixture.expeditions[0].remaining = 0.5;
  expect(validateSave(fixture)).not.toBeNull();
  await seedSave(page, fixture);
  await openGame(page);
  await expect.poll(async () => (await gameState(page)).islands.find(island => island.id === 'paros').owner).toBe('player');
  await pauseGame(page);
  await page.locator('[data-action="world"]').first().click();
  await page.locator('[data-world-island="paros"]').click();
  await page.locator('[data-action="visit-island"][data-island="paros"]').click();
  expect((await gameState(page)).activeIslandId).toBe('paros');
  const before = currentBuildings(await gameState(page)).length;
  const tile = await freeVisibleTile(page);
  await page.locator('[data-build="house"]').click();
  await clickTile(page, tile);
  await expect.poll(async () => currentBuildings(await gameState(page)).length).toBe(before + 1);
});

test('diplomatic gifts apply Artemisia’s perk and unlock a discounted trade pact', async ({ page }) => {
  const fixture = suppliedCampaign({ ruler: 'artemisia' });
  await seedSave(page, fixture);
  await openGame(page);
  await pauseGame(page);
  await page.locator('[data-action="world"]').first().click();
  await page.locator('[data-action="council"]').first().click();
  const gift = page.locator('[data-diplomacy="gift"][data-rival="corinthians"]');
  await gift.click();
  expect((await gameState(page)).rivals.find(rival => rival.id === 'corinthians').relation).toBe(55);
  await gift.click();
  expect((await gameState(page)).rivals.find(rival => rival.id === 'corinthians').relation).toBe(80);
  await page.locator('[data-diplomacy="pact"][data-rival="corinthians"]').click();
  const state = await gameState(page);
  expect(state.rivals.find(rival => rival.id === 'corinthians').pact).toBe(true);
  expect(state.resources.coins).toBe(fixture.resources.coins - 350);
  expect(state.resources.knowledge).toBe(fixture.resources.knowledge + 20);
});

test('research enforces prerequisites, spends knowledge, and unlocks construction', async ({ page }) => {
  const fixture = createGame();
  fixture.resources.knowledge = 100;
  await seedSave(page, fixture);
  await openGame(page);
  await pauseGame(page);
  await page.locator('[data-action="progression"]').first().click();
  await page.locator('[data-progress-tab="research"]').click();
  const navigation = page.locator('[data-research="navigation"]');
  await expect(navigation).toBeDisabled();
  await page.locator('[data-research="masonry"]').click();
  expect((await gameState(page)).research).toEqual(['masonry']);
  expect((await gameState(page)).resources.knowledge).toBe(88);
  await expect(navigation).toBeEnabled();
  await navigation.click();
  expect((await gameState(page)).research).toEqual(['masonry', 'navigation']);
  expect((await gameState(page)).resources.knowledge).toBe(43);
  await expect(navigation).toBeDisabled();
  await page.locator('[data-action="close-modal"]').click();
  await page.locator('[data-category="Military"]').click();
  await expect(page.locator('[data-build="shipyard"]')).not.toHaveClass(/locked/);
});

test('a filled and supplied home upgrades to Citizens from its map inspector', async ({ page }) => {
  const fixture = suppliedCampaign();
  for (const technology of ['masonry', 'civicLife']) expect(researchTechnology(fixture, technology).ok).toBe(true);
  getActiveIsland(fixture).population = 24;
  expect(validateSave(fixture)).not.toBeNull();
  await seedSave(page, fixture);
  await openGame(page);
  await pauseGame(page);
  const home = await visibleHouse(page);
  const before = await gameState(page);
  const upgrade = getHouseUpgrade(before, home.id);
  expect(upgrade.available).toBe(true);
  const expectedResources = { ...getLocalResources(before) };
  for (const [key, cost] of Object.entries(upgrade.cost)) expectedResources[key] -= cost;
  await clickTile(page, home);
  await page.locator(`[data-upgrade-house="${home.id}"]`).click();
  const after = await gameState(page);
  expect(currentBuildings(after).find(building => building.id === home.id).tier).toBe(2);
  expect(getLocalResources(after)).toEqual(expectedResources);
  expect(getActiveIsland(after).population).toBe(24);
});

test('a patron begins the religious path while later faith advancement remains gated', async ({ page }) => {
  await openGame(page);
  await pauseGame(page);
  await page.locator('[data-action="progression"]').first().click();
  await page.locator('[data-progress-tab="religion"]').click();
  await page.locator('[data-patron="apollo"]').click();
  expect((await gameState(page)).religion).toEqual({ patron: 'apollo', level: 1, devotion: 0 });
  await expect(page.locator('[data-action="advance-religion"]')).toBeDisabled();
  await expect(page.locator('[data-patron]')).toHaveCount(0);
});

test('a researched, supplied temple advances religious development and spends its offerings', async ({ page }) => {
  const fixture = suppliedCampaign();
  for (const technology of ['masonry', 'civicLife', 'priesthood']) expect(researchTechnology(fixture, technology).ok).toBe(true);
  expect(choosePatron(fixture, 'apollo').ok).toBe(true);
  fixture.religion.devotion = 100;
  const island = getActiveIsland(fixture);
  island.population = 24;
  expect(upgradeHouse(fixture, island.buildings.find(building => building.type === 'house').id).ok).toBe(true);
  buildFixture(fixture, 'temple');
  const status = getReligionStatus(fixture);
  expect(status.available).toBe(true);
  expect(validateSave(fixture)).not.toBeNull();
  await seedSave(page, fixture);
  await openGame(page);
  await pauseGame(page);
  await page.locator('[data-action="progression"]').first().click();
  await page.locator('[data-progress-tab="religion"]').click();
  const expectedResources = { ...getLocalResources(fixture) };
  for (const [key, cost] of Object.entries(status.nextCost)) expectedResources[key] -= cost;
  await page.locator('[data-action="advance-religion"]').click();
  expect((await gameState(page)).religion).toEqual({ patron: 'apollo', level: 2, devotion: 0 });
  expect(getLocalResources(await gameState(page))).toEqual(expectedResources);
});

test('v2 migration preserves capital stocks, city, safe defaults, and the exact original backup', async ({ page }) => {
  const fixture = legacyV2Fixture();
  delete fixture.research;
  delete fixture.religion;
  for (const island of fixture.islands) for (const building of island.buildings) delete building.tier;
  expect(validateSave(fixture)).not.toBeNull();
  await seedSave(page, fixture, PREVIOUS_SAVE_KEY);
  await openGame(page);
  await pauseGame(page);
  const restored = await gameState(page);
  expect(restored.research).toEqual([]);
  expect(restored.religion).toEqual({ patron: null, level: 0, devotion: 0 });
  expect(getLocalResources(restored)).toEqual(fixture.resources);
  expect(buildingIdentities(currentBuildings(restored))).toEqual(currentBuildings(fixture));
  await page.locator('[data-action="save"]').click();
  await expect.poll(() => page.evaluate(key => JSON.parse(localStorage.getItem(key)).religion, SAVE_KEY)).toEqual(restored.religion);
  expect(await page.evaluate(key => localStorage.getItem(key), PREVIOUS_SAVE_KEY)).toBe(JSON.stringify(fixture));
});

test('starting a new campaign cannot be undone by a lifecycle save queued behind its write', async ({ page }) => {
  await openGame(page);
  await pauseGame(page);
  await page.evaluate(() => new Promise(ready => {
    navigator.locks.request('aegean-save-v3', { mode: 'exclusive' }, () => new Promise(release => {
      window.__releaseAegeanTestLock = release;
      ready();
    }));
  }));
  await page.locator('[data-action="help"]').click();
  await page.locator('[data-action="setup"]').click();
  await page.locator('.ruler-card').filter({ has: page.locator('input[value="artemisia"]') }).click();
  await page.locator('input[name="seed"]').fill('314159');
  const start = page.locator('[data-action="start-campaign"]');
  await start.click();
  await expect(start).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(page.locator('#campaign-setup')).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  await page.evaluate(() => window.__releaseAegeanTestLock());
  await expect(page.locator('#campaign-setup')).not.toBeVisible();
  await expect.poll(async () => (await gameState(page)).config.ruler).toBe('artemisia');
  await page.evaluate(() => navigator.locks.request('aegean-save-v3', { mode: 'exclusive' }, () => {}));
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)).config, SAVE_KEY)).toMatchObject({ ruler: 'artemisia', seed: 314159 });
  await page.reload();
  await page.waitForFunction(() => window.__aegean?.getState());
  expect((await gameState(page)).config).toMatchObject({ ruler: 'artemisia', seed: 314159 });
});

test('promoting a household immediately unlocks the visible temple card while paused', async ({ page }) => {
  const fixture = suppliedCampaign();
  for (const technology of ['masonry', 'civicLife', 'priesthood']) expect(researchTechnology(fixture, technology).ok).toBe(true);
  getActiveIsland(fixture).population = 24;
  await seedSave(page, fixture);
  await openGame(page);
  await pauseGame(page);
  await page.locator('[data-category="Culture"]').click();
  const temple = page.locator('[data-build="temple"]');
  await expect(temple).toHaveClass(/locked/);
  await page.locator('[data-action="progression"]').first().click();
  await page.locator('[data-progress-tab="citizens"]').click();
  const home = currentBuildings(await gameState(page)).find(building => building.type === 'house');
  await page.getByRole('dialog').locator(`[data-upgrade-house="${home.id}"]`).click();
  await page.locator('[data-action="close-modal"]').click();
  expect(getActiveIsland(await gameState(page)).population).toBe(24);
  await expect(temple).not.toHaveClass(/locked/);
});

test('house inspector keeps keyboard focus across HUD refreshes without toggling pause', async ({ page }) => {
  await openGame(page);
  await pauseGame(page);
  await clickTile(page, await visibleHouse(page));
  const progression = page.locator('#inspector [data-action="progression"]');
  await progression.focus();
  // Wait through the HUD's 700 ms refresh to reproduce focus loss during a normal pause.
  await page.waitForTimeout(850);
  await expect(progression).toBeFocused();
  await page.keyboard.press('Space');
  await expect(page.getByRole('dialog')).toBeVisible();
  expect((await gameState(page)).paused).toBe(true);
});

test('a 3 by 3 farm covers its whole footprint and can be inspected and demolished at a far corner', async ({ page }) => {
  await openGame(page);
  await pauseGame(page);
  await page.locator('[data-category="Production"]').click();
  await page.locator('[data-build="farm"]').click();
  const tile = await freeVisibleTile(page, 'farm');
  const point = await tilePosition(page, tile);
  await page.mouse.move(point.x, point.y);
  await expect(page.locator('#placement-hint')).toContainText('Wheat farm');
  await clickTile(page, tile);
  const built = await gameState(page);
  const farm = currentBuildings(built).find(building => building.x === tile.x && building.y === tile.y);
  expect(farm?.type).toBe('farm');
  const corner = { x: tile.x + 2, y: tile.y + 2 };
  expect(getBuildingAt(getActiveIsland(built), corner.x, corner.y)?.id).toBe(farm.id);
  await page.keyboard.press('Escape');
  await clickTile(page, corner);
  await expect(page.locator('#inspector h3')).toHaveText('Wheat farm');
  await expect(page.locator('.planning-inspector')).toContainText('3 × 3 footprint');
  await page.locator('[data-action="demolish"]').click();
  await clickTile(page, corner);
  expect(currentBuildings(await gameState(page)).some(building => building.id === farm.id)).toBe(false);
});

test('a covered 2 by 2 building tile rejects overlapping houses without spending stock', async ({ page }) => {
  await openGame(page);
  await pauseGame(page);
  const before = await gameState(page);
  const market = currentBuildings(before).find(building => building.type === 'market');
  const corner = { x: market.x + 1, y: market.y + 1 };
  await clickTile(page, corner);
  await expect(page.locator('#inspector h3')).toHaveText('Agora');
  await expect(page.locator('.planning-inspector')).toContainText('2 × 2 footprint');
  await page.locator('[data-action="coverage"]').click();
  await expect(page.locator('[data-action="coverage"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-build="house"]').click();
  await clickTile(page, corner);
  const after = await gameState(page);
  expect(currentBuildings(after)).toEqual(currentBuildings(before));
  expect(getLocalResources(after)).toEqual(getLocalResources(before));
  await expect(page.locator('#toast')).toContainText(/occup|overlap/i);
});

test('missing island fertility rejects a vineyard without consuming local materials', async ({ page }) => {
  const fixture = suppliedCampaign();
  for (const id of ['masonry', 'pottery', 'viticulture']) expect(researchTechnology(fixture, id).ok).toBe(true);
  await seedSave(page, fixture);
  await openGame(page);
  await pauseGame(page);
  const tile = await freeVisibleTile(page, 'farm');
  const before = await gameState(page);
  expect(getPlacementStatus(before, 'vineyard', tile.x, tile.y).reason).toMatch(/fertility/i);
  await page.locator('[data-category="Production"]').click();
  await page.locator('[data-build="vineyard"]').click();
  await clickTile(page, tile);
  const after = await gameState(page);
  expect(currentBuildings(after)).toEqual(currentBuildings(before));
  expect(getLocalResources(after)).toEqual(getLocalResources(before));
  await expect(page.locator('#toast')).toContainText(/fertility/i);
});

test('only road-connected warehouses expand the local storage shown in the economy dashboard', async ({ page }) => {
  const fixture = suppliedCampaign();
  const disconnected = buildFixture(fixture, 'warehouse', false);
  const capacity = getStorageCapacity(fixture);
  expect(getBuildingStatus(fixture, disconnected.id).connected).toBe(false);
  expect(capacity).toBe(200);
  await seedSave(page, fixture);
  await openGame(page);
  await pauseGame(page);
  await page.locator('[data-action="economy"]').first().click();
  await page.locator('[data-economy-tab="industry"]').click();
  await expect(page.locator(`[data-industry-building="${disconnected.id}"]`)).toContainText('No road connection');
  await page.locator('[data-action="close-modal"]').click();
  const tile = await freeVisibleTile(page, 'warehouse', true);
  await page.locator('[data-build="warehouse"]').click();
  await clickTile(page, tile);
  expect(getStorageCapacity(await gameState(page))).toBe(capacity + 200);
  await page.locator('[data-action="economy"]').first().click();
  await expect(page.locator('.economy-metrics')).toContainText('400');
});

test('the supply ledger reports local production and pausing an industry releases its workers and upkeep', async ({ page }) => {
  await openGame(page);
  await pauseGame(page);
  const initial = await gameState(page);
  const lumber = currentBuildings(initial).find(building => building.type === 'lumber');
  const before = getBuildingStatus(initial, lumber.id);
  expect(before.operating).toBe(true);
  expect(before.workers.assigned).toBeGreaterThan(0);
  expect(before.upkeep).toBeGreaterThan(0);
  await page.locator('[data-action="economy"]').first().click();
  const wood = page.locator('[data-ledger-resource="wood"]');
  await expect(wood).toContainText(String(getLocalResources(initial).wood));
  await expect(page.locator('.workforce-card')).toHaveCount(3);
  await page.locator('[data-economy-tab="industry"]').click();
  const row = page.locator(`[data-industry-building="${lumber.id}"]`);
  await expect(row).toContainText('Operating');
  await row.locator(`[data-toggle-building="${lumber.id}"]`).click();
  await expect(row).toContainText('Paused by you');
  const after = getBuildingStatus(await gameState(page), lumber.id);
  expect(after.paused).toBe(true);
  expect(after.workers.assigned).toBe(0);
  expect(after.upkeep).toBe(0);
  await page.locator('[data-economy-tab="goods"]').click();
  expect(getEconomyReport(await gameState(page)).supply.wood).toBe(0);
});

test('merchant construction and route orders use local stock, respect reserves, and allow pausing cargo in transit', async ({ page }) => {
  const fixture = shippingFixture();
  const beforeShip = getLocalResources(fixture);
  await seedSave(page, fixture);
  await openGame(page);
  await pauseGame(page);
  await page.locator('[data-action="logistics"]').first().click();
  await page.locator('[data-action="build-ship"][data-island="naxos"]').click();
  const built = await gameState(page);
  expect(built.ships).toHaveLength(1);
  for (const [key, cost] of Object.entries(getShipCost())) expect(getLocalResources(built)[key]).toBe(beforeShip[key] - cost);
  const form = page.locator('#trade-route-form');
  await form.locator('[name="route-name"]').fill('Paros timber connection');
  await form.locator('[name="route-from"]').selectOption('naxos');
  await form.locator('[name="route-to"]').selectOption('paros');
  await form.locator('[name="outbound-resource"]').selectOption('wood');
  await form.locator('[name="outbound-amount"]').fill('30');
  await form.locator('[name="outbound-reserve"]').fill('45');
  await form.locator('[name="inbound-amount"]').fill('0');
  const destinationStock = built.islands.find(island => island.id === 'paros').inventory.wood;
  await form.locator('button[type="submit"]').click();
  const routed = await gameState(page);
  expect(routed.tradeRoutes).toHaveLength(1);
  expect(getLocalResources(routed).wood).toBe(45);
  expect(routed.ships[0].cargo).toEqual({ wood: 15 });
  expect(routed.ships[0].destinationId).toBe('paros');
  expect(routed.islands.find(island => island.id === 'paros').inventory.wood).toBe(destinationStock);
  const route = page.locator(`[data-route-id="${routed.tradeRoutes[0].id}"]`);
  await route.locator('[data-toggle-route]').click();
  const paused = await gameState(page);
  expect(paused.tradeRoutes[0].paused).toBe(true);
  expect(paused.ships[0].cargo).toEqual({ wood: 15 });
  await expect(route).toContainText('The current cargo will arrive');
});

test('saved cargo arrives only into its destination inventory and an in-transit pause preserves the shipment', async ({ page }) => {
  const fixture = shippingFixture();
  expect(buildShip(fixture).ok).toBe(true);
  const destination = fixture.islands.find(island => island.id === 'paros');
  destination.inventory.wood = 20;
  const created = createTradeRoute(fixture, {
    name: 'Paros delivery', shipId: fixture.ships[0].id, fromIslandId: 'naxos', toIslandId: 'paros',
    outbound: { resource: 'wood', amount: 30, reserve: 45 }, inbound: { resource: 'stone', amount: 0, reserve: 0 },
  });
  expect(created.ok).toBe(true);
  expect(toggleTradeRoute(fixture, created.route.id).ok).toBe(true);
  fixture.ships[0].remaining = 0.5;
  const sourceWood = getLocalResources(fixture).wood;
  expect(validateSave(fixture)).not.toBeNull();
  await seedSave(page, fixture);
  await openGame(page);
  await expect.poll(async () => (await gameState(page)).islands.find(island => island.id === 'paros').inventory.wood).toBe(35);
  await pauseGame(page);
  const arrived = await gameState(page);
  expect(getLocalResources(arrived).wood).toBe(sourceWood);
  expect(arrived.ships[0]).toMatchObject({ islandId: 'paros', destinationId: null, cargo: {} });
  await page.locator('[data-action="economy"]').first().click();
  await page.locator('[name="economy-island"]').selectOption('paros');
  await expect(page.locator('[data-ledger-resource="wood"]')).toContainText('35');
});

test('a supplied connected household outside Agora coverage cannot promote and explains the missing service', async ({ page }) => {
  let fixture = suppliedCampaign();
  for (const id of ['masonry', 'civicLife']) expect(researchTechnology(fixture, id).ok).toBe(true);
  let home;
  const island = getActiveIsland(fixture);
  for (let y = 0; y < island.size && !home; y++) for (let x = 0; x < island.size && !home; x++) {
    const placement = getPlacementStatus(fixture, 'house', x, y);
    if (!placement.ok || !placement.connected) continue;
    const candidate = structuredClone(fixture);
    const result = placeBuilding(candidate, 'house', x, y);
    if (!getBuildingStatus(candidate, result.building.id).coverage.market) {
      fixture = candidate;
      home = result.building;
    }
  }
  expect(home).toBeTruthy();
  getActiveIsland(fixture).population = 36;
  expect(getHouseUpgrade(fixture, home.id).reason).toMatch(/local agora coverage/i);
  expect(validateSave(fixture)).not.toBeNull();
  await seedSave(page, fixture);
  await openGame(page);
  await pauseGame(page);
  const before = await gameState(page);
  await page.locator('[data-action="progression"]').first().click();
  await expect(page.locator(`[data-upgrade-house="${home.id}"]`)).toBeDisabled();
  await page.locator(`[data-inspect-house="${home.id}"]`).click();
  await expect(page.locator('.upgrade-reason')).toContainText(/local agora coverage/i);
  await expect(page.locator('.planning-inspector')).toContainText('Road connected');
  await expect(page.locator(`#inspector [data-upgrade-house="${home.id}"]`)).toBeDisabled();
  expect(getLocalResources(await gameState(page))).toEqual(getLocalResources(before));
});

test('a full warehouse retains docked cargo and edited route orders survive save and reload', async ({ page }) => {
  const fixture = shippingFixture();
  expect(buildShip(fixture).ok).toBe(true);
  const destination = fixture.islands.find(island => island.id === 'paros');
  destination.inventory.wood = 200;
  const result = createTradeRoute(fixture, {
    name: 'Full warehouse delivery', shipId: fixture.ships[0].id, fromIslandId: 'naxos', toIslandId: 'paros',
    outbound: { resource: 'wood', amount: 30, reserve: 45 }, inbound: { resource: 'stone', amount: 0, reserve: 0 },
  });
  expect(result.ok).toBe(true);
  fixture.ships[0].remaining = 0.5;
  expect(validateSave(fixture)).not.toBeNull();
  await seedSave(page, fixture);
  await openGame(page);
  await expect.poll(async () => (await gameState(page)).ships[0].destinationId).toBeNull();
  await pauseGame(page);
  expect((await gameState(page)).ships[0]).toMatchObject({ islandId: 'paros', cargo: { wood: 15 } });
  await page.locator('[data-action="economy"]').first().click();
  await page.locator('[name="economy-island"]').selectOption('paros');
  await expect(page.locator('.arrival-strip')).toContainText('Waiting for warehouse space');
  await page.locator('.arrival-strip [data-action="logistics"]').click();
  const route = page.locator(`[data-route-id="${result.route.id}"]`);
  await expect(route).toContainText('Waiting for warehouse space at Paros');
  await expect(route).toContainText('15 Timber');
  await route.locator('[data-edit-route]').click();
  const form = page.locator('#trade-route-form');
  await form.locator('[name="route-name"]').fill('Paros revised orders');
  await form.locator('[name="outbound-resource"]').selectOption('stone');
  await form.locator('[name="outbound-amount"]').fill('12');
  await form.locator('[name="outbound-reserve"]').fill('20');
  await form.locator('button[type="submit"]').click();
  const edited = await gameState(page);
  expect(edited.tradeRoutes[0]).toMatchObject({ name: 'Paros revised orders', outbound: { resource: 'stone', amount: 12, reserve: 20 } });
  expect(edited.ships[0].cargo).toEqual({ wood: 15 });
  expect(edited.islands.find(island => island.id === 'paros').inventory.wood).toBe(200);
  await page.locator('[data-action="close-modal"]').click();
  await page.locator('[data-action="save"]').click();
  await expect.poll(() => page.evaluate(key => JSON.parse(localStorage.getItem(key))?.tradeRoutes[0]?.name, SAVE_KEY)).toBe('Paros revised orders');
  await page.reload();
  await page.waitForFunction(() => window.__aegean?.getState());
  await pauseGame(page);
  const restored = await gameState(page);
  expect(restored.tradeRoutes).toEqual(edited.tradeRoutes);
  expect(restored.ships[0]).toMatchObject({ islandId: 'paros', destinationId: null, cargo: { wood: 15 } });
});

test('route drafts survive port changes and ship construction, then clear after successful creation', async ({ page }) => {
  const fixture = shippingFixture();
  expect(buildShip(fixture).ok).toBe(true);
  await seedSave(page, fixture);
  await openGame(page);
  await pauseGame(page);
  await page.locator('[data-action="logistics"]').first().click();
  const form = page.locator('#trade-route-form');
  await form.locator('[name="route-name"]').fill('Paros tools draft');
  await form.locator('[name="outbound-resource"]').selectOption('tools');
  await form.locator('[name="outbound-amount"]').fill('17');
  await form.locator('[name="inbound-amount"]').fill('0');
  const readDraft = () => form.evaluate(element => Object.fromEntries(new FormData(element)));
  const draft = await readDraft();
  await page.locator('[name="ship-port"]').selectOption('paros');
  expect(await readDraft()).toEqual(draft);
  await page.locator('[name="ship-port"]').selectOption('naxos');
  await page.locator('[data-action="build-ship"]').click();
  expect((await gameState(page)).ships).toHaveLength(2);
  expect(await readDraft()).toEqual(draft);
  await form.locator('button[type="submit"]').click();
  const created = await gameState(page);
  expect(created.tradeRoutes[0]).toMatchObject({ name: 'Paros tools draft', outbound: { resource: 'tools', amount: 17, reserve: 30 } });
  await expect(form.locator('[name="route-name"]')).toHaveValue('Aegean supply line');
  await expect(form.locator('[name="route-ship"]')).toHaveValue(String(created.ships[1].id));
  await expect(page.locator(`[data-edit-route="${created.tradeRoutes[0].id}"]`)).toBeFocused();
});

test('rival island transfers charge the tools warehouse selected in the world chart', async ({ page }) => {
  const fixture = shippingFixture();
  advance(fixture, 640);
  const origin = getActiveIsland(fixture), source = fixture.islands.find(island => island.id === 'paros');
  origin.inventory.tools = 0;
  source.inventory.tools = 100;
  fixture.resources.coins = 10000;
  for (const rival of fixture.rivals) rival.pact = true;
  const target = fixture.islands.find(island => !['player', 'neutral'].includes(island.owner) && !['corinth', 'rhodes'].includes(island.id));
  expect(target).toBeTruthy();
  expect(validateSave(fixture)).not.toBeNull();
  await seedSave(page, fixture);
  await openGame(page);
  await pauseGame(page);
  const before = await gameState(page);
  await page.locator('[data-action="world"]').first().click();
  await page.locator(`[data-world-island="${target.id}"]`).click();
  await page.locator('[name="colony-source"]').selectOption('paros');
  await page.locator(`[data-action="acquire-island"][data-island="${target.id}"]`).click();
  const after = await gameState(page);
  expect(after.islands.find(island => island.id === target.id).owner).toBe('player');
  expect(after.resources.coins).toBe(before.resources.coins - 1400);
  expect(after.islands.find(island => island.id === 'paros').inventory.tools).toBe(70);
  expect(after.islands.find(island => island.id === 'naxos').inventory.tools).toBe(0);
  expect(after.activeIslandId).toBe('naxos');
});

test('foreign island chart control keeps keyboard focus across HUD refreshes', async ({ page }) => {
  await openGame(page);
  await pauseGame(page);
  await page.locator('[data-action="world"]').first().click();
  await page.locator('[data-world-island="corinth"]').click();
  await page.locator('[data-action="visit-island"]').click();
  const button = page.locator('#foreign-banner [data-action="world"]');
  await button.focus();
  await page.waitForTimeout(900);
  await expect(button).toBeFocused();
  await page.keyboard.press('Space');
  await expect(page.locator('dialog')).toBeVisible();
  expect((await gameState(page)).paused).toBe(true);
});

test('starvation is visible in the ledger and shared treasury rates remain correct when surveying rivals', async ({ page }) => {
  const fixture = createGame();
  const island = getActiveIsland(fixture);
  Object.assign(island.inventory, { bread: 0, fish: 0, grain: 0 });
  island.buildings.find(building => building.type === 'farm').paused = true;
  expect(validateSave(fixture)).not.toBeNull();
  expect(getEconomyReport(fixture).shortages.food).toBeGreaterThan(0);
  await seedSave(page, fixture);
  await openGame(page);
  await pauseGame(page);
  const before = await gameState(page), report = getEconomyReport(before);
  await page.locator('[data-action="economy"]').first().click();
  await expect(page.locator('.food-balance')).toContainText(`${report.shortages.food} food rations short next cycle`);
  await expect(page.locator('.food-balance')).toHaveClass(/negative/);
  await page.locator('[data-action="close-modal"]').click();
  const rates = {};
  for (const key of ['coins', 'knowledge']) rates[key] = await page.locator(`#rate-${key}`).textContent();
  expect(rates.coins).not.toBe('—');
  await page.locator('[data-action="world"]').first().click();
  await page.locator('[data-world-island="corinth"]').click();
  await page.locator('[data-action="visit-island"]').click();
  for (const key of ['coins', 'knowledge']) {
    await expect(page.locator(`#rate-${key}`)).toHaveText(rates[key]);
    await expect(page.locator(`.resource-${key}`)).toHaveAttribute('title', /across your empire/);
  }
});
