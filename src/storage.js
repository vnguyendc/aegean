export const SAVE_KEY = 'aegean-save-v3';
export const PREVIOUS_SAVE_KEY = 'aegean-save-v2';
export const LEGACY_SAVE_KEY = 'aegean-save-v1';

export function createSaveStore({ storage, locks = globalThis.navigator?.locks } = {}) {
  let expectedRaw;
  let loaded = false;
  let conflict = false;
  let loadError = '';
  let generation = 0;
  let pending = Promise.resolve();
  const getStorage = () => storage ?? globalThis.localStorage;
  const errorMessage = error => error?.message || 'Progress could not be saved on this device.';

  function load() {
    generation++;
    loaded = false;
    conflict = false;
    loadError = '';
    let legacy = false;
    try {
      const source = getStorage();
      expectedRaw = source.getItem(SAVE_KEY);
      loaded = true;
      let raw = expectedRaw;
      if (raw === null) {
        raw = source.getItem(PREVIOUS_SAVE_KEY);
        if (raw !== null) legacy = 'v2';
        else {
          raw = source.getItem(LEGACY_SAVE_KEY);
          if (raw !== null) legacy = 'v1';
        }
      }
      return { state: raw === null ? null : JSON.parse(raw), legacy };
    } catch (error) {
      loadError = errorMessage(error);
      return { state: null, legacy, error: loadError };
    }
  }

  function enqueue(state, replace) {
    let raw;
    try {
      raw = JSON.stringify(state);
      if (raw === undefined) throw new Error('Progress is not serializable.');
    } catch (error) {
      return Promise.resolve({ ok: false, error: errorMessage(error) });
    }
    const requestedGeneration = generation;
    const write = () => {
      if (requestedGeneration !== generation) return { ok: false, cancelled: true };
      if (!loaded) return { ok: false, error: loadError || 'Load your progress before saving.' };
      if (conflict) return { ok: false, conflict: true };
      if (loadError && !replace) return { ok: false, error: loadError };
      try {
        const source = getStorage();
        if (source.getItem(SAVE_KEY) !== expectedRaw) {
          conflict = true;
          return { ok: false, conflict: true };
        }
        source.setItem(SAVE_KEY, raw);
        expectedRaw = raw;
        loadError = '';
        return { ok: true };
      } catch (error) {
        return { ok: false, error: errorMessage(error) };
      }
    };
    const operation = pending.then(async () => {
      try {
        return locks?.request ? await locks.request(SAVE_KEY, { mode: 'exclusive' }, write) : write();
      } catch (error) {
        return { ok: false, error: errorMessage(error) };
      }
    });
    pending = operation;
    return operation;
  }

  return {
    load,
    save: state => enqueue(state, false),
    // Only call from an explicit New Campaign action; stale tabs still cannot overwrite.
    replace: state => enqueue(state, true),
    hasConflict: () => conflict,
  };
}
