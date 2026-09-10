import './style.css';
import './campaign.css';
import './economy.css';
import { BUILDINGS, RULERS, DIFFICULTIES, WORLD_SIZES, createGame, validateSave, getActiveIsland, getEmpireStats, setActiveIsland, getBuildingCost, getBuildingAvailability, placeBuilding, demolish, advance, trade, getObjective, claimObjective, colonize, diplomacy, acquireIsland, continueGame, getPopulationCapacity, upgradeHouse, researchTechnology, choosePatron, advanceReligion, getLocalResources, getEconomyReport, getBuildingAt, getBuildingFootprint, getPlacementStatus, getPlanningOverlay, buildShip, createTradeRoute, updateTradeRoute, toggleTradeRoute, toggleBuilding } from './simulation.js';
import { dashboardHTML, shippingHTML, planningInspectorHTML, specializationHTML } from './economy-ui.js';
import { progressionHTML, houseUpgradeHTML } from './progression-ui.js';
import { WorldRenderer } from './renderer.js';
import { icon, buildingArt, rulerPortrait } from './icons.js';
import { createSaveStore, SAVE_KEY } from './storage.js';
import { resourceNames, escapeHTML as e, fmt, costHTML, biomeName, setupHTML, worldHTML, councilHTML, economyHTML, helpHTML } from './campaign-ui.js';

const store = createSaveStore();
const loaded = store.load();
const restored = validateSave(loaded.state);
let state = restored || createGame();
let campaignStarted = !!restored;
let replacingCampaign = false;
let paused = false, speed = 1, tool = null, category = 'Civic', selectedId = null, grid = false;
let modal = null, modalFocus = null, selectedWorldId = state.activeIslandId;
let toastTimer, lastTick = performance.now(), lastHud = 0, lastSave = performance.now();
let progressTab = 'citizens';
let economyTab = 'goods', economyIslandId = state.activeIslandId, routeEditorId = null, shipPortId = null, colonySourceId = state.islands.find(i=>i.owner==='player').id, coverage = false;
let conflictShown = false, lastStructureCount = 0, victoryShown = false;
let viewCosts = {}, viewAvailability = {}, viewCoverage = null, viewStatuses = [];
const primaryResources = ['coins','wood','stone','grain','bread','oil','knowledge'];
const setupOptions = {ruler:'pericles',difficulty:'normal',size:'medium',seed:Date.now() % 1000000};

const app = document.querySelector('#app');
app.innerHTML = `<header class="topbar"><button class="brand" data-action="world" aria-label="Open archipelago"><span class="brand-mark">Α</span><span>AEGEAN<small>THE AGE OF CITY-STATES</small></span></button><div class="resource-bar" aria-label="Island goods and empire treasury">${primaryResources.map(key=>`<div class="resource resource-${key}" title="${resourceNames[key]}"><span class="resource-icon">${icon(key)}</span><div><span class="resource-value" id="resource-${key}">0</span><small>${resourceNames[key]}</small></div><span class="resource-rate" id="rate-${key}"></span></div>`).join('')}</div><div class="header-actions"><button class="icon-button" data-action="stock" aria-label="Local warehouses" title="This island’s stores">${icon('pottery')}</button><button class="icon-button" data-action="save" aria-label="Save progress" title="Save progress">${icon('save')}</button><button class="icon-button" data-action="help" aria-label="How to play" title="How to play">${icon('help')}</button></div></header>
<main class="game-shell"><canvas id="world" tabindex="0" aria-label="Isometric island map. Select a building and click land to construct. Drag to pan, scroll to zoom."></canvas><div class="map-vignette"></div><div class="island-label"><span class="eyebrow" id="island-region"></span><h1 id="island-name"></h1><div class="island-context"><span id="island-biome"></span><button data-action="world">Change island ${icon('arrow')}</button></div></div>
<nav class="strategy-nav" aria-label="Empire management"><button data-action="world">${icon('compass')} Archipelago <span id="owned-count">1 / 7</span></button><button data-action="progression">${icon('research')} Civilization</button><button data-action="economy">${icon('dashboard')} Economy</button><button data-action="logistics">${icon('ship')} Shipping</button></nav>
<aside class="left-rail"><section class="objective-panel paper" aria-label="Campaign objectives"><div class="panel-heading"><span class="eyebrow">YOUR LEGACY</span><span id="chapter" class="chapter"></span></div><div class="objective-emblem">${icon('laurel')}</div><h2 id="objective-title"></h2><p id="objective-description"></p><div id="objective-requirements"></div><div class="objective-reward"><span>Chapter reward</span><strong id="objective-reward"></strong></div><button id="claim-objective" class="primary-button" data-action="claim" disabled></button><div id="chapter-dots" class="chapter-dots"></div></section><section class="advisor-panel paper" id="inspector"></section></aside>
<aside class="right-rail"><section class="ruler-panel paper"><button class="ruler-overview" data-action="ruler"><span id="ruler-avatar"></span><span><small>YOUR RULER</small><strong id="ruler-name"></strong><em id="ruler-title"></em></span>${icon('help')}</button></section><section class="city-panel paper"><div class="city-heading"><span class="city-badge">${icon('temple')}</span><div><h2 id="city-heading">Your settlement</h2><span id="city-rank"></span></div></div><div class="city-stats"><div>${icon('people')}<span>Local citizens</span><strong id="population"></strong></div><div>${icon('happy')}<span>Happiness</span><strong id="happiness"></strong></div><div>${icon('flag')}<span>Empire citizens</span><strong id="empire-population"></strong></div></div><div class="happiness-track"><i id="happiness-fill"></i></div><div class="population-note" id="population-note"></div><button class="workforce-summary" data-action="economy">${icon('workforce')}<span id="workforce-summary">Local workforce</span>${icon('arrow')}</button><button class="trade-button" data-action="trade">${icon('trade')} Visit the harbor ${icon('arrow')}</button></section><section class="time-panel paper"><div class="season">${icon('sun')}<div><span id="day-label">Day 1</span><small id="difficulty-label"></small></div></div><div class="time-controls"><button data-action="pause" aria-label="Pause simulation" title="Pause / resume">${icon('pause')}</button><button data-action="speed" aria-label="Change simulation speed" title="Change simulation speed"><span id="speed-label">1×</span>${icon('speed')}</button><span id="running-label">Time flows</span></div></section><button class="chronicle-button paper" data-action="chronicle">${icon('laurel')}<span id="latest-event">Your legacy begins.</span>${icon('arrow')}</button></aside>
<div class="foreign-island-banner" id="foreign-banner" hidden></div><div class="sea-label">A E G E A N &nbsp; S E A</div><div class="coverage-legend paper" id="coverage-legend" hidden><strong>ROADS & SERVICES</strong><span><i class="connected-road"></i> Connected streets</span><span><i class="service-area"></i> Service coverage</span><span><i class="disconnected-building"></i> No road access</span></div><div class="map-tools paper"><button class="icon-button" data-action="zoom-in" aria-label="Zoom in">${icon('plus')}</button><button class="icon-button" data-action="zoom-out" aria-label="Zoom out">${icon('minus')}</button><span></span><button class="icon-button" data-action="grid" aria-label="Toggle building grid" aria-pressed="false">${icon('grid')}</button><button class="icon-button" data-action="coverage" aria-label="Toggle road and service coverage" aria-pressed="false" title="Road & service coverage">${icon('route')}</button><button class="icon-button" data-action="reset-camera" aria-label="Center island">${icon('compass')}</button></div><div class="minimap-wrap paper"><div class="minimap-header"><span class="eyebrow" id="minimap-name"></span><span>N ↑</span></div><canvas id="minimap" width="212" height="118" aria-label="Island overview"></canvas><div class="minimap-footer"><span class="status-dot"></span><span id="minimap-owner"></span><span id="minimap-size"></span></div></div><div class="placement-hint" id="placement-hint" hidden></div>
<section class="build-dock paper" aria-label="Construction menu"><div class="dock-header"><div class="build-tabs" role="tablist" aria-label="Building categories">${[['Civic','house','Settlement'],['Production','grain','Production'],['Culture','laurel','Culture'],['Military','shield','Maritime & military']].map(([id,img,label])=>`<button role="tab" aria-selected="${id==='Civic'}" data-category="${id}">${icon(img)} ${label}</button>`).join('')}</div><button class="demolish-button" data-action="demolish">${icon('demolish')} Demolish</button><span class="dock-label" id="dock-count"></span></div><div id="building-cards" class="building-cards"></div></section><footer class="game-footer"><span><span class="status-dot"></span><span id="save-status">Campaign ready</span></span><span>Drag to explore <i>·</i> Scroll to zoom <i>·</i> <kbd>M</kbd> World map</span><span>AEGEAN <i>·</i> THE LIVING ECONOMY</span></footer></main><div id="toast" class="toast" role="status" aria-live="polite" hidden></div><dialog id="game-dialog" aria-labelledby="dialog-title"></dialog>`;

const canvas = document.querySelector('#world');
const dialog = document.querySelector('#game-dialog');
const renderer = new WorldRenderer(canvas, {getState:()=>{
 const island = getActiveIsland(state);
 return {...island, island, mapSize:island.size, resources:getLocalResources(state,island), selectedId,
 buildingCosts:viewCosts, availability:viewAvailability, coverage:viewCoverage, statuses:viewStatuses, voyages:state.ships, simulationTime:state.tick, placementStatus:(type,x,y)=>getPlacementStatus(state,type,x,y,island)};
},onTileClick(x,y){
 if(modal || !campaignStarted || store.hasConflict()) return;
 const island=getActiveIsland(state), building=getBuildingAt(island,x,y);
 if(tool==='demolish') { if(!building)return notify('Choose an existing building to demolish.'); return applyResult(demolish(state,building.id)); }
 if(tool) return applyResult(placeBuilding(state,tool,x,y));
 selectedId=building?.id??null; updateInspector();
}});
new ResizeObserver(()=>renderer.resize()).observe(canvas);
if(import.meta.env.DEV)window.__aegean={getState:()=>({...state,paused,speed}),renderer};

function preserveFocus(render) {
 const active=document.activeElement;
 const keys=['toggleBuilding','locateBuilding','toggleRoute','editRoute','economyTab','build','worldIsland','progressTab','research','patron','upgradeHouse','inspectHouse','trade','diplomacy','action'];
 const key=keys.find(k=>active?.dataset[k]);
 const value=key?active.dataset[key]:null;
 const resource=active?.dataset.resource, rival=active?.dataset.rival, selectedIsland=active?.dataset.island;
 const scope=active?.closest('#inspector')||(dialog.contains(active)?dialog:document);
 render();
 if(!key || active?.isConnected)return;
 const candidates=[...scope.querySelectorAll('button')];
 const target=candidates.find(el=>el.dataset[key]===value&&(!resource||el.dataset.resource===resource)&&(!rival||el.dataset.rival===rival)&&(!selectedIsland||el.dataset.island===selectedIsland));
 if(target&&!target.disabled)target.focus({preventScroll:true});
 else if(scope.id==='inspector')scope.querySelector('button:not([disabled])')?.focus({preventScroll:true});
 else if(dialog.open)dialog.querySelector('[data-progress-tab][aria-pressed="true"],button:not([disabled]):not([hidden])')?.focus({preventScroll:true});
}
function renderCards(){
 preserveFocus(()=>{
 const cards=Object.entries(BUILDINGS).filter(([type,def])=>type!=='harbor'&&def.category===category);
 document.querySelector('#dock-count').textContent=`${cards.length} BUILDINGS`;
 document.querySelector('#building-cards').innerHTML=cards.map(([type,def])=>{
 const availability=getBuildingAvailability(state,type,getActiveIsland(state));
 return `<button class="building-card ${tool===type?'selected':''} ${!availability.available?'locked':''}" data-build="${type}" aria-pressed="${tool===type}" title="${e(availability.available?def.description:availability.reason)}"><div class="building-art">${buildingArt(type)}</div><div class="building-card-copy"><strong>${e(def.name)}</strong><span class="building-costs">${costHTML(getBuildingCost(state,type))}</span>${!availability.available?`<small class="building-lock">${e(availability.reason)}</small>`:''}</div><span class="build-plus">${availability.available?'+':icon('shield')}</span></button>`;
 }).join('');
 });
}
function selectTool(type){
 tool=tool===type?null:type;selectedId=null;renderer.setTool(tool);
 document.querySelector('[data-action=demolish]').classList.toggle('active',tool==='demolish');
 const hint=document.querySelector('#placement-hint');hint.hidden=!tool;
 if(tool)hint.innerHTML=`${icon(tool==='demolish'?'demolish':'plus')} ${tool==='demolish'?'Click a building to demolish · 50% refund':`Place ${e(BUILDINGS[tool].name)}`} <kbd>ESC</kbd> to cancel`;
 renderCards();updateInspector();
}
function setCategory(value){category=value;document.querySelectorAll('[data-category]').forEach(el=>el.setAttribute('aria-selected',el.dataset.category===value));renderCards();}
function updateInspector(){
 preserveFocus(()=>{
 const island=getActiveIsland(state);const selected=island.buildings.find(b=>b.id===selectedId);const type=tool==='demolish'?null:tool||selected?.type;const panel=document.querySelector('#inspector');
 if(type){const def=BUILDINGS[type],av=getBuildingAvailability(state,type,island);panel.innerHTML=`<div class="inspector-content"><div class="inspector-title"><span class="eyebrow">${selected?'YOUR BUILDING':av.available?'READY TO BUILD':'BUILDING REQUIREMENTS'}</span>${icon(type)}</div><h3>${e(def.name)}</h3><p>${e(def.description)}</p><div class="production-flow">${Object.keys(def.inputs||{}).length?costHTML(def.inputs)+icon('arrow'):''}${Object.keys(def.outputs||{}).length?costHTML(def.outputs)+'<small>/ cycle</small>':def.population?`${icon('people')} Room for ${selected?.type==='house'?({1:12,2:18,3:24}[selected.tier||1]):def.population} citizens`:'Supports your growing polis.'}</div>${!selected?`<div class="inspector-cost">${costHTML(getBuildingCost(state,type))}</div>${!av.available?`<p class="requirement-notice">${e(av.reason)}</p>`:''}`:`<span class="inspector-location">Tile ${selected.x+1}, ${selected.y+1}</span>`}${selected?planningInspectorHTML(state,selected):`<div class="planning-facts"><span>${icon('grid')} ${getBuildingFootprint(type)} × ${getBuildingFootprint(type)} footprint</span>${def.upkeep?`<span>${icon('coins')} ${def.upkeep} upkeep / cycle</span>`:''}${def.workforce?.required?`<span>${icon('people')} ${def.workforce.required} ${['','Settler','Citizen','Aristocrat'][def.workforce.tier]} workers</span>`:''}</div>`}${selected?.type==='house'?houseUpgradeHTML(state,selected):!av.available?'<button class="text-button" data-action="open-research">View research & unlocks</button>':''}</div>`;
 }else if(tool==='demolish'){panel.innerHTML=`<div class="advisor-avatar">${icon('demolish')}</div><div><span class="eyebrow">RESHAPE YOUR CITY</span><p>Recover half a building's construction cost. Founding harbors are protected. Removing homes can reduce population.</p></div>`;
 }else{panel.innerHTML=`<div class="advisor-avatar">${icon('temple')}</div><div><span class="eyebrow">THE ARCHON'S ADVICE</span><p>${e(state.objectiveIndex<2?'Connect homes and industries to your harbor by road. Farms need room for fields; workers and food keep your settlement growing.':state.objectiveIndex<4?'Each island has different crops and deposits. Establish a colony, then use merchant routes to bring its resources home.':'Keep enough Settlers for basic industry as you promote households. Open Economy to trace shortages, staffing, and operating costs.')}</p></div>`;}
 });
}
function refreshHud(){
 const island=getActiveIsland(state),stats=getEmpireStats(state),report=getEconomyReport(state,island),resources=getLocalResources(state,island),rates={...report.net,...report.empireNet},ruler=RULERS[state.config.ruler];
 viewCoverage=getPlanningOverlay(state,island);viewStatuses=report.statuses;
 viewCosts=Object.fromEntries(Object.keys(BUILDINGS).map(type=>[type,getBuildingCost(state,type)]));
 viewAvailability=Object.fromEntries(Object.keys(BUILDINGS).map(type=>[type,getBuildingAvailability(state,type,island).available]));
 for(const key of primaryResources){document.querySelector(`#resource-${key}`).textContent=fmt(resources[key]);const rate=rates[key]||0;const el=document.querySelector(`#rate-${key}`);el.textContent=rate?`${rate>0?'+':''}${Number(rate.toFixed(1))}`:'—';el.classList.toggle('negative',rate<0);el.parentElement.title=`${resourceNames[key]}: ${fmt(resources[key])}. ${rate>0?'+':''}${Number(rate.toFixed(1))} net per production cycle ${['coins','knowledge'].includes(key)?'across your empire.':`on ${island.name}. Stored on this island.`}`;}
 document.querySelector('#island-name').textContent=island.name;
 document.querySelector('#island-region').textContent=island.owner==='player'?'YOUR DOMINION · THE AEGEAN':island.owner==='neutral'?'UNCLAIMED SHORES · THE AEGEAN':'RIVAL TERRITORY · THE AEGEAN';
 document.querySelector('#island-biome').textContent=`${biomeName(island.biome)} · ${island.size} × ${island.size}`;
 document.querySelector('#ruler-name').textContent=ruler.name;document.querySelector('#ruler-title').textContent=ruler.title;
 if(document.querySelector('#ruler-avatar').dataset.ruler!==state.config.ruler){document.querySelector('#ruler-avatar').innerHTML=rulerPortrait(state.config.ruler);document.querySelector('#ruler-avatar').dataset.ruler=state.config.ruler;}
 document.querySelector('#population').textContent=fmt(island.population);document.querySelector('#empire-population').textContent=fmt(stats.population);
 document.querySelector('#happiness').textContent=`${Math.round(island.happiness)}%`;document.querySelector('#happiness-fill').style.width=`${island.happiness}%`;
 const capacity=getPopulationCapacity(state,island);
 const workforce=report.workforce.reduce((total,item)=>({available:total.available+item.available,assigned:total.assigned+item.assigned}),{available:0,assigned:0});
 document.querySelector('#workforce-summary').textContent=`${Math.round(workforce.assigned)} / ${Math.round(workforce.available)} workers assigned`;
 document.querySelector('#population-note').textContent=`${island.population} / ${capacity} housing · ${island.buildings.filter(b=>b.type!=='road').length} structures`;
 document.querySelector('#city-heading').textContent=island.owner==='player'?'Your settlement':island.owner==='neutral'?'Unclaimed island':'Rival settlement';
 document.querySelector('#city-rank').textContent=island.population>=100?'A capital of the Aegean':island.population>=60?'A flourishing polis':island.population>=30?'A growing community':'A humble beginning';
 document.querySelector('#owned-count').textContent=`${stats.islands} / ${state.islands.length}`;
 document.querySelector('#day-label').textContent=`Day ${state.day}`;document.querySelector('#difficulty-label').textContent=`${DIFFICULTIES[state.config.difficulty].name} · ${state.islands.length} islands`;
 document.querySelector('#minimap-name').textContent=island.name;document.querySelector('#minimap-owner').textContent=island.owner==='player'?'Your island':island.owner==='neutral'?'Unclaimed':'Rival city-state';document.querySelector('#minimap-size').textContent=`${island.size} × ${island.size}`;
 const foreign=document.querySelector('#foreign-banner');foreign.hidden=island.owner==='player';if(!foreign.hidden&&foreign.dataset.owner!==island.owner){foreign.dataset.owner=island.owner;foreign.innerHTML=`${icon(island.owner==='neutral'?'compass':'shield')}<span>${island.owner==='neutral'?'Surveying unclaimed shores':'Visiting a rival city-state'}</span><button data-action="world">Open archipelago ${icon('arrow')}</button>`;}
 const objective=getObjective(state);const won=objective.done;
 document.querySelector('#chapter').textContent=won?'LEGACY FOUNDED':`CHAPTER ${['I','II','III','IV','V','VI','VII','VIII'][state.objectiveIndex]||state.objectiveIndex+1}`;
 document.querySelector('#objective-title').textContent=objective.title;document.querySelector('#objective-description').textContent=objective.description;
 document.querySelector('#objective-requirements').innerHTML=won?`<div class="victory-message">${icon('laurel')} Your empire endures.</div>`:objective.requirements.map(r=>`<div class="requirement ${r.complete?'complete':''}"><span class="requirement-check">${r.complete?icon('check'):''}</span><span>${e(r.label)}</span><strong>${fmt(Math.min(r.current,r.target))}<span> / ${fmt(r.target)}</span></strong></div>`).join('');
 document.querySelector('#objective-reward').innerHTML=won?'An enduring legacy':costHTML(objective.reward);
 const claim=document.querySelector('#claim-objective');claim.disabled=won||!objective.complete;claim.innerHTML=won?`${icon('check')} Your story continues`:objective.complete?`Complete chapter ${icon('arrow')}`:`Chapter in progress <span>${objective.requirements.filter(r=>r.complete).length}/${objective.requirements.length}</span>`;
 document.querySelector('#chapter-dots').innerHTML=Array.from({length:8},(_,i)=>`<span class="${i<state.objectiveIndex?'done':i===state.objectiveIndex?'current':''}"></span>`).join('');
 document.querySelectorAll('[data-build]').forEach(card=>{const cost=getBuildingCost(state,card.dataset.build);card.classList.toggle('unaffordable',Object.entries(cost).some(([k,v])=>resources[k]<v));});
 const structureCount=state.islands.reduce((n,i)=>n+i.buildings.length,0)+stats.population;
 if(structureCount!==lastStructureCount){lastStructureCount=structureCount;renderCards();}
 const latest=state.log?.at(-1);document.querySelector('#latest-event').textContent=latest?.message||latest?.text||(typeof latest==='string'?latest:'The sea carries new opportunities.');
 updateInspector();renderer.drawMinimap(document.querySelector('#minimap'));
}
function notify(message,error=false){if(!message)return;const toast=dialog.open?dialog.querySelector('.dialog-notice'):document.querySelector('#toast');if(!toast)return;toast.innerHTML=`${icon(error?'help':'check')}<span></span>`;toast.querySelector('span').textContent=message;toast.classList.toggle('error',error);toast.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{toast.hidden=true;},4500);}
async function saveGame(showToast=false){
 if(!campaignStarted||replacingCampaign)return false;
 const result=await store.save(state);
 if(result.cancelled)return false;
 if(result.ok){document.querySelector('#save-status').textContent='All progress saved';if(showToast)notify('Your empire is saved on this device.');return true;}
 if(result.conflict){paused=true;updateTime();document.querySelector('#save-status').textContent='A newer save exists in another tab';if(!conflictShown){conflictShown=true;openDialog('conflict');}}
 else{document.querySelector('#save-status').textContent='Saving unavailable';if(showToast)notify(result.error||'Your browser could not save this campaign.',true);}
 return false;
}
function applyResult(result,{refreshDialog=false,keepRouteDraft=true}={}){
 if(result.ok){selectedId=null;refreshHud();saveGame();if(refreshDialog&&modal)renderDialog({keepRouteDraft});}
 notify(result.message,!result.ok);
 return result;
}
function locateBuilding(id,islandId=state.activeIslandId){
 const island=state.islands.find(item=>item.id===islandId),building=island?.buildings.find(item=>item.id===id);if(!building)return;
 setActiveIsland(state,islandId);selectTool(null);selectedId=id;closeDialog();refreshHud();renderer.syncIsland();
 const point=renderer.buildingToScreen(building);renderer.camera.x+=canvas.clientWidth*.53-point.x;renderer.camera.y+=canvas.clientHeight*.43-point.y;updateInspector();saveGame();
}
function updateTime(){const button=document.querySelector('[data-action=pause]');button.innerHTML=icon(paused?'play':'pause');button.setAttribute('aria-label',paused?'Resume simulation':'Pause simulation');document.querySelector('#running-label').textContent=paused?'Paused':'Time flows';document.querySelector('#speed-label').textContent=`${speed}×`;lastTick=performance.now();}
function togglePause(){if(store.hasConflict())return;paused=!paused;updateTime();}
function dialogContent(){
 if(modal==='economy')return dashboardHTML(state,economyIslandId,economyTab);
 if(modal==='logistics')return shippingHTML(state,routeEditorId,shipPortId);
 if(modal==='progression')return progressionHTML(state,progressTab);
 if(modal==='setup')return setupHTML(setupOptions,campaignStarted);
 if(modal==='world')return worldHTML(state,selectedWorldId,specializationHTML(state.islands.find(i=>i.id===selectedWorldId)||getActiveIsland(state)),colonySourceId);
 if(modal==='council')return councilHTML(state);
 if(modal==='stock'||modal==='trade')return economyHTML(state,modal);
 if(modal==='help')return helpHTML();
 if(modal==='ruler'){const r=RULERS[state.config.ruler];return `<div class="ruler-profile">${rulerPortrait(state.config.ruler)}<span class="eyebrow">${e(r.title)}</span><h2>${e(r.name)}</h2><p>${e(r.description)}</p><div class="ruler-perk">${icon('laurel')} ${e(r.perk)}</div><p class="tiny-note">${DIFFICULTIES[state.config.difficulty].name} difficulty · ${WORLD_SIZES[state.config.size].name} islands · World seed ${state.config.seed}</p></div>`;}
 if(modal==='chronicle')return `<div class="dialog-heading"><span class="eyebrow">THE STORY OF YOUR EMPIRE</span><h2>The chronicle</h2><p>Expeditions, rival moves, and the milestones of your reign.</p></div><div class="chronicle-list">${(state.log||[]).length?[...state.log].reverse().map(entry=>`<article>${icon('laurel')}<div><small>Day ${entry.day||Math.floor((entry.tick||0)/60)+1}</small><p>${e(entry.message||entry.text||entry)}</p></div></article>`).join(''):'<p>Your story begins on these shores. Complete a chapter or send an expedition to write the next page.</p>'}</div>`;
 if(modal==='victory')return `<div class="victory-dialog">${icon('laurel')}<span class="eyebrow">A LEGACY WRITTEN ACROSS THE SEA</span><h2>Your age of greatness.</h2><p>Eight chapters. New shores. An empire worthy of remembrance. ${e(RULERS[state.config.ruler].name)} has secured a place in the history of the Aegean.</p><div class="victory-stats"><span><strong>${fmt(getEmpireStats(state).population)}</strong>citizens</span><span><strong>${getEmpireStats(state).islands}</strong>islands</span><span><strong>${state.day}</strong>days of your reign</span></div><button class="primary-button" data-action="continue">Continue your reign ${icon('arrow')}</button><button class="text-button" data-action="setup">Begin a different legacy</button></div>`;
 if(modal==='conflict')return `<div class="dialog-heading"><span class="eyebrow">YOUR PROGRESS IS PROTECTED</span><h2>This campaign changed in another tab.</h2><p>This tab is paused to protect the newer saved island. Load the latest campaign to continue.</p></div><button class="primary-button" data-action="reload-save">Load latest campaign ${icon('arrow')}</button>`;
 return '';
}
function renderDialog({keepRouteDraft=true}={}){
 const previousForm=modal==='logistics'?dialog.querySelector('#trade-route-form'):null;
 const draft=keepRouteDraft&&previousForm?.dataset.route===String(routeEditorId||'')?Object.fromEntries(new FormData(previousForm)):null;
 preserveFocus(()=>{dialog.className=`paper campaign-dialog dialog-${modal}`;dialog.innerHTML=`<button class="modal-close icon-button" data-action="close-modal" aria-label="Close dialog" ${(!campaignStarted&&modal==='setup')||modal==='conflict'?'hidden':''}>${icon('close')}</button><div class="dialog-notice" role="status" aria-live="polite" hidden></div>${dialogContent()}${campaignStarted&&!['setup','conflict','victory'].includes(modal)?'<p class="dialog-paused-note">'+icon('pause')+' Time rests while this window is open.</p>':''}`;if(draft){const form=dialog.querySelector('#trade-route-form');for(const [name,value] of Object.entries(draft)){const field=form?.elements.namedItem(name);if(field)field.value=value;}}const heading=dialog.querySelector('h2');if(heading)heading.id='dialog-title';});
}
function openDialog(kind){
 if(store.hasConflict()&&kind!=='conflict')return;
 if(!dialog.open)modalFocus=document.activeElement;
 modal=kind;if(kind==='world'){selectedWorldId=state.activeIslandId;colonySourceId=getActiveIsland(state).owner==='player'?state.activeIslandId:state.islands.find(i=>i.owner==='player').id;}
 if(kind==='economy')economyIslandId=getActiveIsland(state).owner==='player'?state.activeIslandId:state.islands.find(i=>i.owner==='player').id;
 renderDialog();if(!dialog.open)dialog.showModal();
 const focus=dialog.querySelector('button:not([hidden]),input:checked,select');focus?.focus({preventScroll:true});
}
function closeDialog(){
 if(replacingCampaign||(!campaignStarted&&modal==='setup')||modal==='conflict')return;
 dialog.close();modal=null;lastTick=performance.now();if(modalFocus?.isConnected)modalFocus.focus({preventScroll:true});else canvas.focus({preventScroll:true});
}
dialog.addEventListener('cancel',event=>{event.preventDefault();closeDialog();});
dialog.addEventListener('keydown',event=>{
 if(event.key!=='Tab')return;
 const elements=[...dialog.querySelectorAll('button:not([disabled]):not([hidden]),input:checked:not([disabled]),select:not([disabled]),input:not([type=radio]):not([type=hidden]):not([disabled])')].filter(el=>el.getClientRects().length);
 const first=elements[0],last=elements.at(-1);
 if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
 else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
});
dialog.addEventListener('change',event=>{
 const input=event.target;
 if(input.name==='colony-source'){colonySourceId=input.value;return;}
 if(input.name==='economy-island'){economyIslandId=input.value;renderDialog();dialog.querySelector('[name=economy-island]').focus();return;}
 if(input.name==='ship-port'){shipPortId=input.value;renderDialog();dialog.querySelector('[name=ship-port]').focus();return;}
 if(modal!=='setup')return;if(['ruler','difficulty','size'].includes(input.name))setupOptions[input.name]=input.value;
 if(input.name==='seed')setupOptions.seed=Number(input.value);
 dialog.querySelectorAll('.ruler-card').forEach(card=>card.classList.toggle('chosen',card.querySelector('input').checked));
 if(input.name==='difficulty')dialog.querySelector('#difficulty-description').textContent=DIFFICULTIES[input.value].description;
});
dialog.addEventListener('submit',async event=>{
 if(event.target.id==='trade-route-form'){
  event.preventDefault();const form=new FormData(event.target),existing=state.tradeRoutes.find(route=>route.id===routeEditorId);
  const leg=prefix=>({resource:form.get(`${prefix}-resource`),amount:Number(form.get(`${prefix}-amount`)),reserve:Number(form.get(`${prefix}-reserve`))});
  const options={name:form.get('route-name').trim(),shipId:existing?.shipId??Number(form.get('route-ship')),fromIslandId:form.get('route-from'),toIslandId:form.get('route-to'),outbound:leg('outbound'),inbound:leg('inbound')};
  const result=existing?updateTradeRoute(state,existing.id,options):createTradeRoute(state,options);
  if(result.ok)routeEditorId=null;applyResult(result,{refreshDialog:true,keepRouteDraft:false});if(result.ok)dialog.querySelector(`[data-edit-route="${result.route?.id??existing?.id}"]`)?.focus({preventScroll:true});return;
 }
 if(event.target.id!=='campaign-setup')return;event.preventDefault();
 if(replacingCampaign)return;
 replacingCampaign=true;
 const button=dialog.querySelector('[data-action=start-campaign]');button.disabled=true;
 const form=new FormData(event.target);
 const candidate=createGame({ruler:form.get('ruler'),difficulty:form.get('difficulty'),size:form.get('size'),seed:Number(form.get('seed'))});const result=await store.replace(candidate);
 replacingCampaign=false;
 if(!result.ok){button.disabled=false;if(result.conflict){conflictShown=true;openDialog('conflict');}else notify(result.error||'The campaign could not be saved. Please check browser storage.',true);return;}
 state=candidate;economyIslandId=state.activeIslandId;routeEditorId=null;shipPortId=null;campaignStarted=true;paused=false;speed=1;victoryShown=false;selectedWorldId=state.activeIslandId;selectTool(null);setCategory('Civic');updateTime();renderer.resetCamera();closeDialog();refreshHud();document.querySelector('#save-status').textContent='All progress saved';notify(`The reign of ${RULERS[state.config.ruler].name} begins.`);
});
app.addEventListener('click',async event=>{
 const button=event.target.closest('button');if(!button||replacingCampaign)return;
 if(button.dataset.economyTab){economyTab=button.dataset.economyTab;return renderDialog();}
 if(button.dataset.editRoute){routeEditorId=Number(button.dataset.editRoute);renderDialog({keepRouteDraft:false});dialog.querySelector('#trade-route-form')?.scrollIntoView({block:'start',behavior:'smooth'});return;}
 if(button.dataset.toggleRoute)return applyResult(toggleTradeRoute(state,Number(button.dataset.toggleRoute)),{refreshDialog:true});
 if(button.dataset.toggleBuilding){
  const island=state.islands.find(i=>i.id===button.dataset.island)||getActiveIsland(state),old=state.activeIslandId;
  setActiveIsland(state,island.id);const result=toggleBuilding(state,Number(button.dataset.toggleBuilding));setActiveIsland(state,old);
  if(result.ok){refreshHud();saveGame();if(modal)renderDialog();}notify(result.message,!result.ok);return;
 }
 if(button.dataset.locateBuilding){locateBuilding(Number(button.dataset.locateBuilding),button.dataset.island);return;}
 if(button.dataset.progressTab){progressTab=button.dataset.progressTab;return renderDialog();}
 if(button.dataset.research){const result=applyResult(researchTechnology(state,button.dataset.research),{refreshDialog:true});renderCards();return result;}
 if(button.dataset.patron)return applyResult(choosePatron(state,button.dataset.patron),{refreshDialog:true});
 if(button.dataset.upgradeHouse){const id=Number(button.dataset.upgradeHouse);const result=upgradeHouse(state,id);if(result.ok){selectedId=id;refreshHud();renderCards();saveGame();if(modal)renderDialog();}notify(result.message,!result.ok);return;}
 if(button.dataset.inspectHouse){locateBuilding(Number(button.dataset.inspectHouse));return;}
 if(button.dataset.worldIsland){selectedWorldId=button.dataset.worldIsland;return renderDialog();}
 if(button.dataset.category)return setCategory(button.dataset.category);
 if(button.dataset.build)return selectTool(button.dataset.build);
 if(button.dataset.trade)return applyResult(trade(state,button.dataset.resource,button.dataset.trade,10),{refreshDialog:true});
 if(button.dataset.diplomacy)return applyResult(diplomacy(state,button.dataset.rival,button.dataset.diplomacy),{refreshDialog:true});
 const action=button.dataset.action;
 if(['world','council','stock','trade','help','setup','ruler','chronicle','progression','economy','logistics'].includes(action))return openDialog(action);
 switch(action){
 case 'build-ship':applyResult(buildShip(state,button.dataset.island),{refreshDialog:true});break;
 case 'cancel-route-edit':routeEditorId=null;renderDialog({keepRouteDraft:false});break;
 case 'coverage':coverage=!coverage;renderer.setCoverage(coverage);document.querySelector('[data-action=coverage]').setAttribute('aria-pressed',coverage);document.querySelector('#coverage-legend').hidden=!coverage;break;
 case 'show-coverage':{if(modal==='economy')setActiveIsland(state,economyIslandId);closeDialog();refreshHud();coverage=true;renderer.setCoverage(true);document.querySelector('[data-action=coverage]').setAttribute('aria-pressed',true);document.querySelector('#coverage-legend').hidden=false;break;}
 case 'open-research':progressTab='research';openDialog('progression');break;
 case 'advance-religion':applyResult(advanceReligion(state),{refreshDialog:true});renderCards();break;
 case 'random-seed':setupOptions.seed=crypto.getRandomValues(new Uint32Array(1))[0]%1000000000;dialog.querySelector('[name=seed]').value=setupOptions.seed;break;
 case 'close-modal':closeDialog();break;
 case 'save':await saveGame(true);break;
 case 'pause':togglePause();break;
 case 'speed':speed=speed===1?2:speed===2?4:1;updateTime();break;
 case 'grid':grid=!grid;renderer.setGrid(grid);button.setAttribute('aria-pressed',grid);break;
 case 'zoom-in':renderer.zoomBy(1.15);break;
 case 'zoom-out':renderer.zoomBy(1/1.15);break;
 case 'reset-camera':renderer.resetCamera();break;
 case 'demolish':selectTool('demolish');break;
 case 'claim':applyResult(claimObjective(state));if(getObjective(state).done&&!victoryShown){victoryShown=true;openDialog('victory');}break;
 case 'visit-island':{const result=setActiveIsland(state,button.dataset.island);if(result.ok){selectTool(null);closeDialog();renderer.resetCamera();refreshHud();saveGame();}else notify(result.message,true);break;}
 case 'colonize':{const old=state.activeIslandId;setActiveIsland(state,colonySourceId);const result=colonize(state,button.dataset.island);setActiveIsland(state,old);applyResult(result,{refreshDialog:true});break;}
 case 'acquire-island':{const old=state.activeIslandId;setActiveIsland(state,colonySourceId);const result=acquireIsland(state,button.dataset.island);setActiveIsland(state,old);applyResult(result,{refreshDialog:true});break;}
 case 'continue':continueGame(state);closeDialog();saveGame();break;
 case 'reload-save':{const latest=store.load();const candidate=validateSave(latest.state);if(candidate){state=candidate;campaignStarted=true;conflictShown=false;modal=null;dialog.close();paused=true;selectTool(null);renderer.resetCamera();updateTime();refreshHud();notify('Latest campaign loaded. Resume when you are ready.');}else notify('The newer save could not be read. It has been left untouched.',true);break;}
 }
});
document.addEventListener('keydown',event=>{
 if(event.target.matches('input,select,textarea')||event.ctrlKey||event.metaKey||event.altKey)return;
 if(modal)return;
 if(event.key==='Escape'){selectTool(null);return;}
 if(event.code==='Space'&&!event.target.closest('button')){event.preventDefault();togglePause();}
 if(event.key.toLowerCase()==='g')document.querySelector('[data-action=grid]').click();
 if(event.key.toLowerCase()==='m')openDialog('world');
 if(event.key==='Home'){event.preventDefault();renderer.resetCamera();}
 const shortcut={'1':'house','2':'road','3':'lumber','4':'farm'}[event.key];if(shortcut){setCategory(BUILDINGS[shortcut].category);selectTool(shortcut);}
});
document.addEventListener('visibilitychange',()=>{lastTick=performance.now();if(document.hidden)saveGame();});
window.addEventListener('pagehide',()=>saveGame());
window.addEventListener('storage',event=>{if(event.key===SAVE_KEY&&campaignStarted)saveGame();});
function frame(now){
 const dt=Math.min((now-lastTick)/1000,.25);lastTick=now;
 if(campaignStarted&&!paused&&!modal&&!document.hidden&&!store.hasConflict()){
 const events=advance(state,dt*speed);for(const event of events||[])if(event.message)notify(event.message);
 }
 renderer.render(now);
 if(now-lastHud>700){refreshHud();lastHud=now;}
 if(now-lastSave>15000){saveGame();lastSave=now;}
 requestAnimationFrame(frame);
}
renderCards();refreshHud();updateTime();requestAnimationFrame(frame);
if(!campaignStarted){openDialog('setup');if(loaded.error||loaded.state)notify('The previous save could not be loaded. Start a new campaign when ready.',true);}
else if(loaded.legacy){saveGame().then(ok=>{if(ok)notify('Your campaign now uses local warehouses, workers, and trade routes. Earlier saves are preserved as backups; established buildings keep their access.');});}
