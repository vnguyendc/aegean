export const PHYSICAL_RESOURCES = ['wood', 'stone', 'grain', 'bread', 'olives', 'oil', 'fish', 'clay', 'pottery', 'grapes', 'wine', 'iron', 'tools'];
export const SHIP_CAPACITY = 60;
export const SHIP_COST = { coins: 250, wood: 40, tools: 12 };
export const SHIPPING_TIME = 45;
export const emptyInventory = () => Object.fromEntries(PHYSICAL_RESOURCES.map(key => [key, 0]));
export function specialization(island) {
  const traits = {
    naxos: [['grain', 'olives'], ['stone', 'clay']], corinth: [['grain'], ['stone', 'clay', 'iron']],
    rhodes: [['olives', 'grapes'], ['stone']], paros: [['grain'], ['stone', 'clay', 'iron']],
    melos: [['olives'], ['stone', 'iron']], delos: [['grain', 'grapes'], ['stone', 'clay']], chios: [['grain', 'olives', 'grapes'], ['stone']],
  };
  const [crops, deposits] = traits[island.id] || traits.naxos;
  const fertilities = [...crops];
  // The core resource guarantees remain stable; seeds add a secondary fertility.
  if (island.id !== 'naxos' && island.seed % 3 === 1 && !fertilities.includes('grain')) fertilities.push('grain');
  return { fertilities, deposits: [...deposits], description: `Fertile for ${fertilities.join(', ')}. Deposits of ${deposits.join(', ')}.` };
}
export function allocateWorkforce(census, buildings, definitions, connectedIds) {
  const available = [0, 0, 0, 0], required = [0, 0, 0, 0];
  for (const home of census) if (connectedIds.includes(home.building.id)) available[home.building.tier || 1] += home.population;
  for (const building of buildings) {
    const workers = definitions[building.type].workforce;
    if (workers && !building.paused && connectedIds.includes(building.id)) required[workers.tier] += workers.required;
  }
  const ratios = [1, 1, 1, 1];
  for (const tier of [3, 2, 1]) {
    const ownSupply = available[tier];
    ratios[tier] = required[tier] ? Math.min(1, ownSupply / required[tier]) : 1;
  }
  return { ratios, rows: [1, 2, 3].map(tier => ({ tier, available: available[tier], required: required[tier], assigned: Math.min(required[tier], required[tier] * ratios[tier]), idle: Math.max(0, available[tier] - required[tier]) })) };
}
