import { test, expect } from '@playwright/test';

async function openGame(page) {
  await page.goto('/');
  await page.waitForFunction(() => window.__aegean?.getState());
  await expect(page.locator('#world')).toBeVisible();
}

async function pauseGame(page) {
  if (!(await page.evaluate(() => window.__aegean.getState().paused))) {
    await page.locator('[data-action="pause"]').click();
  }
  await expect.poll(() => page.evaluate(() => window.__aegean.getState().paused)).toBe(true);
}

async function clickTile(page, x, y) {
  const position = await page.evaluate(({ x, y }) => window.__aegean.renderer.tileToScreen(x, y), { x, y });
  const bounds = await page.locator('#world').boundingBox();
  expect(bounds).not.toBeNull();
  await page.mouse.click(bounds.x + position.x, bounds.y + position.y);
}

test('new game renders without browser errors or horizontal overflow at 1280 × 800', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.setViewportSize({ width: 1280, height: 800 });
  await openGame(page);
  await expect(page.locator('[data-build="house"]')).toBeVisible();
  await expect(page.locator('[data-action="help"]')).toBeVisible();
  await expect(page.locator('[data-action="trade"]')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test('pause and speed controls update the simulation', async ({ page }) => {
  await openGame(page);
  await pauseGame(page);
  await page.locator('[data-action="pause"]').click();
  await expect.poll(() => page.evaluate(() => window.__aegean.getState().paused)).toBe(false);
  const initialSpeed = await page.evaluate(() => window.__aegean.getState().speed);
  await page.locator('[data-action="speed"]').click();
  await expect.poll(() => page.evaluate(() => window.__aegean.getState().speed)).not.toBe(initialSpeed);
});

test('construction selection can be canceled with Escape', async ({ page }) => {
  await openGame(page);
  const buildHouse = page.locator('[data-build="house"]');
  await buildHouse.click();
  await expect(buildHouse).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(buildHouse).toHaveAttribute('aria-pressed', 'false');
});

test('help dialog opens and closes with the button and Escape', async ({ page }) => {
  await openGame(page);
  await page.locator('[data-action="help"]').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.locator('[data-action="close-modal"]').click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await page.locator('[data-action="help"]').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
});

test('harbor trading charges resources correctly and rejects a purchase without funds', async ({ page }) => {
  await openGame(page);
  await pauseGame(page);
  await page.locator('[data-action="trade"]').click();
  const buyWood = page.locator('[data-trade="buy"][data-resource="wood"]');
  const sellWood = page.locator('[data-trade="sell"][data-resource="wood"]');
  const initial = await page.evaluate(() => window.__aegean.getState().resources);
  await buyWood.click();
  await expect.poll(() => page.evaluate(() => window.__aegean.getState().resources.wood)).toBe(initial.wood + 10);
  expect(await page.evaluate(() => window.__aegean.getState().resources.coins)).toBe(initial.coins - 50);
  await sellWood.click();
  await expect.poll(() => page.evaluate(() => window.__aegean.getState().resources.wood)).toBe(initial.wood);
  expect(await page.evaluate(() => window.__aegean.getState().resources.coins)).toBe(initial.coins - 30);

  const affordablePurchases = Math.floor((initial.coins - 30) / 50);
  for (let index = 0; index < affordablePurchases; index += 1) await buyWood.click();
  const beforeRejectedTrade = await page.evaluate(() => {
    const state = window.__aegean.getState();
    return { resources: state.resources, tradeCount: state.tradeCount };
  });
  expect(beforeRejectedTrade.resources.coins).toBeLessThan(50);
  await buyWood.click();
  await expect(page.getByText('Not enough drachmae for this trade.', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => {
    const state = window.__aegean.getState();
    return { resources: state.resources, tradeCount: state.tradeCount };
  })).toEqual(beforeRejectedTrade);
});

test('a real canvas placement charges its cost, rejects an occupied tile, and survives save/reload', async ({ page }) => {
  await openGame(page);
  await pauseGame(page);
  const initial = await page.evaluate(() => {
    const state = window.__aegean.getState();
    return { count: state.buildings.length, resources: state.resources };
  });
  await page.locator('[data-build="house"]').click();
  await clickTile(page, 11, 9);
  await expect.poll(() => page.evaluate(() => window.__aegean.getState().buildings.length)).toBe(initial.count + 1);
  expect(await page.evaluate(() => {
    const state = window.__aegean.getState();
    return state.buildings.find(building => building.x === 11 && building.y === 9)?.type;
  })).toBe('house');
  const built = await page.evaluate(() => {
    const state = window.__aegean.getState();
    return { buildings: state.buildings, resources: state.resources };
  });
  expect(built.resources).toEqual({
    ...initial.resources,
    coins: initial.resources.coins - 60,
    wood: initial.resources.wood - 12,
    stone: initial.resources.stone - 4,
  });
  await clickTile(page, 11, 9);
  await expect(page.getByText('This tile is already occupied.', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => {
    const state = window.__aegean.getState();
    return { buildings: state.buildings, resources: state.resources };
  })).toEqual(built);

  await page.locator('[data-action="save"]').click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('aegean-save-v1')).buildings)).toEqual(built.buildings);
  await page.reload();
  await page.waitForFunction(() => window.__aegean?.getState());
  await pauseGame(page);
  expect(await page.evaluate(() => {
    const state = window.__aegean.getState();
    return { buildings: state.buildings, resources: state.resources };
  })).toEqual(built);
});

test('zoom changes the map and Home restores the camera', async ({ page }) => {
  await openGame(page);
  const initial = await page.evaluate(() => ({ ...window.__aegean.renderer.camera }));
  await page.locator('[data-action="zoom-in"]').click();
  await expect.poll(() => page.evaluate(() => window.__aegean.renderer.camera.zoom)).toBeGreaterThan(initial.zoom);
  await page.keyboard.press('Home');
  expect(await page.evaluate(() => ({ ...window.__aegean.renderer.camera }))).toEqual(initial);
});

test('building the third home unlocks a chapter reward and advances the objective', async ({ page }) => {
  await openGame(page);
  await pauseGame(page);
  const claim = page.locator('[data-action="claim"]');
  await expect(claim).toBeDisabled();
  await page.locator('[data-build="house"]').click();
  await clickTile(page, 11, 9);
  await expect(claim).toBeEnabled();
  const beforeReward = await page.evaluate(() => window.__aegean.getState().resources);
  await claim.click();
  await expect(page.locator('#objective-title')).toHaveText('Bread for the people');
  await expect(claim).toBeDisabled();
  expect(await page.evaluate(() => {
    const state = window.__aegean.getState();
    return { resources: state.resources, objectiveIndex: state.objectiveIndex, completedObjectives: state.completedObjectives };
  })).toEqual({
    resources: { ...beforeReward, coins: beforeReward.coins + 150, wood: beforeReward.wood + 35 },
    objectiveIndex: 1,
    completedObjectives: [0],
  });
});

test('an invalid saved game recovers to a playable fresh island', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('aegean-save-v1', '{broken-json'));
  await openGame(page);
  await expect(page.getByText('The saved island could not be loaded. A fresh island is ready.', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => window.__aegean.getState().population)).toBe(12);
  await page.locator('[data-build="house"]').click();
  await expect(page.locator('[data-build="house"]')).toHaveAttribute('aria-pressed', 'true');
});
