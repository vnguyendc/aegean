import { test, expect } from '@playwright/test';
import { createGame, getTile, getActiveIsland, getBuildingCost, getObjective, getHouseUpgrade, getReligionStatus, placeBuilding, colonize, researchTechnology, upgradeHouse, choosePatron, validateSave } from '../src/simulation.js';

const SAVE_KEY = 'aegean-save-v2';
const LEGACY_SAVE_KEY = 'aegean-save-v1';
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

async function freeVisibleTile(page) {
  const island = getActiveIsland(await gameState(page));
  const candidates = [];
  for (let y = 0; y < island.size; y++) {
    for (let x = 0; x < island.size; x++) {
      if (getTile(x, y, island).buildable && !island.buildings.some(building => building.x === x && building.y === y)) candidates.push({ x, y });
    }
  }
  candidates.sort((a, b) => Math.hypot(a.x - island.size / 2, a.y - island.size / 2) - Math.hypot(b.x - island.size / 2, b.y - island.size / 2));
  for (const tile of candidates.slice(0, 100)) {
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
  return state;
}

function buildCoastalShipyard(state) {
  for (const technology of ['masonry', 'navigation']) {
    if (!state.research.includes(technology)) expect(researchTechnology(state, technology).ok).toBe(true);
  }
  const island = getActiveIsland(state);
  for (let y = 0; y < island.size; y++) {
    for (let x = 0; x < island.size; x++) {
      if (getTile(x, y, island).coastal && !island.buildings.some(building => building.x === x && building.y === y)) {
        expect(placeBuilding(state, 'shipyard', x, y).ok).toBe(true);
        return;
      }
    }
  }
  throw new Error('No coastal tile found for a shipyard fixture.');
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
  const initial = (await gameState(page)).resources;
  await buyWood.click();
  await expect.poll(async () => (await gameState(page)).resources.wood).toBe(initial.wood + 10);
  expect((await gameState(page)).resources.coins).toBe(0);
  const before = await gameState(page);
  await buyWood.click();
  await expect(page.getByText('Not enough drachmae for this trade.', { exact: true })).toBeVisible();
  const after = await gameState(page);
  expect(after.resources).toEqual(before.resources);
  expect(after.tradeCount).toBe(before.tradeCount);
});

test('canvas placement charges ruler-adjusted cost, rejects occupied land, and survives reload', async ({ page }) => {
  await openGame(page);
  await pauseGame(page);
  const before = await gameState(page);
  const tile = await freeVisibleTile(page);
  const expectedResources = { ...before.resources };
  for (const [key, cost] of Object.entries(getBuildingCost(before, 'house'))) expectedResources[key] -= cost;
  await page.locator('[data-build="house"]').click();
  await clickTile(page, tile);
  await expect.poll(async () => currentBuildings(await gameState(page)).length).toBe(currentBuildings(before).length + 1);
  const built = await gameState(page);
  expect(built.resources).toEqual(expectedResources);
  expect(currentBuildings(built).find(building => building.x === tile.x && building.y === tile.y)?.type).toBe('house');
  await clickTile(page, tile);
  await expect(page.getByText('This tile is already occupied.', { exact: true })).toBeVisible();
  expect((await gameState(page)).resources).toEqual(expectedResources);
  await page.locator('[data-action="save"]').click();
  await expect.poll(() => page.evaluate(key => JSON.parse(localStorage.getItem(key))?.islands[0].buildings.length, SAVE_KEY)).toBe(currentBuildings(built).length);
  await page.reload();
  await page.waitForFunction(() => window.__aegean?.getState());
  await pauseGame(page);
  expect(currentBuildings(await gameState(page))).toEqual(currentBuildings(built));
  expect((await gameState(page)).resources).toEqual(expectedResources);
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
  expect(after.resources).toEqual(before.resources);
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
  const expectedResources = { ...before.resources };
  for (const [key, reward] of Object.entries(getObjective(before).reward)) expectedResources[key] += reward;
  await claim.click();
  await expect(page.locator('#objective-title')).toHaveText('Bread for the people');
  await expect(claim).toBeDisabled();
  const after = await gameState(page);
  expect(after.resources).toEqual(expectedResources);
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
  expect(state.version).toBe(2);
  expect(currentBuildings(state)).toEqual(legacy.buildings);
  expect(state.resources).toMatchObject(resources);
  expect(getActiveIsland(state)).toMatchObject({ legacy: true, size: 24 });
  await expect.poll(() => page.evaluate(key => JSON.parse(localStorage.getItem(key))?.version, SAVE_KEY)).toBe(2);
  expect(await page.evaluate(key => localStorage.getItem(key), LEGACY_SAVE_KEY)).toBe(raw);
});

test('malformed progress remains untouched until the player explicitly founds a campaign', async ({ page }) => {
  await seedSave(page, '{broken-json');
  await openGame(page, false);
  await expect(page.locator('#campaign-setup')).toBeVisible();
  expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe('{broken-json');
  await page.locator('[data-action="start-campaign"]').click();
  await expect(page.locator('#campaign-setup')).not.toBeVisible();
  await expect.poll(() => page.evaluate(key => JSON.parse(localStorage.getItem(key))?.version, SAVE_KEY)).toBe(2);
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
  const expectedResources = { ...before.resources };
  for (const [key, cost] of Object.entries(upgrade.cost)) expectedResources[key] -= cost;
  await clickTile(page, home);
  await page.locator(`[data-upgrade-house="${home.id}"]`).click();
  const after = await gameState(page);
  expect(currentBuildings(after).find(building => building.id === home.id).tier).toBe(2);
  expect(after.resources).toEqual(expectedResources);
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
  const center = Math.floor(island.size / 2);
  expect(placeBuilding(fixture, 'temple', center, center).ok).toBe(true);
  const status = getReligionStatus(fixture);
  expect(status.available).toBe(true);
  expect(validateSave(fixture)).not.toBeNull();
  await seedSave(page, fixture);
  await openGame(page);
  await pauseGame(page);
  await page.locator('[data-action="progression"]').first().click();
  await page.locator('[data-progress-tab="religion"]').click();
  const expectedResources = { ...fixture.resources };
  for (const [key, cost] of Object.entries(status.nextCost)) expectedResources[key] -= cost;
  await page.locator('[data-action="advance-religion"]').click();
  expect((await gameState(page)).religion).toEqual({ patron: 'apollo', level: 2, devotion: 0 });
  expect((await gameState(page)).resources).toEqual(expectedResources);
});

test('pre-progression v2 saves acquire safe defaults without losing their city', async ({ page }) => {
  const fixture = createGame();
  delete fixture.research;
  delete fixture.religion;
  for (const island of fixture.islands) for (const building of island.buildings) delete building.tier;
  expect(validateSave(fixture)).not.toBeNull();
  await seedSave(page, fixture);
  await openGame(page);
  await pauseGame(page);
  const restored = await gameState(page);
  expect(restored.research).toEqual([]);
  expect(restored.religion).toEqual({ patron: null, level: 0, devotion: 0 });
  expect(restored.resources).toEqual(fixture.resources);
  expect(currentBuildings(restored)).toEqual(currentBuildings(fixture));
  await page.locator('[data-action="save"]').click();
  await expect.poll(() => page.evaluate(key => JSON.parse(localStorage.getItem(key)).religion, SAVE_KEY)).toEqual(restored.religion);
});

test('starting a new campaign cannot be undone by a lifecycle save queued behind its write', async ({ page }) => {
  await openGame(page);
  await pauseGame(page);
  await page.evaluate(() => new Promise(ready => {
    navigator.locks.request('aegean-save-v2', { mode: 'exclusive' }, () => new Promise(release => {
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
  await page.evaluate(() => navigator.locks.request('aegean-save-v2', { mode: 'exclusive' }, () => {}));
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
