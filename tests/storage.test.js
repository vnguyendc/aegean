import test from 'node:test';
import assert from 'node:assert/strict';
import { createSaveStore, LEGACY_SAVE_KEY, PREVIOUS_SAVE_KEY, SAVE_KEY } from '../src/storage.js';

function mockStorage(entries = {}) {
  const values = new Map(Object.entries(entries));
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
}

function mockLocks() {
  let pending = Promise.resolve();
  const requests = [];
  return {
    requests,
    request(name, options, callback) {
      requests.push({ name, options });
      const operation = pending.then(callback);
      pending = operation.catch(() => {});
      return operation;
    },
  };
}

const campaign = progress => ({ version: 3, progress });

test('a stale second tab cannot overwrite newer progress and must explicitly reload', async () => {
  const storage = mockStorage({ [SAVE_KEY]: JSON.stringify(campaign(1)) });
  const first = createSaveStore({ storage, locks: null });
  const second = createSaveStore({ storage, locks: null });
  first.load();
  second.load();
  assert.deepEqual(await first.save(campaign(2)), { ok: true });
  assert.deepEqual(await second.save(campaign(0)), { ok: false, conflict: true });
  assert.equal(second.hasConflict(), true);
  assert.deepEqual(await second.replace(campaign(0)), { ok: false, conflict: true });
  assert.equal(JSON.parse(storage.getItem(SAVE_KEY)).progress, 2);
  assert.deepEqual(second.load(), { state: campaign(2), legacy: false });
  assert.equal(second.hasConflict(), false);
  assert.deepEqual(await second.save(campaign(3)), { ok: true });
});

test('queued autosaves snapshot the state when requested and write in order', async () => {
  const storage = mockStorage();
  const locks = mockLocks();
  const store = createSaveStore({ storage, locks });
  const writes = [];
  const setItem = storage.setItem;
  storage.setItem = (key, raw) => { writes.push(JSON.parse(raw)); setItem(key, raw); };
  store.load();
  const state = campaign(1);
  const first = store.save(state);
  state.progress = 2;
  const second = store.save(state);
  state.progress = 3;
  assert.deepEqual(await Promise.all([first, second]), [{ ok: true }, { ok: true }]);
  assert.deepEqual(writes, [campaign(1), campaign(2)]);
  assert.deepEqual(locks.requests, [
    { name: SAVE_KEY, options: { mode: 'exclusive' } },
    { name: SAVE_KEY, options: { mode: 'exclusive' } },
  ]);
});

test('simultaneous clients serialize through the same lock and only one can save', async () => {
  const storage = mockStorage();
  const locks = mockLocks();
  const first = createSaveStore({ storage, locks });
  const second = createSaveStore({ storage, locks });
  first.load();
  second.load();
  const results = await Promise.all([first.save(campaign(1)), second.save(campaign(2))]);
  assert.deepEqual(results, [{ ok: true }, { ok: false, conflict: true }]);
  assert.deepEqual(JSON.parse(storage.getItem(SAVE_KEY)), campaign(1));
});

test('reloading cancels saves that are still waiting for a lock', async () => {
  const storage = mockStorage({ [SAVE_KEY]: JSON.stringify(campaign(1)) });
  let release;
  const locks = { request: (_name, _options, callback) => new Promise(resolve => { release = () => resolve(callback()); }) };
  const store = createSaveStore({ storage, locks });
  store.load();
  const pending = store.save(campaign(2));
  await Promise.resolve();
  storage.setItem(SAVE_KEY, JSON.stringify(campaign(3)));
  assert.deepEqual(store.load().state, campaign(3));
  release();
  assert.deepEqual(await pending, { ok: false, cancelled: true });
  assert.deepEqual(JSON.parse(storage.getItem(SAVE_KEY)), campaign(3));
});

test('a failed storage write reports failure and does not advance the saved baseline', async () => {
  const storage = mockStorage();
  const store = createSaveStore({ storage, locks: mockLocks() });
  const setItem = storage.setItem;
  store.load();
  storage.setItem = () => { throw new Error('Quota exceeded'); };
  assert.deepEqual(await store.save(campaign(1)), { ok: false, error: 'Quota exceeded' });
  assert.equal(storage.getItem(SAVE_KEY), null);
  storage.setItem = setItem;
  assert.deepEqual(await store.save(campaign(2)), { ok: true });
});

test('saving before loading cannot replace pre-existing progress', async () => {
  const storage = mockStorage({ [SAVE_KEY]: JSON.stringify(campaign(4)) });
  const store = createSaveStore({ storage, locks: null });
  assert.equal((await store.save(campaign(0))).ok, false);
  assert.equal((await store.replace(campaign(0))).ok, false);
  assert.deepEqual(JSON.parse(storage.getItem(SAVE_KEY)), campaign(4));
});

test('storage read failures are explicit and prevent an unverified overwrite', async () => {
  const storage = { getItem: () => { throw new Error('Storage unavailable'); } };
  const store = createSaveStore({ storage, locks: null });
  assert.deepEqual(store.load(), { state: null, legacy: false, error: 'Storage unavailable' });
  assert.deepEqual(await store.replace(campaign(1)), { ok: false, error: 'Storage unavailable' });
});

test('legacy progress migrates to the new key while preserving the exact old backup', async () => {
  const legacy = '{ "version": 1, "progress": 7 }';
  const storage = mockStorage({ [LEGACY_SAVE_KEY]: legacy });
  const store = createSaveStore({ storage, locks: null });
  assert.deepEqual(store.load(), { state: { version: 1, progress: 7 }, legacy: 'v1' });
  assert.deepEqual(await store.save(campaign(7)), { ok: true });
  assert.equal(storage.getItem(LEGACY_SAVE_KEY), legacy);
  assert.deepEqual(store.load(), { state: campaign(7), legacy: false });
});

test('v2 migration takes precedence over v1 and preserves both exact backups', async () => {
  const oldV1 = '{ "version": 1, "progress": 2 }';
  const oldV2 = '{ "version": 2, "progress": 8 }';
  const storage = mockStorage({ [LEGACY_SAVE_KEY]: oldV1, [PREVIOUS_SAVE_KEY]: oldV2 });
  const store = createSaveStore({ storage, locks: null });
  assert.deepEqual(store.load(), { state: { version: 2, progress: 8 }, legacy: 'v2' });
  assert.deepEqual(await store.save(campaign(8)), { ok: true });
  assert.equal(storage.getItem(PREVIOUS_SAVE_KEY), oldV2);
  assert.equal(storage.getItem(LEGACY_SAVE_KEY), oldV1);
  assert.deepEqual(store.load(), { state: campaign(8), legacy: false });
});

test('an existing v3 save is preferred over both older formats', () => {
  const storage = mockStorage({
    [SAVE_KEY]: JSON.stringify(campaign(9)),
    [PREVIOUS_SAVE_KEY]: '{"version":2,"progress":8}',
    [LEGACY_SAVE_KEY]: '{"version":1,"progress":2}',
  });
  const store = createSaveStore({ storage, locks: null });
  assert.deepEqual(store.load(), { state: campaign(9), legacy: false });
});

test('a malformed v2 save never silently falls back to v1 or gets overwritten', async () => {
  const malformed = '{broken-v2';
  const oldV1 = '{"version":1,"progress":2}';
  const storage = mockStorage({ [PREVIOUS_SAVE_KEY]: malformed, [LEGACY_SAVE_KEY]: oldV1 });
  const store = createSaveStore({ storage, locks: null });
  const result = store.load();
  assert.equal(result.state, null);
  assert.equal(result.legacy, 'v2');
  assert.ok(result.error);
  assert.equal((await store.save(campaign(0))).ok, false);
  assert.equal(storage.getItem(SAVE_KEY), null);
  assert.deepEqual(await store.replace(campaign(0)), { ok: true });
  assert.equal(storage.getItem(PREVIOUS_SAVE_KEY), malformed);
  assert.equal(storage.getItem(LEGACY_SAVE_KEY), oldV1);
});

test('a malformed v3 save blocks fallback to valid v2 progress', async () => {
  const previous = '{"version":2,"progress":8}';
  const storage = mockStorage({ [SAVE_KEY]: '', [PREVIOUS_SAVE_KEY]: previous });
  const store = createSaveStore({ storage, locks: null });
  const result = store.load();
  assert.equal(result.legacy, false);
  assert.ok(result.error);
  assert.equal((await store.save(campaign(0))).ok, false);
  assert.equal(storage.getItem(SAVE_KEY), '');
  assert.equal(storage.getItem(PREVIOUS_SAVE_KEY), previous);
});

test('malformed new saves are preserved until an explicit replacement without falling back to old progress', async () => {
  const storage = mockStorage({ [SAVE_KEY]: '{broken', [LEGACY_SAVE_KEY]: '{"version":1}' });
  const store = createSaveStore({ storage, locks: null });
  const loaded = store.load();
  assert.equal(loaded.state, null);
  assert.equal(loaded.legacy, false);
  assert.ok(loaded.error);
  assert.equal((await store.save(campaign(1))).ok, false);
  assert.equal(storage.getItem(SAVE_KEY), '{broken');
  assert.deepEqual(await store.replace(campaign(0)), { ok: true });
  assert.deepEqual(await store.save(campaign(1)), { ok: true });
  assert.equal(storage.getItem(LEGACY_SAVE_KEY), '{"version":1}');
});

test('empty malformed saves also require explicit replacement', async () => {
  const storage = mockStorage({ [SAVE_KEY]: '' });
  const store = createSaveStore({ storage, locks: null });
  assert.ok(store.load().error);
  assert.equal((await store.save(campaign(1))).ok, false);
  assert.equal(storage.getItem(SAVE_KEY), '');
});

test('malformed legacy progress is kept as a backup even after an explicit new campaign', async () => {
  const storage = mockStorage({ [LEGACY_SAVE_KEY]: '{broken-legacy' });
  const store = createSaveStore({ storage, locks: null });
  const loaded = store.load();
  assert.equal(loaded.legacy, 'v1');
  assert.ok(loaded.error);
  assert.equal((await store.save(campaign(1))).ok, false);
  assert.equal(storage.getItem(SAVE_KEY), null);
  assert.deepEqual(await store.replace(campaign(0)), { ok: true });
  assert.equal(storage.getItem(LEGACY_SAVE_KEY), '{broken-legacy');
});

test('conflict detection compares the exact stored snapshot rather than parsed state', async () => {
  const storage = mockStorage({ [SAVE_KEY]: JSON.stringify(campaign(1)) });
  const store = createSaveStore({ storage, locks: null });
  store.load();
  const changedRaw = '{ "version": 3, "progress": 1 }';
  storage.setItem(SAVE_KEY, changedRaw);
  assert.deepEqual(await store.save(campaign(2)), { ok: false, conflict: true });
  assert.equal(storage.getItem(SAVE_KEY), changedRaw);
});

test('explicit replacements still protect progress written by another tab since loading', async () => {
  const storage = mockStorage({ [SAVE_KEY]: '{broken' });
  const store = createSaveStore({ storage, locks: null });
  store.load();
  storage.setItem(SAVE_KEY, JSON.stringify(campaign(3)));
  assert.deepEqual(await store.replace(campaign(0)), { ok: false, conflict: true });
  assert.deepEqual(JSON.parse(storage.getItem(SAVE_KEY)), campaign(3));
});

test('unserializable states and lock failures report failure without poisoning later saves', async () => {
  const storage = mockStorage();
  const locks = { request: () => Promise.reject(new Error('Lock unavailable')) };
  const store = createSaveStore({ storage, locks });
  store.load();
  const circular = {};
  circular.self = circular;
  assert.equal((await store.save(circular)).ok, false);
  assert.equal((await store.save(undefined)).ok, false);
  assert.deepEqual(await store.save(campaign(1)), { ok: false, error: 'Lock unavailable' });
  assert.equal(storage.getItem(SAVE_KEY), null);
  locks.request = (_name, _options, callback) => Promise.resolve(callback());
  assert.deepEqual(await store.save(campaign(2)), { ok: true });
});
