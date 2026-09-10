import test from 'node:test';
import assert from 'node:assert/strict';
import * as sim from '../src/simulation.js';
const { createGame, getActiveIsland, getLocalResources, getEmpireResources, getBuildingAt, getBuildingFootprint, getPlacementStatus, getPlanningOverlay, placeBuilding, getBuildingCost, getTile, validateSave, advance, getPopulationCapacity, getBuildingAvailability, getBuildingStatus, getEmpireStats, getRates, trade, getTradePrices, researchTechnology, RESEARCH, RULERS, DIFFICULTIES, WORLD_SIZES, DEITIES, RESOURCE_KEYS, PHYSICAL_RESOURCES, BUILDINGS, getHouseUpgrade, upgradeHouse, choosePatron, advanceReligion, getReligionStatus, getCitizenSummary, colonize, diplomacy, acquireIsland, demolish, setActiveIsland } = sim;
const clone = state => structuredClone(state);
function fund(state) {
  state.resources.coins = 100000; state.resources.knowledge = 1000; state.research = Object.keys(RESEARCH);
  for (const key of PHYSICAL_RESOURCES) getActiveIsland(state).inventory[key] = 180;
}
function pathToRoad(state, building) {
  const island = getActiveIsland(state), plan = getPlanningOverlay(state), connected = new Set(plan.physicalConnectedIds);
  if (connected.has(building.id)) return [];
  const size = getBuildingFootprint(building), queue = [], seen = new Set();
  for (let dy = -1; dy <= size; dy++) for (let dx = -1; dx <= size; dx++) {
    if ((dx === -1 || dx === size) === (dy === -1 || dy === size)) continue;
    const x = building.x + dx, y = building.y + dy;
    if (getTile(x, y, island).buildable && !getBuildingAt(island, x, y)) { queue.push({ x, y, path: [[x, y]] }); seen.add(`${x},${y}`); }
  }
  for (let n = 0; n < queue.length; n++) {
    const node = queue[n];
    for (const [dx, dy] of [[-1,0],[1,0],[0,-1],[0,1]]) {
      const x = node.x + dx, y = node.y + dy, key = `${x},${y}`, occupied = getBuildingAt(island, x, y);
      if (occupied && connected.has(occupied.id) && ['road','warehouse','harbor'].includes(occupied.type)) return node.path;
      if (seen.has(key) || occupied || !getTile(x, y, island).buildable) continue;
      seen.add(key); queue.push({ x, y, path: [...node.path, [x,y]] });
    }
  }
  return null;
}
function build(state, type, { connected = true, funding = true } = {}) {
  if (funding) fund(state);
  const island = getActiveIsland(state), size = BUILDINGS[type].size, spots = [];
  for (let y = 0; y <= island.size - size; y++) for (let x = 0; x <= island.size - size; x++) {
    if (!getTile(x,y,island).buildable || getBuildingAt(island,x,y)) continue;
    const tile = getTile(x,y,island);
    if (BUILDINGS[type].coastal && !tile.coastal || ['mine','quarry'].includes(type) && tile.terrain !== 'rock' || type === 'claypit' && tile.terrain !== 'sand') continue;
    if (Array.from({length:size*size},(_,n)=>[x+n%size,y+Math.floor(n/size)]).some(([tx,ty])=>!getTile(tx,ty,island).buildable || getBuildingAt(island,tx,ty))) continue;
    spots.push({x,y,distance:Math.hypot(x-island.size/2,y-island.size/2)});
  }
  spots.sort((a,b)=>a.distance-b.distance);
  for (const spot of spots) {
    const status = getPlacementStatus(state,type,spot.x,spot.y);
    if (!status.ok) continue;
    const temporary = {id:-1,type,x:spot.x,y:spot.y,footprint:size};
    island.buildings.push(temporary); const path = connected ? pathToRoad(state,temporary) : []; island.buildings.pop();
    if (path === null) continue;
    const result = placeBuilding(state,type,spot.x,spot.y); assert.equal(result.ok,true,result.message);
    for (const [x,y] of path) { const road = placeBuilding(state,'road',x,y); assert.equal(road.ok,true,road.message); }
    return result.building;
  }
  assert.fail(`No available ${type} on ${island.name}: ${getBuildingAvailability(state,type).reason}`);
}
function citizens(state, houses = 1) {
  const island = getActiveIsland(state);
  for (const home of island.buildings.filter(b=>b.type==='house').slice(0,houses)) home.tier = 2;
  island.population = getPopulationCapacity(state,island);
}
function colony(state,id='paros') {
  fund(state); if (!getActiveIsland(state).buildings.some(b=>b.type==='shipyard')) build(state,'shipyard'); fund(state);
  assert.equal(colonize(state,id).ok,true); advance(state,90);
  return state.islands.find(i=>i.id===id);
}

// These focused tests use supplied fixtures. The separate campaign suite earns every resource through public actions.
test('every setup combination is deterministic and round-trips canonical v3 data',()=>{
  assert.equal(Object.keys(BUILDINGS).length,24); assert.equal(RESOURCE_KEYS.length,15);
  for(const ruler of Object.keys(RULERS)) for(const difficulty of Object.keys(DIFFICULTIES)) for(const size of Object.keys(WORLD_SIZES)) {
    const state=createGame({ruler,difficulty,size,seed:42}); assert.deepEqual(createGame({ruler,difficulty,size,seed:42}),state); assert.deepEqual(validateSave(state),state);
    assert.equal(state.version,3); assert.equal(state.islands.length,7); assert.equal(getActiveIsland(state).size,WORLD_SIZES[size].size); assert.deepEqual(Object.keys(state.resources),['coins','knowledge']);
    assert.equal(getEmpireStats(state).population,18); assert.equal(state.islands.filter(i=>i.owner==='neutral').length,4);
    assert.ok(getActiveIsland(state).buildings.every(b=>getBuildingStatus(state,b.id).connected));
  }
  assert.deepEqual(createGame({ruler:'__proto__',difficulty:'x',size:'constructor',seed:NaN}),createGame());
});

test('placement validates complete footprints, terrain, affordability and ownership atomically',()=>{
  const state=createGame(), home=getActiveIsland(state).buildings.find(b=>b.type==='house'), before=clone(state);
  for(const args of [['house',0,0],['house',home.x,home.y],['house',2.5,4],['unknown',10,9],['__proto__',10,9],['harbor',10,9]]) { assert.equal(placeBuilding(state,...args).ok,false); assert.deepEqual(state,before); }
  const farm=getActiveIsland(state).buildings.find(b=>b.type==='farm'); assert.equal(getBuildingFootprint(farm),3); assert.equal(getBuildingAt(getActiveIsland(state),farm.x+2,farm.y+2).id,farm.id);
  assert.equal(placeBuilding(state,'house',farm.x+2,farm.y+2).ok,false);
  for(const id of ['corinth','paros']) { setActiveIsland(state,id); const foreign=clone(state); assert.equal(placeBuilding(state,'house',20,20).ok,false); assert.equal(demolish(state,home.id).ok,false); assert.deepEqual(state,foreign); }
  assert.equal(setActiveIsland(state,'missing').ok,false);
});

test('all rulers have measurable economic, naval, diplomatic or military perks',()=>{
  const pericles=createGame({ruler:'pericles'}), leonidas=createGame({ruler:'leonidas'});
  assert.equal(getBuildingCost(pericles,'house').coins,48); assert.equal(getBuildingCost(pericles,'temple').stone,80); assert.equal(getBuildingCost(pericles,'mine').coins,150);
  for(const state of [pericles,leonidas]) { fund(state); citizens(state); build(state,'school'); build(state,'barracks'); advance(state,8); }
  assert.equal(pericles.produced.knowledge,6); assert.equal(leonidas.produced.knowledge,4); assert.equal(getEmpireStats(leonidas).power-getEmpireStats(pericles).power,15);
  const navigator=createGame({ruler:'themistocles'}), diplomat=createGame({ruler:'artemisia'});
  for(const state of [navigator,diplomat]) { build(state,'fisher'); advance(state,8); }
  assert.equal(navigator.produced.fish,diplomat.produced.fish+1); assert.equal(sim.getColonizationCost(navigator).coins,263); assert.equal(sim.getColonizationCost(diplomat).coins,350);
  build(navigator,'shipyard'); fund(navigator); assert.equal(colonize(navigator,'paros').expedition.duration,60);
  assert.equal(getTradePrices(diplomat).oil.sell,9); assert.equal(getTradePrices(navigator).oil.sell,7); assert.equal(diplomacy(diplomat,'corinthians','gift').ok,true); assert.equal(diplomat.rivals[0].relation,55); assert.equal(sim.getDiplomacyCost(diplomat,'corinthians','pact').coins,150);
});

test('difficulty changes supplies, local food needs, taxes and rivalry timing',()=>{
  const easy=createGame({difficulty:'easy'}),hard=createGame({difficulty:'hard'}); assert.ok(easy.resources.coins>hard.resources.coins);
  for(const state of [easy,hard]) { const island=getActiveIsland(state); island.population=24; island.buildings=island.buildings.filter(b=>b.type!=='farm'); state.resources.coins=0; island.inventory.bread=50; }
  advance(easy,8); advance(hard,8); assert.equal(getActiveIsland(easy).inventory.bread,48); assert.equal(getActiveIsland(hard).inventory.bread,47); assert.ok(easy.resources.coins>hard.resources.coins);
  advance(easy,450); advance(hard,450); assert.equal(easy.islands.filter(i=>i.owner==='neutral').length,4); assert.equal(hard.islands.filter(i=>i.owner==='neutral').length,2);
});

test('source ordering supplies processors and academy in the same production cycle',()=>{
  const state=createGame(); fund(state); build(state,'house'); citizens(state); build(state,'school'); build(state,'potter'); build(state,'bakery'); build(state,'claypit');
  for(const key of PHYSICAL_RESOURCES) getActiveIsland(state).inventory[key]=0;
  advance(state,8); assert.equal(state.produced.bread,4); assert.equal(state.produced.pottery,2); assert.equal(state.produced.knowledge,6);
  assert.equal(getActiveIsland(state).inventory.pottery,0); assert.ok(validateSave(state));
});

test('local inventories prevent another island from consuming or building with capital stock',()=>{
  const state=createGame(),second=colony(state); const first=getActiveIsland(state);
  for(const island of [first,second]) { island.population=6; island.buildings=island.buildings.filter(b=>b.type!=='farm'); for(const key of ['bread','fish','grain']) island.inventory[key]=0; }
  first.inventory.bread=10; advance(state,8-state.productionProgress); assert.equal(first.inventory.bread,9); assert.equal(second.population,6); assert.ok(second.happiness<first.happiness);
  setActiveIsland(state,second.id); second.inventory.wood=0; second.inventory.stone=0; const before=clone(state); assert.equal(placeBuilding(state,'house',second.size/2,second.size/2-1).ok,false); assert.deepEqual(state,before);
});

test('production and citizen previews are read-only and equal the next cycle',()=>{
  const state=createGame(); colony(state); const before=clone(state), rates=getRates(state); getCitizenSummary(state); sim.getEconomyReport(state); assert.deepEqual(state,before);
  advance(state,8-state.productionProgress); for(const key of RESOURCE_KEYS) assert.equal(getLocalResources(state)[key]-getLocalResources(before)[key],rates[key]);
});

test('harbor trades preserve accounting and reject invalid or over-capacity requests',()=>{
  const state=createGame(),before=clone(state);
  for(const request of [['oil','sell',10],['coins','buy',10],['knowledge','buy',10],['wood','buy',-10],['wood','buy',NaN],['wood','buy',0.5],['wood','steal',10],['wood','buy',100]]) { assert.equal(trade(state,...request).ok,false); assert.deepEqual(state,before); }
  assert.equal(trade(state,'wood','buy',10).ok,true); assert.equal(trade(state,'wood','sell',10).ok,true); assert.equal(getLocalResources(state).wood,getLocalResources(before).wood); assert.equal(state.resources.coins,before.resources.coins-30);
  for(const ruler of Object.keys(RULERS)) for(const count of [0,1,2]) { const game=createGame({ruler}); game.rivals.forEach((r,i)=>{r.pact=i<count;}); for(const price of Object.values(getTradePrices(game))) assert.ok(price.buy>price.sell); }
});

test('demolition refunds once, protects the harbor and clamps population to remaining capacity',()=>{
  const state=createGame(),island=getActiveIsland(state); assert.equal(demolish(state,island.buildings.find(b=>b.type==='harbor').id).ok,false);
  const home=build(state,'house'),coins=state.resources.coins; island.population=36; assert.equal(demolish(state,home.id).ok,true); assert.equal(state.resources.coins,coins+24); assert.equal(island.population,24); assert.equal(demolish(state,home.id).ok,false);
});

test('colonization is atomic, packs deducted local supplies and arrives at the exact saved boundary',()=>{
  const state=createGame(),before=clone(state); assert.equal(colonize(state,'paros').ok,false); assert.deepEqual(state,before);
  build(state,'shipyard'); fund(state); const local=getLocalResources(state),quote=sim.getColonizationCost(state); const result=colonize(state,'paros'); assert.equal(result.ok,true); for(const [key,amount] of Object.entries(quote)) assert.equal(getLocalResources(state)[key],local[key]-amount);
  const sent=clone(state); assert.equal(colonize(state,'paros').ok,false); assert.equal(colonize(state,'corinth').ok,false); assert.deepEqual(state,sent);
  advance(state,89.5); assert.equal(state.expeditions[0].remaining,0.5); const restored=validateSave(state); assert.ok(restored); advance(state,0.5); advance(restored,0.5); assert.deepEqual(state,restored);
  const island=state.islands.find(i=>i.id==='paros'); assert.equal(island.owner,'player'); assert.equal(island.inventory.bread,result.expedition.cargo.bread); assert.ok(island.buildings.some(b=>b.type==='harbor')); assert.ok(validateSave(state));
});

test('concurrent colony reservations survive rivals and saved voyages',()=>{
  const state=createGame({difficulty:'hard',seed:2048}); build(state,'shipyard'); advance(state,400); fund(state); assert.equal(colonize(state,'paros').ok,true); assert.equal(colonize(state,'chios').ok,true);
  advance(state,50); assert.equal(state.expeditions.length,2); for(const id of ['paros','chios']) assert.equal(state.islands.find(i=>i.id===id).owner,'neutral'); const restored=validateSave(state); assert.ok(restored); advance(state,40); advance(restored,40); assert.deepEqual(restored,state); assert.equal(getEmpireStats(state).islands,3);
});

test('diplomacy requires payment and relation; rivals keep protected home islands',()=>{
  const state=createGame(),before=clone(state); assert.equal(diplomacy(state,'missing','gift').ok,false); assert.equal(diplomacy(state,'corinthians','pact').ok,false); assert.equal(acquireIsland(state,'corinth').ok,false); assert.deepEqual(state,before);
  assert.equal(diplomacy(state,'corinthians','gift').ok,true); assert.equal(diplomacy(state,'corinthians','gift').ok,true); const coins=state.resources.coins; assert.equal(diplomacy(state,'corinthians','pact').ok,true); assert.equal(state.resources.coins,coins-200); assert.equal(state.resources.knowledge,20);
  advance(state,700); fund(state); const target=state.islands.find(i=>i.owner==='corinthians'&&i.id!=='corinth'); assert.ok(target); assert.equal(acquireIsland(state,target.id).ok,true); assert.equal(acquireIsland(state,'corinth').ok,false); assert.ok(validateSave(state));
});

test('pacts prevent recurring sea levies and paused garrisons lose their power',()=>{
  const state=createGame({difficulty:'hard'}); advance(state,450); fund(state); const allied=clone(state); allied.rivals.forEach(r=>{r.pact=true;}); advance(state,450); advance(allied,450); assert.equal(allied.resources.coins-state.resources.coins,240); assert.ok(state.log.some(e=>e.message.includes('sea levy')));
  const game=createGame(); fund(game); citizens(game); const barracks=build(game,'barracks'); const power=getEmpireStats(game).power; sim.toggleBuilding(game,barracks.id); assert.equal(getEmpireStats(game).power,power-30);
});

test('batched simulation, fractional advances and restored voyages remain deterministic',()=>{
  const state=createGame({difficulty:'hard'}); build(state,'shipyard'); fund(state); colonize(state,'paros'); const batched=clone(state); advance(batched,950); for(let n=0;n<950;n++) advance(state,1);
  assert.deepEqual(state.resources,batched.resources); assert.deepEqual(state.islands,batched.islands); assert.deepEqual(state.log,batched.log); for(let n=0;n<2;n++) assert.ok(Math.abs(state.rivals[n].glory-batched.rivals[n].glory)<1e-8);
  const before=clone(state); advance(state,NaN); advance(state,-1); advance(state,Infinity); assert.deepEqual(state,before); assert.ok(validateSave(state));
});

test('research bootstraps with the starter agora and prerequisite research remains permanent',()=>{
  const state=createGame({ruler:'leonidas'}),before=clone(state); assert.equal(researchTechnology(state,'masonry').ok,false); assert.equal(researchTechnology(state,'__proto__').ok,false); assert.deepEqual(state,before);
  advance(state,96); assert.equal(state.resources.knowledge,12); assert.equal(getBuildingAvailability(state,'quarry').available,false); assert.equal(researchTechnology(state,'masonry').ok,true); assert.equal(getBuildingAvailability(state,'quarry').available,true); assert.equal(researchTechnology(state,'masonry').ok,false); assert.equal(researchTechnology(state,'philosophy').ok,false); advance(state,144); assert.equal(researchTechnology(state,'pottery').ok,true); assert.ok(validateSave(state));
});

test('citizen upgrades require full homes, local goods and services and preserve tiers in saves',()=>{
  const state=createGame(),island=getActiveIsland(state),home=island.buildings.find(b=>b.type==='house'),before=clone(state); assert.equal(upgradeHouse(state,home.id).ok,false); assert.deepEqual(state,before); fund(state); island.population=24;
  const quote=getHouseUpgrade(state,home.id),coins=state.resources.coins; assert.equal(quote.available,true); assert.equal(upgradeHouse(state,home.id).ok,true); assert.equal(state.resources.coins,coins-quote.cost.coins); assert.equal(home.tier,2); assert.equal(getPopulationCapacity(state),30); assert.equal(getCitizenSummary(state)[1].homes,1); assert.deepEqual(validateSave(state),state);
  const settlers=clone(state); settlers.islands[0].buildings.find(b=>b.id===home.id).tier=1; const oil=island.inventory.oil; advance(state,8); advance(settlers,8); assert.ok(state.resources.coins>settlers.resources.coins); assert.equal(island.inventory.oil,oil-1);
  island.inventory.oil=0; island.inventory.pottery=0; const pop=island.population; advance(state,80); assert.equal(island.population,pop); assert.equal(home.tier,2); assert.equal(getCitizenSummary(state)[1].needs.find(n=>n.label==='Olive oil').satisfied,false);
});

test('each deity produces a measurable blessing and religion advancement charges exactly once',()=>{
  for(const patron of Object.keys(DEITIES)) {
    const state=createGame({ruler:'leonidas'}); fund(state); citizens(state); build(state,'school'); build(state,'fisher'); build(state,'temple'); const control=clone(state); assert.equal(choosePatron(state,patron).ok,true); const chosen=clone(state); assert.equal(choosePatron(state,patron).ok,false); assert.equal(choosePatron(state,'__proto__').ok,false); assert.deepEqual(state,chosen);
    advance(state,8); advance(control,8); if(patron==='athena') assert.equal(state.produced.knowledge,control.produced.knowledge+1); if(patron==='demeter') assert.equal(state.produced.grain,control.produced.grain+1); if(patron==='poseidon') { assert.equal(state.produced.fish,control.produced.fish+1); assert.ok(sim.getColonizationCost(state).coins<sim.getColonizationCost(control).coins); } if(patron==='apollo') { const temple=getActiveIsland(state).buildings.find(b=>b.type==='temple'); sim.toggleBuilding(state,temple.id); sim.toggleBuilding(control,temple.id); advance(state,80); advance(control,80); assert.equal(getActiveIsland(state).happiness,getActiveIsland(control).happiness+3); sim.toggleBuilding(state,temple.id); }
    advance(state,160); fund(state); const quote=getReligionStatus(state),coins=state.resources.coins,devotion=state.religion.devotion; assert.equal(quote.available,true,quote.reason); assert.equal(advanceReligion(state).ok,true); assert.equal(state.resources.coins,coins-quote.nextCost.coins); assert.equal(state.religion.devotion,devotion-quote.devotionCost); assert.equal(state.religion.level,2); assert.equal(advanceReligion(state).ok,false);
    build(state,'temple'); advance(state,240); fund(state); assert.equal(advanceReligion(state).ok,true,getReligionStatus(state).reason); assert.equal(state.religion.level,3); assert.equal(advanceReligion(state).ok,false); assert.ok(validateSave(state));
  }
});

test('aristocratic upgrades require staffed theater, temple and established faith',()=>{
  const state=createGame(); fund(state); build(state,'house'); build(state,'house'); citizens(state,2); const island=getActiveIsland(state),home=island.buildings.find(b=>b.type==='house'); build(state,'theater'); build(state,'temple'); assert.equal(getHouseUpgrade(state,home.id).available,false);
  choosePatron(state,'athena'); advance(state,160); fund(state); assert.equal(advanceReligion(state).ok,true); island.population=getPopulationCapacity(state,island); fund(state); assert.equal(upgradeHouse(state,home.id).ok,true,getHouseUpgrade(state,home.id).reason); assert.equal(home.tier,3); assert.deepEqual(validateSave(state),state);
  const before=clone(state),rates=getRates(state); advance(state,8-state.productionProgress); assert.equal(island.inventory.wine-getActiveIsland(before).inventory.wine,rates.wine); assert.ok(rates.wine<0); const coins=state.resources.coins; assert.equal(demolish(state,home.id).ok,true); assert.equal(state.resources.coins-coins,Math.floor((getBuildingCost(state,'house').coins+120+320)/2));
});

function legacySave() {
  const types = [['harbor', 2, 13], ['market', 10, 12], ['house', 10, 10], ['house', 12, 10], ['lumber', 8, 9], ['farm', 13, 12]];
  return { version: 1, resources: { coins: 1234, wood: 88, stone: 72, grain: 11, bread: 30, olives: 9, oil: 14 }, produced: { coins: 0, wood: 123, stone: 15, grain: 9, bread: 11, olives: 2, oil: 4 },
    buildings: types.map(([type, x, y], index) => ({ id: index + 1, type, x, y })), nextId: 7, population: 21, happiness: 84, tick: 123.5, day: 3, productionProgress: 3.5, objectiveIndex: 4, completedObjectives: [0, 1, 2, 3], tradeCount: 9 };
}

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


test('v1 migration preserves coordinates, old terrain, stock totals and counter history',()=>{
  const old=legacySave(),before=clone(old),state=validateSave(old); assert.ok(state); assert.equal(state.version,3); assert.deepEqual(old,before); const island=getActiveIsland(state); assert.equal(island.legacy,true); assert.equal(island.size,24);
  for(const building of old.buildings) { const migrated=island.buildings.find(b=>b.id===building.id); assert.equal(migrated.x,building.x); assert.equal(migrated.y,building.y); assert.equal(migrated.type,building.type); assert.equal(migrated.footprint,1); assert.equal(migrated.legacyAccess,true); }
  for(const key of Object.keys(old.resources)) { assert.equal(getLocalResources(state)[key],old.resources[key]); assert.equal(state.produced[key],old.produced[key]); }
  assert.equal(island.population,21); assert.equal(island.happiness,84); assert.equal(state.tick,123.5); assert.equal(state.tradeCount,9); assert.equal(state.objectiveIndex,3); assert.deepEqual(validateSave(state),state);
  for(let y=0;y<24;y++) for(let x=0;x<24;x++) assert.deepEqual(getTile(x,y,island),getTile(x,y));
});
function asV2(state) {
  const old=clone(state); old.version=2; old.resources=getEmpireResources(state); delete old.ships; delete old.tradeRoutes; delete old.nextShipId; delete old.nextRouteId;
  for(const island of old.islands) { delete island.inventory; for(const building of island.buildings) { delete building.footprint; delete building.paused; delete building.workProgress; delete building.legacyAccess; } }
  for(const expedition of old.expeditions) { delete expedition.originIslandId; delete expedition.cargo; }
  return old;
}
test('v2 migration distributes old colony supplies without duplicating or dropping a single good',()=>{
  const state=createGame(); colony(state); fund(state); assert.equal(colonize(state,'chios').ok,true); const old=asV2(state),before=clone(old); const migrated=validateSave(old); assert.ok(migrated); assert.deepEqual(old,before);
  for(const key of RESOURCE_KEYS) assert.equal(getEmpireResources(migrated)[key]+migrated.expeditions.reduce((sum,e)=>sum+(e.cargo[key]||0),0),old.resources[key]);
  for(const island of migrated.islands) for(const building of island.buildings) assert.equal(building.footprint,1);
  assert.ok(migrated.islands.find(i=>i.id==='paros').inventory.bread>0); assert.deepEqual(validateSave(migrated),migrated);
  const basic=asV2(createGame()); delete basic.research; delete basic.religion; basic.islands.forEach(i=>i.buildings.forEach(b=>{delete b.tier;})); const additive=validateSave(basic); assert.ok(additive); assert.deepEqual(additive.religion,{patron:null,devotion:0,level:0}); assert.deepEqual(validateSave(additive),additive);
});

test('malformed saves reject invalid resources, footprints, progression and world ownership',()=>{
  const corruptions=[
    s=>{s.version=4;},s=>{delete s.research;delete s.religion;},s=>{s.islands[0].buildings.find(b=>b.type==='farm').footprint=1;},s=>{s.resources.coins=NaN;},s=>{s.resources.wood=1;},s=>{s.islands[0].inventory.wood=-1;},s=>{s.islands[0].inventory.bread=Infinity;},s=>{delete s.islands[0].inventory.oil;},s=>{s.islands[3].inventory.wood=5;},
    s=>{delete s.produced;},s=>{s.config.ruler='__proto__';},s=>{s.islands[0].buildings[1].id=s.islands[0].buildings[0].id;},s=>{s.islands[0].buildings[1].x=-1;},s=>{s.islands[0].buildings[0].type='constructor';},s=>{s.islands[0].buildings[1].x=s.islands[0].buildings[0].x;s.islands[0].buildings[1].y=s.islands[0].buildings[0].y;},
    s=>{s.islands[0].buildings.find(b=>b.type==='farm').footprint=4;},s=>{s.islands[0].buildings.find(b=>b.type==='house').paused=true;},s=>{s.islands[0].buildings[0].workProgress=1.1;},s=>{s.islands[0].buildings[0].legacyAccess='yes';},
    s=>{s.islands[0].population=9999;},s=>{s.islands[0].happiness=101;},s=>{s.nextId=1;},s=>{s.day=10;},s=>{s.productionProgress=8;},s=>{s.completedObjectives=[0];},s=>{s.objectiveIndex=-1;},s=>{s.islands[0].buildings=s.islands[0].buildings.filter(b=>b.type!=='harbor');},s=>{s.islands[0].owner='neutral';},s=>{s.islands[0].size=1000;},s=>{s.islands.pop();},s=>{s.activeIslandId='atlantis';},s=>{s.rivals[0].relation=101;},s=>{s.rivals[0].progress=10000;},s=>{s.rivals[0].id=s.rivals[1].id;},s=>{s.gameStatus='victory';},s=>{s.log=[{type:'x',message:'x',day:10000}];},
    s=>{s.research=['architecture'];},s=>{s.research=['masonry','masonry'];},s=>{s.research=['__proto__'];},s=>{s.research=null;},s=>{delete s.religion;},s=>{s.religion.patron='__proto__';},s=>{s.religion.level=3;},s=>{s.religion.devotion=-1;},s=>{s.religion.devotion=Infinity;},s=>{s.religion={patron:'athena',level:2,devotion:0};},s=>{s.islands[0].buildings.find(b=>b.type==='house').tier=4;},s=>{s.islands[0].buildings.find(b=>b.type==='house').tier=2;},s=>{s.islands[0].buildings[0].tier=1;},s=>{s.islands[0].mapVersion=5;},
  ];
  for(const corrupt of corruptions) { const state=createGame(); corrupt(state); assert.equal(validateSave(state),null,String(corrupt)); }
  for(const invalid of [null,undefined,[],{},4,'hello']) assert.equal(validateSave(invalid),null);
  const original=createGame(),restored=validateSave(original); restored.islands[0].inventory.wood=0; assert.equal(original.islands[0].inventory.wood,150);
});


test('chapter rewards go to an owned store when inspecting neutral or rival islands',()=>{
  for (const id of ['paros','corinth']) {
    const state=createGame(); build(state,'house'); const capital=getActiveIsland(state),wood=capital.inventory.wood;
    setActiveIsland(state,id); const foreign=getActiveIsland(state),inventory=clone(foreign.inventory);
    assert.equal(sim.claimObjective(state).ok,true); assert.equal(capital.inventory.wood,wood+40); assert.deepEqual(foreign.inventory,inventory); assert.ok(validateSave(state));
  }
});
