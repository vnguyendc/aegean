import './style.css';
import { BUILDINGS, RESOURCE_KEYS, PRICES, createGame, placeBuilding, demolish, advance, trade, getObjective, claimObjective, getRates, validateSave } from './simulation.js';
import { WorldRenderer } from './renderer.js';
import { icon, buildingArt } from './icons.js';

const SAVE_KEY = 'aegean-save-v1';
const names = { coins: 'Drachmae', wood: 'Timber', stone: 'Stone', grain: 'Wheat', bread: 'Bread', olives: 'Olives', oil: 'Olive oil' };
let loadWarning = false;
let state = loadGame();
let paused = false;
let speed = 1;
let tool = null;
let category = 'Civic';
let selectedId = null;
let showGrid = false;
let modal = null;
let toastTimer;
let lastTick = performance.now();
let lastHud = 0;
let lastSave = 0;

function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createGame();
    const restored = validateSave(JSON.parse(raw));
    if (restored) return restored;
    loadWarning = true;
  } catch { loadWarning = true; }
  return createGame();
}
const app = document.querySelector('#app');
app.innerHTML = `
  <header class="topbar">
    <a class="brand" href="#" aria-label="Aegean home"><span class="brand-mark">Α</span><span>AEGEAN<small>A POLIS OF YOUR OWN</small></span></a>
    <div class="resource-bar" aria-label="City resources">${RESOURCE_KEYS.map(key => `<div class="resource resource-${key}" title="${names[key]}"><span class="resource-icon">${icon(key)}</span><div><span class="resource-value" id="resource-${key}">0</span><small>${names[key]}</small></div><span class="resource-rate" id="rate-${key}"></span></div>`).join('')}</div>
    <div class="header-actions"><button class="icon-button" data-action="save" aria-label="Save progress" title="Save progress">${icon('save')}</button><button class="icon-button" data-action="help" aria-label="How to play" title="How to play">${icon('help')}</button></div>
  </header>
  <main class="game-shell">
    <canvas id="world" aria-label="Isometric island map. Select a building below, then click a land tile to build. Drag to pan and scroll to zoom." tabindex="0"></canvas>
    <div class="map-vignette"></div>
    <div class="island-label"><span class="eyebrow">THE CYCLADES · A NEW BEGINNING</span><h1>Kallipolis <span>Καλλίπολις</span></h1><span class="island-subtitle">Your corner of the Aegean.</span></div>
    <aside class="left-rail">
      <section class="objective-panel paper" aria-label="Current objective"><div class="panel-heading"><span class="eyebrow">YOUR ODYSSEY</span><span id="chapter" class="chapter">CHAPTER I</span></div><div class="objective-emblem">${icon('laurel')}</div><h2 id="objective-title">A place to call home</h2><p id="objective-description"></p><div id="objective-requirements"></div><div class="objective-reward"><span>Chapter reward</span><strong id="objective-reward"></strong></div><button id="claim-objective" class="primary-button" data-action="claim" disabled>Establish your settlement ${icon('arrow')}</button><div id="chapter-dots" class="chapter-dots"></div></section>
      <section class="advisor-panel paper" id="inspector"><div class="advisor-avatar">${icon('temple')}</div><div><span class="eyebrow">THE ARCHON'S ADVICE</span><p>Every great polis begins with a few good homes. Let’s give our people a place to belong.</p></div></section>
    </aside>
    <aside class="right-rail">
      <section class="city-panel paper"><div class="city-heading"><span class="city-badge">${icon('temple')}</span><div><h2>Your settlement</h2><span id="city-rank">A humble beginning</span></div></div><div class="city-stats"><div>${icon('people')}<span>Citizens</span><strong id="population">24</strong></div><div>${icon('happy')}<span>Happiness</span><strong id="happiness">80%</strong></div></div><div class="happiness-track"><i id="happiness-fill"></i></div><div class="population-note" id="population-note">Room for your people to grow.</div><button class="trade-button" data-action="trade">${icon('trade')} Visit the harbor ${icon('arrow')}</button></section>
      <div class="time-panel paper"><div class="season">${icon('sun')}<div><span id="day-label">Day 1</span><small>Summer · The founding era</small></div></div><div class="time-controls"><button data-action="pause" aria-label="Pause simulation" title="Pause / resume (Space)">${icon('pause')}</button><button data-action="speed" aria-label="Change simulation speed" title="Change simulation speed"><span id="speed-label">1×</span>${icon('speed')}</button><span id="running-label">Time flows</span></div></div>
    </aside>
    <div class="sea-label">A E G E A N &nbsp; S E A</div>
    <div class="map-tools paper"><button class="icon-button" data-action="zoom-in" aria-label="Zoom in" title="Zoom in">${icon('plus')}</button><button class="icon-button" data-action="zoom-out" aria-label="Zoom out" title="Zoom out">${icon('minus')}</button><span></span><button class="icon-button" data-action="grid" aria-label="Toggle building grid" aria-pressed="false" title="Building grid (G)">${icon('grid')}</button><button class="icon-button" data-action="reset-camera" aria-label="Center island" title="Center island (Home)">${icon('compass')}</button></div>
    <div class="minimap-wrap paper"><div class="minimap-header"><span class="eyebrow">KALLIPOLIS</span><span>N ↑</span></div><canvas id="minimap" width="212" height="118" aria-label="Island overview"></canvas><div class="minimap-footer"><span class="status-dot"></span> Your island <span>24 × 24</span></div></div>
    <div class="placement-hint" id="placement-hint" hidden></div>
    <section class="build-dock paper" aria-label="Construction menu"><div class="dock-header"><div class="build-tabs" role="tablist" aria-label="Building categories"><button role="tab" aria-selected="true" data-category="Civic">${icon('house')} Settlement</button><button role="tab" aria-selected="false" data-category="Production">${icon('grain')} Production</button><button role="tab" aria-selected="false" data-category="Culture">${icon('laurel')} Culture</button></div><button class="demolish-button" data-action="demolish" title="Demolish a building for a 50% refund">${icon('demolish')} Demolish</button><span class="dock-label">BUILD YOUR LEGACY</span></div><div id="building-cards" class="building-cards"></div></section>
    <footer class="game-footer"><span><span class="status-dot"></span> <span id="save-status">Progress saved on this device</span></span><span>Drag to explore <i>·</i> Scroll to zoom <i>·</i> Esc to deselect</span><span>AEGEAN <i>·</i> CHAPTERS OF ANTIQUITY</span></footer>
    <div id="toast" class="toast" role="status" aria-live="polite" hidden></div>
    <div id="modal-root"></div>
  </main>`;

const canvas = document.querySelector('#world');
const renderer = new WorldRenderer(canvas, {
  getState: () => ({ ...state, selectedId }),
  onTileClick(x, y) {
    if (modal) return;
    const building = state.buildings.find(b => b.x === x && b.y === y);
    if (tool === 'demolish') {
      if (!building) return notify('Choose an existing building to demolish.');
      const result = demolish(state, building.id);
      notify(result.message, !result.ok);
      if (result.ok) { selectedId = null; saveGame(false); refreshHud(); }
      return;
    }
    if (tool) {
      const result = placeBuilding(state, tool, x, y);
      notify(result.message || (result.ok ? `${BUILDINGS[tool].name} built.` : 'Cannot build here.'), !result.ok);
      if (result.ok) { saveGame(false); refreshHud(); }
    } else {
      selectedId = building?.id || null;
      updateInspector();
    }
  }
});
new ResizeObserver(() => renderer.resize()).observe(canvas);
if (import.meta.env.DEV) window.__aegean = { getState: () => ({ ...state, paused, speed }), renderer };

function costsHtml(cost = {}) {
  return Object.entries(cost).filter(([, v]) => v > 0).map(([key, value]) => `<span class="cost cost-${key}">${icon(key)} ${Math.floor(value)}</span>`).join('');
}
function renderCards() {
  const entries = Object.entries(BUILDINGS).filter(([type, def]) => type !== 'harbor' && def.category === category);
  document.querySelector('#building-cards').innerHTML = entries.map(([type, def]) => `<button class="building-card ${tool === type ? 'selected' : ''}" data-build="${type}" aria-pressed="${tool === type}" title="${def.description}"><div class="building-art">${buildingArt(type)}</div><div class="building-card-copy"><strong>${def.name}</strong><span class="building-costs">${costsHtml(def.cost)}</span></div><span class="build-plus">+</span></button>`).join('');
}
function selectTool(type) {
  tool = type === tool ? null : type;
  selectedId = null;
  renderer.setTool(tool);
  canvas.classList.toggle('building-mode', !!tool);
  document.querySelector('[data-action="demolish"]').classList.toggle('active', tool === 'demolish');
  const hint = document.querySelector('#placement-hint');
  hint.hidden = !tool;
  if (tool) hint.innerHTML = `${icon(tool === 'demolish' ? 'demolish' : 'plus')} ${tool === 'demolish' ? 'Click a building to demolish · 50% refund' : `Place ${BUILDINGS[tool].name} on the island`} <kbd>ESC</kbd> to cancel`;
  renderCards();
  updateInspector();
}
function updateInspector() {
  const inspector = document.querySelector('#inspector');
  const selected = state.buildings.find(b => b.id === selectedId);
  const type = tool === 'demolish' ? null : (tool || selected?.type);
  if (type) {
    const def = BUILDINGS[type];
    inspector.innerHTML = `<div class="inspector-content"><div class="inspector-title"><span class="eyebrow">${selected ? 'YOUR BUILDING' : 'READY TO BUILD'}</span><span>${icon(type)}</span></div><h3>${def.name}</h3><p>${def.description}</p><div class="production-flow">${Object.keys(def.inputs || {}).length ? costsHtml(def.inputs) + icon('arrow') : ''}${Object.keys(def.outputs || {}).length ? costsHtml(def.outputs) + '<small>/ cycle</small>' : (def.population ? `${icon('people')} Room for ${def.population} citizens` : type === 'road' ? 'Connect the places your people call home.' : 'A gathering place for your citizens.')}</div>${!selected ? `<div class="inspector-cost">${costsHtml(def.cost)}</div>` : `<span class="inspector-location">Island tile ${selected.x + 1}, ${selected.y + 1}</span>`}</div>`;
  } else if (tool === 'demolish') {
    inspector.innerHTML = `<div class="advisor-avatar">${icon('demolish')}</div><div><span class="eyebrow">MAKE ROOM FOR CHANGE</span><p>Click a building to remove it and recover half its construction cost. Your founding harbor is protected.</p></div>`;
  } else {
    const tips = ['Build one more home to welcome new citizens. Your woodcutter and wheat farm already supply the essentials.', 'From field to table: wheat farms grow grain, and bakeries turn it into bread. Each production cycle takes 8 seconds.', 'Plant olive groves, then build an olive press. The harbor will buy your surplus and supply what you need.', 'A temple is the heart of a great polis. Keep bread in your stores and leave room for new citizens.'];
    inspector.innerHTML = `<div class="advisor-avatar">${icon('temple')}</div><div><span class="eyebrow">THE ARCHON'S ADVICE</span><p>${tips[Math.min(state.objectiveIndex, 3)]}</p></div>`;
  }
}
function refreshHud() {
  const rates = getRates(state);
  for (const key of RESOURCE_KEYS) {
    document.querySelector(`#resource-${key}`).textContent = Math.floor(state.resources[key]).toLocaleString();
    const rate = rates[key] || 0;
    const el = document.querySelector(`#rate-${key}`);
    el.textContent = rate ? `${rate > 0 ? '+' : ''}${Number(rate.toFixed(1))}` : '—';
    el.classList.toggle('negative', rate < 0);
    el.parentElement.title = `${names[key]}: ${Math.floor(state.resources[key])}. ${rate > 0 ? '+' : ''}${Number(rate.toFixed(1))} per production cycle at current supply.`;
  }
  document.querySelector('#population').textContent = state.population;
  document.querySelector('#happiness').textContent = `${Math.round(state.happiness)}%`;
  document.querySelector('#happiness-fill').style.width = `${state.happiness}%`;
  const capacity = state.buildings.reduce((total, b) => total + (BUILDINGS[b.type].population || 0), 0);
  document.querySelector('#population-note').textContent = `${state.population} of ${capacity} housing spaces filled · ${state.buildings.filter(b => b.type !== 'road').length} buildings`;
  document.querySelector('#city-rank').textContent = state.population >= 60 ? 'A flourishing polis' : state.population >= 36 ? 'A growing community' : 'A humble beginning';
  document.querySelector('#day-label').textContent = `Day ${state.day}`;
  const objective = getObjective(state);
  const won = !objective || state.objectiveIndex >= 4;
  document.querySelector('#chapter').textContent = won ? 'LEGACY FOUNDED' : `CHAPTER ${['I', 'II', 'III', 'IV'][state.objectiveIndex]}`;
  document.querySelector('#objective-title').textContent = won ? 'A legacy in the making' : objective.title;
  document.querySelector('#objective-description').textContent = won ? 'Your polis has found its place in the Aegean. Keep building, trading, and making this island your own.' : objective.description;
  document.querySelector('#objective-requirements').innerHTML = won ? `<div class="victory-message">${icon('laurel')} All four chapters complete</div>` : objective.requirements.map(req => `<div class="requirement ${req.complete ? 'complete' : ''}"><span class="requirement-check">${req.complete ? icon('check') : ''}</span><span>${req.label}</span><strong>${Math.min(req.current, req.target)}<span> / ${req.target}</span></strong></div>`).join('');
  document.querySelector('#objective-reward').innerHTML = won ? 'An enduring legacy' : (typeof objective.reward === 'number' ? `${icon('coins')} ${objective.reward}` : costsHtml(objective.reward));
  const claim = document.querySelector('#claim-objective');
  claim.disabled = won || !objective.complete;
  claim.innerHTML = won ? `${icon('check')} Your story continues` : objective.complete ? `Complete chapter ${icon('arrow')}` : `Chapter in progress <span>${objective.requirements.filter(r => r.complete).length}/${objective.requirements.length}</span>`;
  document.querySelector('#chapter-dots').innerHTML = [0,1,2,3].map(i => `<span class="${i < state.objectiveIndex ? 'done' : i === state.objectiveIndex ? 'current' : ''}"></span>`).join('');
  for (const card of document.querySelectorAll('[data-build]')) {
    const def = BUILDINGS[card.dataset.build];
    const affordable = Object.entries(def.cost).every(([r, amount]) => state.resources[r] >= amount);
    card.classList.toggle('unaffordable', !affordable);
  }
  updateInspector();
  renderer.drawMinimap(document.querySelector('#minimap'));
  if (modal === 'trade') updateTradeResources();
}
function saveGame(showToast = true) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    document.querySelector('#save-status').textContent = 'All progress saved';
    if (showToast) notify('Your polis is saved on this device.');
    return true;
  } catch {
    document.querySelector('#save-status').textContent = 'Saving unavailable in this browser';
    if (showToast) notify('Your browser could not save progress. Check its storage settings.', true);
    return false;
  }
}
function notify(message, error = false) {
  const toast = document.querySelector('#toast');
  toast.innerHTML = `${icon(error ? 'help' : 'check')}<span></span>`;
  toast.querySelector('span').textContent = message;
  toast.classList.toggle('error', error);
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 3800);
}
let modalFocus;
function closeModal() {
  modal = null;
  document.querySelector('#modal-root').innerHTML = '';
  lastTick = performance.now();
  modalFocus?.focus();
}
function openModal(kind) {
  modalFocus = document.activeElement;
  modal = kind;
  const heading = kind === 'trade' ? 'The harbor market' : kind === 'restart' ? 'A new beginning' : 'Build a polis. Leave a legacy.';
  const content = kind === 'trade' ? `<p class="modal-intro">Merchant ships bring opportunity to Kallipolis. Buy supplies or sell your surplus. Every exchange trades <strong>10 units</strong>.</p><div class="trade-treasury">${icon('coins')} Your treasury <strong id="trade-coins"></strong></div><div class="trade-table"><div class="trade-table-heading"><span>RESOURCE</span><span>IN STORAGE</span><span>BUY 10</span><span>SELL 10</span></div>${RESOURCE_KEYS.filter(r => r !== 'coins').map(r => `<div class="trade-row"><span>${icon(r)} ${names[r]}</span><strong data-stock="${r}"></strong><button data-trade="buy" data-resource="${r}">${icon('coins')} ${priceFor(r,'buy') * 10}<span>Buy</span></button><button data-trade="sell" data-resource="${r}">${icon('coins')} ${priceFor(r,'sell') * 10}<span>Sell</span></button></div>`).join('')}</div><p class="modal-footnote">The island’s clock rests while you visit the market.</p>` : kind === 'restart' ? `<p class="modal-intro">Starting a new settlement replaces your saved island on this device.</p><button class="primary-button" data-action="confirm-restart">Start a new island ${icon('arrow')}</button>` : `<p class="modal-intro">Welcome to <em>Aegean</em>, an island city builder inspired by the world of ancient Greece. Guide a small settlement into a thriving polis, one thoughtful decision at a time.</p><div class="help-steps"><div><span>01</span><section><h3>Lay the foundations</h3><p>Choose a building from the lower menu, then click an empty land tile. Drag the map to explore. Roads are decorative; production does not require road connections.</p></section></div><div><span>02</span><section><h3>Keep your people supplied</h3><p>Farms grow wheat. Bakeries turn wheat into bread. Olive groves supply presses with olives for oil. Buildings produce every 8 seconds, when their inputs are available. Citizens eat bread, or wheat when bread runs out.</p></section></div><div><span>03</span><section><h3>Grow, trade, and flourish</h3><p>Homes make room for more citizens. Food and happiness encourage growth; citizens contribute taxes. Trade at the harbor and complete four chapters to establish your legacy.</p></section></div></div><div class="keyboard-guide"><span><kbd>Space</kbd> Pause</span><span><kbd>Esc</kbd> Deselect / close</span><span><kbd>G</kbd> Grid</span><span><kbd>Home</kbd> Center island</span><span><kbd>1–4</kbd> Quick build</span></div><div class="help-bottom"><span>Autosaves every 15 seconds and after building or trading.</span><button class="text-button" data-action="restart">New island</button></div>`;
  document.querySelector('#modal-root').innerHTML = `<div class="modal-backdrop"><section class="modal paper" role="dialog" aria-modal="true" aria-labelledby="modal-heading"><button class="modal-close icon-button" data-action="close-modal" aria-label="Close dialog">${icon('close')}</button><span class="eyebrow">${kind === 'trade' ? 'COMMERCE & CONNECTION' : 'WELCOME TO KALLIPOLIS'}</span><h2 id="modal-heading">${heading}</h2>${content}</section></div>`;
  if (kind === 'trade') updateTradeResources();
  document.querySelector('[data-action="close-modal"]').focus();
}
function priceFor(resource, direction) {
  const price = PRICES[resource];
  return typeof price === 'number' ? (direction === 'sell' ? Math.floor(price * 0.6) : price) : price[direction];
}
function updateTradeResources() {
  document.querySelector('#trade-coins').textContent = `${Math.floor(state.resources.coins).toLocaleString()} drachmae`;
  document.querySelectorAll('[data-stock]').forEach(el => { el.textContent = Math.floor(state.resources[el.dataset.stock]); });
}
function togglePause() {
  paused = !paused;
  const button = document.querySelector('[data-action="pause"]');
  button.innerHTML = icon(paused ? 'play' : 'pause');
  button.setAttribute('aria-label', paused ? 'Resume simulation' : 'Pause simulation');
  document.querySelector('#running-label').textContent = paused ? 'Paused' : 'Time flows';
  lastTick = performance.now();
}
function setCategory(value) {
  category = value;
  document.querySelectorAll('[data-category]').forEach(el => el.setAttribute('aria-selected', el.dataset.category === value));
  renderCards();
}
app.addEventListener('click', event => {
  const button = event.target.closest('button, .brand');
  if (!button) return;
  if (button.matches('.brand')) { event.preventDefault(); renderer.resetCamera(); return; }
  if (button.dataset.category) return setCategory(button.dataset.category);
  if (button.dataset.build) return selectTool(button.dataset.build);
  if (button.dataset.trade) {
    const result = trade(state, button.dataset.resource, button.dataset.trade, 10);
    notify(result.message, !result.ok);
    if (result.ok) { saveGame(false); refreshHud(); }
    return;
  }
  switch (button.dataset.action) {
    case 'save': saveGame(); break;
    case 'help': openModal('help'); break;
    case 'trade': openModal('trade'); break;
    case 'close-modal': closeModal(); break;
    case 'pause': togglePause(); break;
    case 'speed': speed = speed === 1 ? 2 : speed === 2 ? 4 : 1; document.querySelector('#speed-label').textContent = `${speed}×`; break;
    case 'grid': showGrid = !showGrid; renderer.setGrid(showGrid); button.setAttribute('aria-pressed', showGrid); break;
    case 'zoom-in': renderer.zoomBy(1.15); break;
    case 'zoom-out': renderer.zoomBy(1 / 1.15); break;
    case 'reset-camera': renderer.resetCamera(); break;
    case 'demolish': selectTool('demolish'); break;
    case 'claim': {
      const result = claimObjective(state);
      notify(result.message, !result.ok);
      if (result.ok) { saveGame(false); refreshHud(); }
      break;
    }
    case 'restart': openModal('restart'); break;
    case 'confirm-restart': state = createGame(); paused = false; speed = 1; document.querySelector('#speed-label').textContent = '1×'; document.querySelector('[data-action="pause"]').innerHTML = icon('pause'); document.querySelector('[data-action="pause"]').setAttribute('aria-label','Pause simulation'); document.querySelector('#running-label').textContent = 'Time flows'; selectTool(null); setCategory('Civic'); renderer.resetCamera(); saveGame(false); closeModal(); refreshHud(); notify('A new chapter begins. Welcome to Kallipolis.'); break;
  }
});
document.addEventListener('keydown', event => {
  if (event.target.matches('input, textarea, select')) return;
  if (event.key === 'Escape') { if (modal) closeModal(); else selectTool(null); return; }
  if (modal) {
    if (event.key === 'Tab') {
      const elements = [...document.querySelectorAll('.modal button:not([disabled]), .modal a')];
      const first = elements[0], last = elements.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
    return;
  }
  if (event.code === 'Space' && !event.target.closest('button')) { event.preventDefault(); togglePause(); }
  if (event.key.toLowerCase() === 'g') document.querySelector('[data-action="grid"]').click();
  if (event.key === 'Home') { event.preventDefault(); renderer.resetCamera(); }
  const shortcuts = { '1': 'house', '2': 'road', '3': 'lumber', '4': 'farm' };
  if (shortcuts[event.key]) { setCategory(BUILDINGS[shortcuts[event.key]].category); selectTool(shortcuts[event.key]); }
});
window.addEventListener('beforeunload', () => saveGame(false));
document.addEventListener('visibilitychange', () => { lastTick = performance.now(); if (document.hidden) saveGame(false); });
function frame(now) {
  const dt = Math.min((now - lastTick) / 1000, 0.25);
  lastTick = now;
  if (!paused && !modal && !document.hidden) advance(state, dt * speed);
  renderer.render(now);
  if (now - lastHud > 500) { refreshHud(); lastHud = now; }
  if (now - lastSave > 15000) { saveGame(false); lastSave = now; }
  requestAnimationFrame(frame);
}
renderCards();
refreshHud();
saveGame(false);
requestAnimationFrame(frame);
if (loadWarning) notify('The saved island could not be loaded. A fresh island is ready.', true);
