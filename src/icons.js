const paths = {
  coins: '<circle cx="12" cy="12" r="8"/><path d="M14.5 8.5h-4a2 2 0 0 0 0 4h3a2 2 0 0 1 0 4h-4M12 6v12"/>',
  wood: '<path d="m5 13 8-8 6 6-8 8zM7 11l6 6M12 6l6 6"/><ellipse cx="8" cy="16" rx="4" ry="3" transform="rotate(45 8 16)"/>',
  stone: '<path d="m4 10 5-5h8l4 8-5 6H6l-3-5zM4 10l9 2 4-7M13 12l3 7"/>',
  grain: '<path d="M12 21V4m0 12c-6 0-7-3-7-5 5 0 7 3 7 5zm0-6c-5 0-6-3-6-5 4 0 6 2 6 5zm0 9c6 0 7-3 7-5-5 0-7 3-7 5zm0-6c5 0 6-3 6-5-4 0-6 2-6 5z"/>',
  bread: '<path d="M3 14c0-6 4-9 10-9s8 4 8 8l-3 5H6zM8 8l2 4m3-5 2 4M6 18h12"/>',
  olives: '<path d="m6 21 9-17M11 13C5 13 4 8 5 6c5 0 7 3 6 7zm3-4c1-5 5-6 7-5-1 5-4 7-7 5z"/><ellipse cx="15" cy="16" rx="3" ry="4" transform="rotate(30 15 16)"/>',
  oil: '<path d="M9 3h6M10 3v5c-4 2-5 5-4 9s11 4 12 0-1-7-4-9V3M7 13h10M9 20h6"/>',
  people: '<circle cx="10" cy="7" r="3"/><path d="M4 21v-3a6 6 0 0 1 12 0v3M17 5a3 3 0 0 1 0 6m2 4a5 5 0 0 1 2 6"/>',
  happy: '<circle cx="12" cy="12" r="9"/><path d="M8 14c2 3 6 3 8 0M8 9h.01M16 9h.01"/>',
  house: '<path d="m3 11 9-8 9 8M5 10v11h14V10M10 21v-7h4v7"/>',
  road: '<path d="m7 3-4 18M17 3l4 18M12 3v3m0 4v3m0 4v4"/>',
  lumber: '<path d="m12 2-7 9h4l-5 6h6v5h4v-5h6l-5-6h4z"/>',
  quarry: '<path d="m3 17 5-8 6 2 3-6 5 13H3zM8 9l3 9m3-7 3 7"/>',
  farm: '<path d="M3 21h18M7 21v-9m10 9v-9M3 12l9-9 9 9H3zm8 9v-6h3v6"/>',
  bakery: '<path d="M4 21V9h16v12M3 9l3-5h12l3 5M8 21v-7h8v7M9 2V1m6 1V1"/>',
  olive: '<path d="M12 22v-9M7 15C-1 13 4 3 10 5c5-6 13 1 10 6 3 6-7 9-9 3M12 17l5-6M12 14 8 9"/>',
  press: '<path d="M6 3v18m12-18v18M4 4h16M8 10h8v8H8zM12 4v6M4 21h16"/>',
  market: '<path d="M3 10h18l-3-6H6zM5 10v11h14V10M3 10c0 4 4 4 5 0 0 4 7 4 8 0 0 4 5 4 5 0M9 21v-6h6v6"/>',
  temple: '<path d="m2 8 10-6 10 6H2zm2 3v8m5-8v8m6-8v8m5-8v8M2 22h20M3 19h18"/>',
  harbor: '<path d="M12 3v15M7 8h10M3 13c0 10 18 10 18 0M3 13l-2 3m2-3 3 2m15-2 2 3m-2-3-3 2"/><circle cx="12" cy="4" r="2"/>',
  trade: '<path d="M3 7h17l-4-4m4 14H3l4 4M20 7l-4 4M3 17l4-4"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4 3v2M12 18h.01"/>',
  save: '<path d="M4 3h13l4 4v14H3V3zM7 3v6h10V3M7 21v-8h10v8"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  play: '<path d="m8 4 12 8-12 8z"/>',
  speed: '<path d="m3 5 9 7-9 7zm10 0 9 7-9 7z"/>',
  grid: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m16 8-2 6-6 2 2-6z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  laurel: '<path d="M9 22C0 15 2 6 8 2M6 15c-5 0-5-4-5-4m4-1C1 8 3 5 3 5m3 1C4 3 7 1 7 1M15 22c9-7 7-16 1-20m2 13c5 0 5-4 5-4m-4-1c4-2 2-5 2-5m-3 1c2-3-1-5-1-5"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
  demolish: '<path d="m4 20 10-10M10 6l4-4 8 8-4 4zM3 21l-1-1 7-7 3 3z"/>',
};
export function icon(name, className = '') {
  return `<svg class="icon ${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.temple}</svg>`;
}
export function buildingArt(type) {
  const green = ['lumber', 'olive'].includes(type);
  const field = type === 'farm';
  const temple = type === 'temple';
  const civic = type === 'market';
  if(type === 'road') return '<svg viewBox="0 0 100 68" aria-hidden="true"><path d="m5 40 49-28 42 23-50 29z" fill="#94a679"/><path d="m21 48 49-28 14 8-49 28z" fill="#dbceb0"/><path d="m42 20 13-7 41 24-13 8z" fill="#d2c3a1"/><path d="m28 45 6 4m8-12 6 4m8-12 6 4m8-12 6 4" stroke="#bcad8b"/></svg>';
  if(green) return `<svg viewBox="0 0 100 68" aria-hidden="true"><path d="m8 45 45-24 39 23-45 24z" fill="#a7b182"/><path d="M32 50V29m29 30V33m17 14V24" stroke="#745639" stroke-width="4"/><g fill="${type === 'olive' ? '#6f9165':'406f59'}"><ellipse cx="31" cy="28" rx="15" ry="13"/><ellipse cx="61" cy="31" rx="18" ry="16"/><ellipse cx="77" cy="23" rx="11" ry="11"/></g><g fill="#9bad72"><ellipse cx="27" cy="23" rx="10" ry="8"/><ellipse cx="56" cy="24" rx="12" ry="9"/></g></svg>`;
  if(field) return '<svg viewBox="0 0 100 68" aria-hidden="true"><path d="m6 41 47-27 41 24-48 28z" fill="#a8ad74"/><path d="m12 39 35 20 38-22-35-20z" fill="#b89646"/><g stroke="#ebcf72" stroke-width="4"><path d="m22 39 29-16m-20 22 29-16m-20 22 29-16m-20 22 29-16"/></g><path d="m65 32 12-7 14 8v17l-13 8-13-8z" fill="#e0d7b4"/><path d="m61 32 13-16 19 16-14 8z" fill="#be7050"/></svg>';
  if(type === 'quarry') return '<svg viewBox="0 0 100 68" aria-hidden="true"><path d="m6 45 43-24 44 25-44 21z" fill="#a7ad88"/><path d="m15 43 9-21 17-5 12 21-7 17z" fill="#9d9e91"/><path d="m24 22 17-5 12 21-15-6z" fill="#d5d4bf"/><path d="m50 53 2-21 24-8 12 26-21 13z" fill="#b0ae9b"/><path d="m52 32 24-8 12 26-21-10z" fill="#e6dec8"/></svg>';
  return `<svg viewBox="0 0 100 68" aria-hidden="true"><path d="m6 46 44-24 44 24-44 22z" fill="#b4b48c"/><path d="m24 32 27-15 28 16v23L51 68 24 52z" fill="#ece3c9"/><path d="m51 45 28-16v27L51 68z" fill="#d0c8ac"/><path d="m19 31 30-23 35 22-32 18z" fill="${civic ? '#4c9294':'#bd6d50'}"/><path d="m49 8 35 22-32 18z" fill="${civic ? '#367c84':'#994d3b'}"/>${temple ? '<path d="m18 32 31-22 36 20-33 14z" fill="#ddd0a8"/><path d="M28 37v16m9-10v15m27-17v18m10-24v18" stroke="#fbf3dc" stroke-width="5"/>' : '<path d="M35 44v13l9 5V49z" fill="#52605a"/><path d="m61 47 7-4v8l-7 4z" fill="#536e70"/>'}${type === 'bakery' ? '<path d="M64 19V4l8 4v16z" fill="#d9ccae"/>' : ''}${type === 'press' ? '<ellipse cx="69" cy="55" rx="7" ry="9" fill="#b07b46"/>' : ''}</svg>`;
}
