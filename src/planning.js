export function footprintSize(buildingOrType, definitions) {
  return typeof buildingOrType === 'string' ? definitions[buildingOrType]?.size || 1 : buildingOrType?.footprint ?? definitions[buildingOrType?.type]?.size ?? 1;
}
export function footprintTiles(building, definitions) {
  const size = footprintSize(building, definitions), tiles = [];
  for (let dy = 0; dy < size; dy++) for (let dx = 0; dx < size; dx++) tiles.push({ x: building.x + dx, y: building.y + dy });
  return tiles;
}
export function buildingAt(island, x, y, definitions) {
  return island.buildings.find(building => x >= building.x && y >= building.y && x < building.x + footprintSize(building, definitions) && y < building.y + footprintSize(building, definitions));
}
export function islandPlan(island, definitions, tileAt, serviceEligible = () => true) {
  const key = (x, y) => `${x},${y}`;
  const traversable = new Set(), connected = new Set(), queue = [];
  for (const building of island.buildings) {
    if (!['road', 'harbor', 'warehouse'].includes(building.type) || building.paused) continue;
    for (const tile of footprintTiles(building, definitions)) {
      const id = key(tile.x, tile.y); traversable.add(id);
      if (building.type === 'harbor') { connected.add(id); queue.push(tile); }
    }
  }
  for (let index = 0; index < queue.length; index++) {
    const tile = queue[index];
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const x = tile.x + dx, y = tile.y + dy, id = key(x, y);
      if (traversable.has(id) && !connected.has(id)) { connected.add(id); queue.push({ x, y }); }
    }
  }
  const physicalIds = [], connectedIds = [], disconnectedIds = [], legacyIds = [];
  for (const building of island.buildings) {
    const physical = footprintTiles(building, definitions).some(tile => connected.has(key(tile.x, tile.y)) || [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([dx, dy]) => connected.has(key(tile.x + dx, tile.y + dy))));
    if (physical) physicalIds.push(building.id);
    if (building.legacyAccess) legacyIds.push(building.id);
    (physical || building.legacyAccess ? connectedIds : disconnectedIds).push(building.id);
  }
  const serviceCoverage = [], services = {};
  for (const building of island.buildings) {
    const radius = definitions[building.type].serviceRadius;
    if (!radius || building.paused || !connectedIds.includes(building.id) || !serviceEligible(building, connectedIds)) continue;
    const center = (footprintSize(building, definitions) - 1) / 2;
    for (let y = Math.max(0, building.y - radius); y < Math.min(island.size, building.y + radius + 2); y++) for (let x = Math.max(0, building.x - radius); x < Math.min(island.size, building.x + radius + 2); x++) {
      if (Math.hypot(x - building.x - center, y - building.y - center) > radius || !tileAt(x, y, island).buildable) continue;
      serviceCoverage.push({ x, y, service: building.type });
      const id = key(x, y); if (!services[id]) services[id] = new Set(); services[id].add(building.type);
    }
  }
  return {
    connectedRoads: island.buildings.filter(building => building.type === 'road' && connected.has(key(building.x, building.y))).map(({ x, y }) => ({ x, y })),
    connectedBuildingIds: connectedIds, physicalConnectedIds: physicalIds, disconnectedBuildingIds: disconnectedIds, legacyBuildingIds: legacyIds, serviceCoverage,
    hasService(building, type) { return Boolean(services[key(building.x, building.y)]?.has(type) || (building.legacyAccess && island.buildings.some(item => item.type === type && !item.paused && connectedIds.includes(item.id) && serviceEligible(item, connectedIds)))); },
  };
}
