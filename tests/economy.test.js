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

const { getEconomyReport, getStorageCapacity, toggleBuilding, buildShip, getShipAvailability, createTradeRoute, updateTradeRoute, toggleTradeRoute, getIslandSpecialization } = sim;
function routeFixture() {
  const state=createGame({seed:42}); const second=colony(state,'delos'); fund(state); const result=buildShip(state); assert.equal(result.ok,true,result.message);
  for(const island of state.islands.filter(i=>i.owner==='player')) { for(const building of island.buildings) if(!['road','house','harbor'].includes(building.type)) building.paused=true; }
  getActiveIsland(state).inventory.wood=150; second.inventory.wood=0; second.inventory.grapes=120; return {state,second,ship:result.ship};
}
function routeOptions(ship) { return {name:'Timber and grapes',shipId:ship.id,fromIslandId:'naxos',toIslandId:'delos',outbound:{resource:'wood',amount:60,reserve:100},inbound:{resource:'grapes',amount:40,reserve:60}}; }
const cargoTotal=(state,key)=>getEmpireResources(state)[key]+state.ships.reduce((sum,ship)=>sum+(ship.cargo[key]||0),0)+state.expeditions.reduce((sum,ship)=>sum+(ship.cargo[key]||0),0);

test('seeded island traits guarantee two neutral grape and iron sources while capital supports early industry',()=>{
  for(const seed of [0,1,42,734,2048,99999]) for(const size of Object.keys(WORLD_SIZES)) {
    const state=createGame({seed,size}),capital=getIslandSpecialization(getActiveIsland(state)),neutral=state.islands.filter(i=>i.owner==='neutral');
    assert.ok(capital.fertilities.includes('grain')); assert.ok(capital.fertilities.includes('olives')); assert.ok(capital.deposits.includes('clay')); assert.ok(capital.deposits.includes('stone')); assert.ok(!capital.fertilities.includes('grapes')); assert.ok(!capital.deposits.includes('iron'));
    assert.ok(neutral.filter(i=>getIslandSpecialization(i).fertilities.includes('grapes')).length>=2); assert.ok(neutral.filter(i=>getIslandSpecialization(i).deposits.includes('iron')).length>=2);
    assert.deepEqual(state.islands.map(getIslandSpecialization),createGame({seed,size}).islands.map(getIslandSpecialization));
  }
  const state=createGame(); fund(state); assert.equal(getBuildingAvailability(state,'mine').available,false); assert.equal(getBuildingAvailability(state,'vineyard').available,false); assert.equal(getBuildingAvailability(state,'quarry').available,true);
});

test('roads determine local production, workforce, population growth and knowledge access',()=>{
  const state=createGame(),island=getActiveIsland(state),harbor=island.buildings.find(b=>b.type==='harbor'),road=getBuildingAt(island,harbor.x+1,harbor.y);
  assert.equal(road.type,'road'); assert.equal(demolish(state,road.id).ok,true); const report=getEconomyReport(state),farm=island.buildings.find(b=>b.type==='farm'); assert.equal(getBuildingStatus(state,farm.id).connected,false); assert.equal(getBuildingStatus(state,farm.id).efficiency,0); assert.equal(report.workforce.reduce((sum,row)=>sum+row.available,0),0);
  const pop=island.population; advance(state,8); assert.equal(state.produced.grain,0); assert.equal(state.produced.knowledge,0); assert.equal(island.population,pop);
  assert.equal(placeBuilding(state,'road',road.x,road.y).ok,true); advance(state,8); assert.ok(state.produced.grain>0); assert.ok(state.produced.knowledge>0); assert.ok(validateSave(state));
});

test('detached construction succeeds with an explicit warning and starts after road connection',()=>{
  const state=createGame(); fund(state); const island=getActiveIsland(state); let spot;
  for(let y=0;y<island.size&&!spot;y++) for(let x=0;x<island.size&&!spot;x++) { const status=getPlacementStatus(state,'house',x,y); if(status.ok&&!status.connected) spot={x,y,status}; }
  assert.ok(spot); assert.ok(spot.status.warnings.length); const home=placeBuilding(state,'house',spot.x,spot.y).building; assert.equal(getBuildingStatus(state,home.id).connected,false); const path=pathToRoad(state,home); assert.ok(path); for(const [x,y] of path) assert.equal(placeBuilding(state,'road',x,y).ok,true); assert.equal(getBuildingStatus(state,home.id).connected,true);
});

test('warehouse capacity is finite per good and pausing storage preserves existing stock',()=>{
  const state=createGame(); const warehouse=build(state,'warehouse'); const island=getActiveIsland(state); assert.equal(getStorageCapacity(state),400); assert.equal(trade(state,'wood','buy',120).ok,true); assert.equal(island.inventory.wood,275);
  const stock=island.inventory.wood; toggleBuilding(state,warehouse.id); assert.equal(getStorageCapacity(state),200); assert.equal(island.inventory.wood,stock); const before=clone(state); assert.equal(trade(state,'wood','buy',1).ok,false); assert.deepEqual(state,before); advance(state,8); assert.equal(island.inventory.wood,stock); assert.equal(getBuildingStatus(state,island.buildings.find(b=>b.type==='lumber').id).reason,'Storage full'); assert.ok(validateSave(state));
});

test('workforce allocation is deterministic, local, tier-specific and released by pausing workplaces',()=>{
  const state=createGame(); for(let n=0;n<7;n++) build(state,'lumber'); const island=getActiveIsland(state); island.population=12;
  const report=getEconomyReport(state),settlers=report.workforce[0]; assert.equal(settlers.available,12); assert.equal(settlers.required,27); assert.equal(settlers.assigned,12); assert.equal(settlers.idle,0); assert.ok(report.statuses.filter(b=>b.workers.required).every(b=>b.efficiency<1));
  const before=state.produced.wood; advance(state,24); assert.ok(state.produced.wood>before); const lumber=island.buildings.find(b=>b.type==='lumber'); toggleBuilding(state,lumber.id); const paused=getBuildingStatus(state,lumber.id); assert.equal(paused.workers.assigned,0); assert.equal(paused.upkeep,0); assert.equal(paused.operating,false); assert.equal(getEconomyReport(state).workforce[0].required,24);
  citizens(state,2); const citizenReport=getEconomyReport(state); assert.equal(citizenReport.workforce[0].available,0); assert.equal(citizenReport.workforce[0].assigned,0); assert.equal(citizenReport.workforce[1].idle,citizenReport.workforce[1].available); assert.ok(validateSave(state));
});

test('unstaffed theater supplies no culture, household service or map coverage',()=>{
  const state=createGame(); fund(state); const island=getActiveIsland(state); for(const home of island.buildings.filter(b=>b.type==='house')) home.tier=3; island.population=48; state.religion={patron:'athena',level:2,devotion:0}; const theater=build(state,'theater');
  assert.ok(validateSave(state)); const status=getBuildingStatus(state,theater.id); assert.equal(status.operating,false); assert.equal(status.reason,'No Citizens workers'); assert.equal(getPlanningOverlay(state).serviceCoverage.filter(cell=>cell.service==='theater').length,0); assert.equal(getCitizenSummary(state)[2].needs.find(need=>need.label==='Theater').satisfied,false);
  const influence=getEmpireStats(state).influence; island.buildings.find(b=>b.type==='house').tier=2; island.population=42; assert.ok(getBuildingStatus(state,theater.id).operating); assert.ok(getPlanningOverlay(state).serviceCoverage.some(cell=>cell.service==='theater')); assert.equal(getEmpireStats(state).influence,influence+17); toggleBuilding(state,theater.id); assert.equal(getEmpireStats(state).influence,influence-3);
});

test('economic reports distinguish required goods, actual consumption, nominal budget and shared treasury movement',()=>{
  const state=createGame(),island=getActiveIsland(state); island.population=0; state.resources.coins=1;
  const report=getEconomyReport(state),before=clone(state); assert.equal(report.balance,-3); assert.equal(report.net.coins,-1); assert.equal(report.demand.coins,1); assert.equal(report.required.coins,3); assert.equal(report.empireNet.coins,-1); advance(state,8); assert.equal(state.resources.coins-before.resources.coins,report.net.coins);
  const starving=createGame(),capital=getActiveIsland(starving); capital.buildings=capital.buildings.filter(b=>b.type!=='farm'); capital.inventory.bread=0; capital.inventory.grain=0; capital.inventory.fish=0; const hungry=getEconomyReport(starving); assert.equal(hungry.demand.bread,0); assert.ok(hungry.required.food>0); assert.ok(hungry.shortages.food>0);
  const workshop=build(starving,'smithy'); capital.inventory.iron=0; const industry=getEconomyReport(starving); assert.equal(industry.statuses.find(b=>b.id===workshop.id).reason,'Waiting for local inputs'); assert.equal(industry.shortages.iron,3); assert.equal(industry.required.iron,3);
});

test('ships require a local operating shipyard and exact paid construction; malformed ports are atomic',()=>{
  const state=createGame(),before=clone(state); assert.equal(buildShip(state).ok,false); assert.equal(buildShip(state,'atlantis').ok,false); assert.deepEqual(state,before); const yard=build(state,'shipyard'); fund(state); const stock=getLocalResources(state); const result=buildShip(state); assert.equal(result.ok,true); for(const [key,amount] of Object.entries(sim.SHIP_COST)) assert.equal(getLocalResources(state)[key],stock[key]-amount); assert.equal(result.ship.routeId,null);
  toggleBuilding(state,yard.id); const paused=clone(state); assert.equal(getShipAvailability(state).available,false); assert.equal(buildShip(state).ok,false); assert.deepEqual(state,paused); assert.ok(validateSave(state));
});

test('merchant routes load only above reserves, enforce capacity, deliver each direction and conserve cargo',()=>{
  const {state,second,ship}=routeFixture(),wood=cargoTotal(state,'wood'),grapes=cargoTotal(state,'grapes'); const result=createTradeRoute(state,routeOptions(ship)); assert.equal(result.ok,true); assert.equal(ship.cargo.wood,50); assert.equal(getActiveIsland(state).inventory.wood,100); assert.equal(ship.remaining,45); assert.equal(getEmpireResources(state).wood,wood-50);
  advance(state,44.5); assert.equal(second.inventory.wood,0); assert.equal(ship.remaining,0.5); const restored=validateSave(state); assert.ok(restored); advance(state,0.5); advance(restored,0.5); assert.deepEqual(restored,state); assert.equal(second.inventory.wood,50); assert.equal(ship.cargo.grapes,40); assert.equal(second.inventory.grapes,80); assert.equal(ship.destinationId,'naxos');
  advance(state,45); assert.equal(cargoTotal(state,'wood'),wood); assert.equal(cargoTotal(state,'grapes'),grapes); assert.ok(validateSave(state));
});

test('full destination warehouses hold cargo through pause, partial unloading and future route edits',()=>{
  const {state,second,ship}=routeFixture(); second.inventory.wood=200; const total=cargoTotal(state,'wood'); const route=createTradeRoute(state,routeOptions(ship)).route; assert.equal(toggleTradeRoute(state,route.id).ok,true); advance(state,45); assert.equal(ship.destinationId,null); assert.equal(ship.islandId,'delos'); assert.equal(ship.cargo.wood,50); assert.equal(cargoTotal(state,'wood'),total);
  second.inventory.wood-=20; const afterSale=total-20; advance(state,1); assert.equal(second.inventory.wood,200); assert.equal(ship.cargo.wood,30); assert.equal(cargoTotal(state,'wood'),afterSale); const restored=validateSave(state); assert.ok(restored); advance(restored,9); assert.equal(restored.ships[0].cargo.wood,30);
  assert.equal(updateTradeRoute(state,route.id,{outbound:{resource:'oil',amount:20,reserve:0},inbound:{resource:'wine',amount:10,reserve:0}}).ok,true); assert.equal(ship.cargo.wood,30); second.inventory.wood-=30; advance(state,1); assert.deepEqual(ship.cargo,{}); assert.equal(ship.destinationId,null); second.inventory.wine=10; assert.equal(toggleTradeRoute(state,route.id).ok,true); assert.equal(ship.destinationId,'naxos'); assert.equal(ship.cargo.wine,10);
});

test('editing route ports at sea preserves current delivery before repositioning',()=>{
  const {state,ship}=routeFixture(); const third=state.islands.find(i=>i.id==='chios');
  // A separate paid colony supplies the third valid endpoint.
  for(const b of getActiveIsland(state).buildings) if(b.type==='shipyard') b.paused=false; fund(state); assert.equal(colonize(state,third.id).ok,true); advance(state,90); for(const b of getActiveIsland(state).buildings) if(!['house','road','harbor'].includes(b.type)) b.paused=true;
  const route=createTradeRoute(state,routeOptions(ship)).route,loaded=ship.cargo.wood; assert.equal(ship.destinationId,'delos'); assert.equal(updateTradeRoute(state,route.id,{fromIslandId:'chios',toIslandId:'naxos'}).ok,true); assert.equal(ship.destinationId,'delos'); assert.equal(ship.cargo.wood,loaded); advance(state,45); assert.equal(ship.islandId,'delos'); assert.equal(ship.destinationId,'chios'); assert.deepEqual(ship.cargo,{}); assert.ok(validateSave(state));
});

test('route edits reject malformed cargo, names, assignment and foreign ports without mutation',()=>{
  const {state,ship}=routeFixture(),options=routeOptions(ship);
  for(const patch of [{name:4},{name:''},{toIslandId:'corinth'},{toIslandId:'naxos'},{shipId:999},{outbound:{resource:'coins',amount:1,reserve:0}},{outbound:{resource:'wood',amount:61,reserve:0}},{outbound:{resource:'wood',amount:1,reserve:-1}},{outbound:{resource:'wood',amount:0,reserve:0},inbound:{resource:'grapes',amount:0,reserve:0}}]) { const before=clone(state); assert.equal(createTradeRoute(state,{...options,...patch}).ok,false); assert.deepEqual(state,before); }
  const route=createTradeRoute(state,options).route; for(const patch of [{name:4},{outbound:{resource:'wood',amount:NaN,reserve:0}},{shipId:2}]) { const before=clone(state); assert.equal(updateTradeRoute(state,route.id,patch).ok,false); assert.deepEqual(state,before); }
  const before=clone(state); assert.equal(createTradeRoute(state,options).ok,false); assert.equal(toggleTradeRoute(state,999).ok,false); assert.deepEqual(state,before);
});

test('ship voyages are invariant to simulation chunking',()=>{
  const {state,ship}=routeFixture(); createTradeRoute(state,routeOptions(ship)); const batched=clone(state); advance(batched,180); for(let n=0;n<180;n++) advance(state,1); assert.deepEqual(state.ships,batched.ships); assert.deepEqual(state.islands,batched.islands); assert.deepEqual(state.resources,batched.resources); assert.deepEqual(state.tradeRoutes,batched.tradeRoutes);
});

test('save validation rejects malformed local cargo, routes, worker progress and footprints atomically',()=>{
  const {state,ship}=routeFixture(); createTradeRoute(state,routeOptions(ship)); const corruptions=[
    s=>{s.ships[0].cargo.wood=61;},s=>{s.ships[0].cargo.coins=1;},s=>{s.ships[0].cargo.wood=-1;},s=>{s.ships[0].remaining=46;},s=>{s.ships[0].remaining=0;},s=>{s.ships[0].destinationId='corinth';},s=>{s.ships[0].destinationId='naxos';},s=>{s.ships[0].routeId=999;},s=>{s.ships[0].duration=5;},s=>{s.nextShipId=1;},s=>{s.nextRouteId=1;},s=>{s.tradeRoutes[0].outbound.amount=61;},s=>{s.tradeRoutes[0].outbound.reserve=-1;},s=>{s.tradeRoutes[0].shipId=999;},s=>{s.tradeRoutes[0].name=3;},s=>{s.tradeRoutes[0].toIslandId='corinth';},s=>{s.tradeRoutes.push(clone(s.tradeRoutes[0]));},s=>{s.islands[0].buildings[0].workProgress=-1;},
  ];
  for(const corrupt of corruptions) { const invalid=clone(state); corrupt(invalid); const before=clone(invalid); assert.equal(validateSave(invalid),null,String(corrupt)); assert.deepEqual(invalid,before); }
});


test('fractional workforce progress carries its remainder instead of discarding labor',()=>{
  const state=createGame(); build(state,'lumber'); const island=getActiveIsland(state); island.population=6; island.happiness=0;
  // Three workplaces require nine Settlers, so each gets exactly two thirds staffing.
  island.buildings.find(b=>b.type==='market').paused=true;
  for(const key of ['bread','fish','grain','wood']) island.inventory[key]=0;
  advance(state,48); assert.equal(island.population,6); assert.equal(state.produced.wood,40); assert.equal(state.produced.grain,32); assert.ok(validateSave(state));
});
