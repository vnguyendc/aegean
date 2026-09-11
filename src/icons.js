const paths = {
  warehouse: '<path d="m2 9 10-6 10 6M4 8v13h16V8M8 21v-9h8v9M8 16h8M3 21h18M10 6h4"/>',
  logistics: '<circle cx="5" cy="5" r="3"/><circle cx="19" cy="19" r="3"/><path d="M8 5h7a4 4 0 0 1 0 8H9a4 4 0 0 0 0 8h7M17 5l3 3-3 3"/>',
  dashboard: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 17v-4m5 4V7m5 10v-7M3 19h18"/>',
  workforce: '<circle cx="8" cy="6" r="3"/><path d="M2 20v-3a6 6 0 0 1 12 0v3M17 5l4 4m-6 4 6-8m-8 16 7-8m-3 8 4-4"/>',
  route: '<circle cx="5" cy="5" r="2"/><circle cx="19" cy="19" r="2"/><path d="M7 5h9a4 4 0 0 1 0 8H8a3 3 0 0 0 0 6h9M14 16l3 3-3 3"/>',
  cargo: '<path d="m3 7 9-5 9 5v11l-9 5-9-5V7zm0 0 9 5 9-5M12 12v11M7 5l10 5v5"/>',
  warning: '<path d="m12 2 10 19H2L12 2zm0 7v5m0 3v1"/>',
  research: '<path d="M3 21h18M5 17h14M6 17V7l6-4 6 4v10M9 8h6m-6 4h6M12 3V1M3 5l2 1m14 0 2-1"/>',
  book: '<path d="M12 5C8 2 3 3 2 4v15c3-2 7-1 10 1 3-2 7-3 10-1V4c-2-1-6-2-10 1zm0 0v15M5 8h4m-4 4h4m6-4h4m-4 4h4"/>',
  flame: '<path d="M13 2c0 6-5 6-3 11-3-1-4-4-4-4-7 11 1 14 6 13 9-1 11-8 7-13-1 3-3 3-3 3 1-5-1-8-3-10zM11 21c-5-3-1-6 1-8 0 3 5 5 2 8"/>',
  devotion: '<path d="M3 21h18M6 18h12l2-6H4l2 6zm6-6c-5-3-2-6 0-10 0 4 7 7 0 10M5 5 3 3m16 2 2-2"/>',
  athena: '<path d="M5 7 3 3l7 2h4l7-2-2 4v9l-7 6-7-6V7zm5 5 2 3 2-3M8 18l4 4 4-4"/><circle cx="8" cy="9" r="3"/><circle cx="16" cy="9" r="3"/><path d="M8 9h.01M16 9h.01"/>',
  demeter: '<path d="M12 22V2m0 7C6 9 5 6 5 4c5 0 7 2 7 5zm0 6c-6 0-8-3-8-5 5 0 8 2 8 5zm0-3c6 0 7-3 7-5-5 0-7 2-7 5zm0 6c6 0 8-3 8-5-5 0-8 2-8 5zM7 22h10"/>',
  poseidon: '<path d="M12 22V2M5 3v6c0 5 14 5 14 0V3M3 5l2-3 2 3m3-1 2-3 2 3m3 1 2-3 2 3M2 18c3-3 5 3 8 0m4 0c3-3 5 3 8 0"/>',
  apollo: '<path d="M5 5c5 0 4 5 2 9-2 8 12 8 10 0-2-4-3-9 2-9M6 11h12M10 11v8m4-8v8M9 22h6M12 1v3m-5-2 1 2m9-2-1 2"/><circle cx="12" cy="7" r="2"/>',
  fish: '<path d="M3 12c5-8 12-8 17 0-5 8-12 8-17 0zm1 0-3-5v10l3-5M13 7c-2 3-2 7 0 10M16 11h.01"/>',
  clay: '<path d="m3 14 5-6 7 1 5 5-2 6H5zM8 8l3 6 9 0M11 14l-1 6M11 3l1 3m5-2-1 3"/>',
  pottery: '<path d="M9 3h6m-5 0v5c-2 2-4 3-4 7s2 6 6 6 6-2 6-6-2-5-4-7V3M6 12h12M7 17h10M6 10C0 7 1 16 6 16m12-6c6-3 5 6 0 6"/>',
  grapes: '<path d="M12 7V3m0 2c3-4 7-3 8-2-2 4-5 5-8 2"/><circle cx="8" cy="9" r="3"/><circle cx="15" cy="9" r="3"/><circle cx="7" cy="15" r="3"/><circle cx="14" cy="15" r="3"/><circle cx="11" cy="20" r="2.5"/>',
  wine: '<path d="M8 3h8l1 7a5 5 0 0 1-10 0l1-7zm4 12v6m-4 0h8M7 8h10"/>',
  iron: '<path d="m3 15 4-7h10l4 7-5 5H8zm4-7 5 6 5-6M3 15l9-1 9 1m-9-1v6"/>',
  tools: '<path d="m4 20 10-10M3 19l2 2M10 5l4-3 7 7-3 4zM4 3l4 4m8 9 5 5m-6-4 2-2M3 3l1 4 3 1 1-1-1-3z"/>',
  knowledge: '<path d="M12 5C8 2 3 3 2 4v15c3-2 7-1 10 1 3-2 7-3 10-1V4c-2-1-6-2-10 1zm0 0v15M5 8h4m-4 4h4m6-4h4m-4 4h4"/>',
  fisher: '<path d="M4 21V4l13 3M4 12h8m5-5v7m0 0c-4 0-4 6 0 6s4-6 0-6zM2 21h8m5-6 2-3 2 3"/>',
  claypit: '<path d="m2 17 6-4 6 4 8-5M2 21h20M13 3l-4 8m-2 0 5 3M16 4l5 5-4 4-5-5z"/>',
  potter: '<path d="M9 3h6m-5 0v4C1 12 5 21 12 21s11-9 2-14V3M5 13h14M8 17h8M6 9C0 6 1 16 5 15"/>',
  vineyard: '<path d="M3 21V5m9 16V3m9 18V5M3 7h18M3 15h18m-7-7v4"/><circle cx="10" cy="11" r="2"/><circle cx="15" cy="11" r="2"/><circle cx="12.5" cy="15" r="2"/>',
  winery: '<path d="M4 21V9l8-6 8 6v12M2 21h20M9 12h6l1 4a4 4 0 0 1-8 0l1-4zm3-6v3"/>',
  mine: '<path d="m2 21 5-15 7-3 8 18H2zm5 0V11l5-3 5 3v10M9 21v-7h6v7M3 17h3m12-3h2"/>',
  smithy: '<path d="M3 13h18l-5 5H8zm6 5-2 3h10l-2-3M9 9l8-7m-3-1 5 5M4 3l2 5 2-3 2 4"/>',
  school: '<path d="m2 9 10-6 10 6H2zm2 3v7m5-7v7m6-7v7m5-7v7M2 21h20M10 6h4"/>',
  theater: '<path d="M2 8c0 16 20 16 20 0M5 8c0 12 14 12 14 0M8 8c0 8 8 8 8 0M2 8h6m8 0h6M7 3h10v3H7z"/>',
  barracks: '<path d="M3 21V8h4v3h3V8h4v3h3V8h4v13H3zm7 0v-6h4v6M12 8V2l7 2-7 2"/>',
  shipyard: '<path d="M3 16c1 6 17 6 18 0H3zm2 0V3h14v13M5 3l7 6 7-6M12 9v5M1 23h22"/>',
  monument: '<path d="M5 21h14v-4H5zm3-4 2-9h4l2 9M12 8V5m-3 0h6M18 17V3M17 3l1-2 1 2"/><circle cx="12" cy="3" r="2"/>',
  map: '<path d="m2 5 6-3 8 3 6-3v17l-6 3-8-3-6 3V5zm6-3v17m8-14v17M11 8l2 3-2 2 2 3"/>',
  flag: '<path d="M5 22V3m0 0c6-4 8 4 15 0v11c-7 4-9-4-15 0M2 22h6"/>',
  crown: '<path d="m3 6 5 5 4-8 4 8 5-5-3 13H6L3 6zm3 10h12M6 22h12"/>',
  diplomacy: '<path d="m2 12 5-6 4 1 3-1 8 7-5 6-4 2-7-6-4-3zm5-6 5 4 3-1M6 15l3-3 7 6M2 8l3-4m14 0 3 4"/>',
  shield: '<path d="m12 2 9 4-1 9-8 7-8-7-1-9 9-4zm0 0v20m-8-9h16"/>',
  ship: '<path d="m2 17 5 5h11l4-7-20 2zm10-1V2m-2 2-7 9h7V4zm5 1v8h6l-6-8z"/>',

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

export function deitySymbol(id) {
  const colors = { athena: '#294e58', demeter: '#506044', poseidon: '#2c6274', apollo: '#705638' };
  const deity = Object.hasOwn(colors, id) ? id : 'athena';
  return `<svg class="deity-symbol" viewBox="0 0 80 80" fill="none" aria-hidden="true"><circle cx="40" cy="40" r="38" fill="${colors[deity]}"/><circle cx="40" cy="40" r="34" stroke="#c6b583" stroke-opacity=".65"/><path d="m13 29-2 11 3 12m53-23 2 11-3 12M33 70h14" stroke="#dbc78d" stroke-opacity=".55"/><g transform="translate(19 18) scale(1.75)" stroke="#e5d6a6" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round">${paths[deity]}</g></svg>`;
}

const cardArt = {
  warehouse: '<path d="m7 46 43-25 44 25-44 22z" fill="#b5ad87"/><path d="m19 31 30-15 30 15v24L49 70 19 55z" fill="#e9ddbb"/><path d="m49 46 30-15v24L49 70z" fill="#bec5a7"/><path d="m14 30 33-24 37 24-34 18z" fill="#bd8455"/><path d="m26 43 16 8v16l-16-8zm31 7 15-8v16l-15 8z" fill="#587b70"/><path d="m67 58 11-6 11 6v9l-11 6-11-6z" fill="#b89662"/><path d="m67 58 11-6 11 6-11 6z" fill="#d5b980"/><path d="m68 59 10 12 10-12" fill="none" stroke="#8b7954"/><path d="M16 49V20l11 5v11l-11-5z" fill="#649b8d" stroke="#947e55"/>',
  fisher: '<path d="m9 45 46-23 36 23-47 21z" fill="#739d92"/><path d="m15 41 45-23 24 14-45 23z" fill="#baa575"/><path d="M23 33V17l19-9 17 10v17L41 46z" fill="#e4dbc0"/><path d="m19 18 20-16 24 14-21 12z" fill="#568c8b"/><path d="M72 42V12l18 7M72 17l14 6-2 18-12-6z" fill="#bfd4b866" stroke="#acba95"/><path d="m58 49 12-5 9 4-10 6z" fill="#aec3b5"/>',
  claypit: '<path d="m7 43 43-25 43 25-44 24z" fill="#b2966e"/><path d="m17 41 33-18 30 18-32 18z" fill="#d0a179"/><path d="m28 42 21-12 18 10-20 12z" fill="#946f54"/><path d="m62 48 13-7 13 7v9l-13 7-13-7z" fill="#bc835b"/><path d="m62 48 13-7 13 7-13 7z" fill="#d8a578"/><path d="m21 45 16-31m-5-2 11 5-5 9-11-4z" fill="#aeb5a0" stroke="#7d7050"/>',
  potter: '<path d="m7 45 43-24 43 24-44 22z" fill="#b4ac82"/><path d="m17 31 22-11 23 12v22L39 66 17 53z" fill="#e5d6b5"/><path d="m12 29 25-21 29 23-25 14z" fill="#bd7854"/><path d="M58 48c-5-29 27-30 27-1l-2 9-20 3z" fill="#c58d61"/><path d="M69 22V5h7v21" fill="#ac7852"/><ellipse cx="73" cy="50" rx="5" ry="7" fill="#594c35"/><g fill="#b66c4b"><ellipse cx="34" cy="56" rx="6" ry="8"/><ellipse cx="49" cy="60" rx="5" ry="7"/></g>',
  vineyard: '<path d="m6 41 47-27 41 24-48 28z" fill="#a8a579"/><g stroke="#8a7650" stroke-width="2"><path d="M18 44V27m12 23V33m12 23V39m0-9V13m12 23V19m12 23V25m0-6V3m12 23V9m12 23V15"/></g><g stroke="#758c5a" stroke-width="8"><path d="m17 30 27 14m-3-26 26 15m-2-25 26 14"/></g><g fill="#785e80"><circle cx="22" cy="35" r="3"/><circle cx="38" cy="43" r="3"/><circle cx="46" cy="24" r="3"/><circle cx="62" cy="32" r="3"/><circle cx="73" cy="17" r="3"/><circle cx="86" cy="24" r="3"/></g>',
  winery: '<path d="m7 45 43-24 43 24-44 22z" fill="#a8ad81"/><path d="m19 30 26-13 26 14v25L45 69 19 54z" fill="#e3d5b5"/><path d="m15 28 27-22 34 24-30 16z" fill="#9d675f"/><path d="m45 42 26-11v25L45 69z" fill="#c8c1a3"/><path d="M69 50V31m-9-7 20 10" stroke="#86704d" stroke-width="4"/><ellipse cx="70" cy="51" rx="12" ry="7" fill="#897658"/><ellipse cx="70" cy="47" rx="10" ry="4" fill="#80677e"/><ellipse cx="34" cy="56" rx="6" ry="9" fill="#bc8659"/>',
  mine: '<path d="m6 46 19-28L51 5l29 19 15 26-43 18z" fill="#7e8b7c"/><path d="m6 46 19-28L51 5l-6 31 7 32z" fill="#a5ae93"/><path d="m52 58 2-25 12-7 13 13v11z" fill="#354d44"/><path d="m51 57 1-25 15-9 15 15v10" fill="none" stroke="#b09063" stroke-width="5"/><path d="m70 58 12-6 12 6v8H77z" fill="#9c8a67"/><path d="m72 57 5-7 10 1 5 7z" fill="#707d70"/>',
  smithy: '<path d="m7 45 43-24 43 24-44 22z" fill="#aaac86"/><path d="m16 30 23-12 26 14v25L39 68 16 54z" fill="#d9cfb0"/><path d="m12 29 26-23 31 24-29 17z" fill="#876d56"/><path d="m63 47 19-10 11 7v16L75 68 63 59z" fill="#859482"/><path d="M80 39V10l10 5v29" fill="#9b9e86"/><ellipse cx="73" cy="44" rx="10" ry="5" fill="#5e513b"/><path d="m66 43 3-13 5 8 6-15 2 20z" fill="#e7b45f"/><path d="m29 56 20-2-5 7H34z" fill="#769389"/>',
  school: '<path d="m6 47 44-25 44 25-44 21z" fill="#b6b18a"/><path d="m20 29 27-14 32 17v25L47 70 20 55z" fill="#d9d4b8"/><path d="m16 28 28-22 40 24-34 16z" fill="#bb7956"/><path d="M23 35v22m9-18v23m9-18v21m19-25v22m11-27v22" stroke="#f9eccb" stroke-width="5"/><path d="m65 55 10-5 12 6-11 6z" fill="#fff0cf"/><path d="m75 50 1 12" stroke="#c4ad7a"/>',
  theater: '<ellipse cx="50" cy="43" rx="43" ry="21" fill="#b8b18b"/><path d="M10 24c-9 48 88 48 81 0M18 26c-6 37 71 37 66 0M26 28c-5 27 55 27 50 0M34 30c-3 18 38 18 34 0" fill="none" stroke="#e2d5b0" stroke-width="7"/><ellipse cx="51" cy="33" rx="15" ry="7" fill="#c6b07c"/><path d="m31 23 22-10 22 11v7l-22 9-22-10z" fill="#d4c6a0"/><path d="m31 23 22-10 22 11-22 10z" fill="#f3e4ba"/>',
  barracks: '<path d="m7 44 42-23 44 24-44 22z" fill="#aaa582"/><path d="m22 28 24-13 27 14v27L46 68 22 54z" fill="#dad0ac"/><path d="m17 27 29-20 32 23-32 16z" fill="#a45e4b"/><path d="m9 42 27 14v12L9 54zm27 14 51-26v12L36 68z" fill="#bdbd9f"/><path d="m11 39 26 13 49-25" fill="none" stroke="#ede0b7" stroke-width="6" stroke-dasharray="7 4"/><path d="M18 41V3l21 10-2 16-19-9z" fill="#a05043" stroke="#ad9565"/><ellipse cx="65" cy="47" rx="5" ry="7" fill="#c19c59"/>',
  shipyard: '<path d="m6 45 43-26 44 25-44 23z" fill="#b5a175"/><path d="m16 40 38-19 32 16-11 16-40 12z" fill="#856b49"/><path d="m20 36 13 17 12-7m-15-15 13 17 12-7m-15-15 13 17 12-7m-15-15 13 17 12-7" fill="none" stroke="#d6b783" stroke-width="4"/><path d="M15 43V16L60 2l30 15v28M15 16l15 21M60 3v27" fill="none" stroke="#9c8255" stroke-width="4"/>',
  monument: '<path d="m8 47 42-24 43 24-43 21z" fill="#b7b58f"/><path d="m29 40 22-11 22 11v13L51 65 29 52z" fill="#d6caa8"/><path d="m37 32 14-7 14 7v16l-14 8-14-8z" fill="#f0e2be"/><path d="m42 34 2-21 12-2 7 23z" fill="#769183"/><ellipse cx="50" cy="8" rx="6" ry="7" fill="#a1ad89"/><path d="m42 5 3-5h11l3 7" fill="#5e7d72"/><ellipse cx="63" cy="25" rx="8" ry="11" fill="#9ca982"/><path d="M36 36V0" stroke="#a2a16e" stroke-width="2"/>',
};

export function buildingArt(type) {
  if (cardArt[type]) return `<svg viewBox="0 0 100 68" aria-hidden="true">${cardArt[type]}</svg>`;
  const green = ['lumber', 'olive'].includes(type);
  const field = type === 'farm';
  const temple = type === 'temple';
  const civic = type === 'market';
  if(type === 'road') return '<svg viewBox="0 0 100 68" aria-hidden="true"><path d="m5 38 45-24 45 24-45 24z" fill="#ded0ac"/><path d="m35 22 15-8 29 15-15 8z" fill="#e9dcba"/><path d="M35 22l45 24M20 30l45 24M79.25 29.6l-15 8M50.75 30.4l-15 8M49.25 45.6l-15 8" fill="none" stroke="#b5a17e" stroke-opacity=".45" stroke-width=".8"/></svg>';
  if(green) return `<svg viewBox="0 0 100 68" aria-hidden="true"><path d="m8 45 45-24 39 23-45 24z" fill="#a7b182"/><path d="M32 50V29m29 30V33m17 14V24" stroke="#745639" stroke-width="4"/><g fill="${type === 'olive' ? '#6f9165':'#406f59'}"><ellipse cx="31" cy="28" rx="15" ry="13"/><ellipse cx="61" cy="31" rx="18" ry="16"/><ellipse cx="77" cy="23" rx="11" ry="11"/></g><g fill="#9bad72"><ellipse cx="27" cy="23" rx="10" ry="8"/><ellipse cx="56" cy="24" rx="12" ry="9"/></g></svg>`;
  if(field) return '<svg viewBox="0 0 100 68" aria-hidden="true"><path d="m6 41 47-27 41 24-48 28z" fill="#a8ad74"/><path d="m12 39 35 20 38-22-35-20z" fill="#b89646"/><g stroke="#ebcf72" stroke-width="4"><path d="m22 39 29-16m-20 22 29-16m-20 22 29-16m-20 22 29-16"/></g><path d="m65 32 12-7 14 8v17l-13 8-13-8z" fill="#e0d7b4"/><path d="m61 32 13-16 19 16-14 8z" fill="#be7050"/></svg>';
  if(type === 'quarry') return '<svg viewBox="0 0 100 68" aria-hidden="true"><path d="m6 45 43-24 44 25-44 21z" fill="#a7ad88"/><path d="m15 43 9-21 17-5 12 21-7 17z" fill="#9d9e91"/><path d="m24 22 17-5 12 21-15-6z" fill="#d5d4bf"/><path d="m50 53 2-21 24-8 12 26-21 13z" fill="#b0ae9b"/><path d="m52 32 24-8 12 26-21-10z" fill="#e6dec8"/></svg>';
  return `<svg viewBox="0 0 100 68" aria-hidden="true"><path d="m6 46 44-24 44 24-44 22z" fill="#b4b48c"/><path d="m24 32 27-15 28 16v23L51 68 24 52z" fill="#ece3c9"/><path d="m51 45 28-16v27L51 68z" fill="#d0c8ac"/><path d="m19 31 30-23 35 22-32 18z" fill="${civic ? '#4c9294':'#bd6d50'}"/><path d="m49 8 35 22-32 18z" fill="${civic ? '#367c84':'#994d3b'}"/>${temple ? '<path d="m18 32 31-22 36 20-33 14z" fill="#ddd0a8"/><path d="M28 37v16m9-10v15m27-17v18m10-24v18" stroke="#fbf3dc" stroke-width="5"/>' : '<path d="M35 44v13l9 5V49z" fill="#52605a"/><path d="m61 47 7-4v8l-7 4z" fill="#536e70"/>'}${type === 'bakery' ? '<path d="M64 19V4l8 4v16z" fill="#d9ccae"/>' : ''}${type === 'press' ? '<ellipse cx="69" cy="55" rx="7" ry="9" fill="#b07b46"/>' : ''}</svg>`;
}

export function rulerPortrait(id) {
  const palettes = {
    pericles: { sea: '#254e55', robe: '#648e89', fold: '#406a68', hair: '#656359', metal: '#bdb998' },
    leonidas: { sea: '#573e38', robe: '#a05b48', fold: '#7d4338', hair: '#4d4d42', metal: '#b99a60' },
    themistocles: { sea: '#284c62', robe: '#537a93', fold: '#345a71', hair: '#4c554c', metal: '#b8ab79' },
    artemisia: { sea: '#584853', robe: '#9b7582', fold: '#785b6d', hair: '#4a4942', metal: '#c5ad73' },
  };
  const c = palettes[id] || palettes.pericles;
  const helmet = id === 'pericles' || id === 'leonidas';
  const female = id === 'artemisia';
  const head = female ? '<path d="M48 31c-2-18 39-25 43 4l-2 28 6 20-22 6-28-15 3-43z" fill="#4a4942"/>' : '<path d="M48 33c0-26 37-29 41-3l-2 32-8 13-25-6z" fill="'+c.hair+'"/>';
  const hair = female ? '<path d="M52 27c5-15 27-17 32 5l-7-5-8-8-9 11-8 3z" fill="#5f5c4e"/><path d="M48 36c-4 14-2 24 5 31M86 37c5 17-2 33 5 42" fill="none" stroke="#72705c" stroke-width="3"/><path d="m51 25 16-7 18 7-2 5-16-7-15 7z" fill="#cbb784"/><circle cx="67" cy="21" r="3" fill="#f0d5a0"/>' : helmet ? `<path d="M46 31c-2-25 40-32 44-2l-3 12-12-9-25 9z" fill="${c.metal}"/><path d="M49 28c5-16 29-21 37-2L75 23 61 27z" fill="#e1d2a9"/><path d="m48 36 10-6 1 21-7 6zM83 33l4 4-2 21-6-7z" fill="${c.metal}"/>${id === 'leonidas' ? '<path d="M47 22c6-26 31-27 44-11l-2 12c-10-15-29-11-41 7z" fill="#ae6653"/><path d="M50 19c7-16 24-19 36-9" fill="none" stroke="#d1906a" stroke-width="3"/>' : '<path d="M67 7v14m-10 1 22-6" stroke="#a5a486" stroke-width="2"/>'}` : '<path d="M48 38c-3-17 7-23 19-24 16-1 24 10 21 24l-8-10-8 4-8-7-10 9z" fill="#4c554c"/><path d="M52 25c9-9 21-9 29 0m-17-9 4 12" fill="none" stroke="#747568" stroke-width="3"/>';
  const beard = female ? '<path d="m64 55 5 1 5-2" fill="none" stroke="#ac7d62" stroke-width="1.5"/>' : `<path d="M53 47c3 4 6 7 12 4l7 2 10-6-2 15-12 9-12-7z" fill="${c.hair}"/><path d="m60 57 7 4 9-6m-17 6 9 4 8-6" fill="none" stroke="#8a8672" stroke-width="1.4"/><path d="m62 52 7 2 6-2" fill="none" stroke="#b8a181" stroke-width="1.4"/>`;
  return `<svg class="ruler-portrait" viewBox="0 0 136 136" fill="none" aria-hidden="true"><circle cx="68" cy="68" r="65" fill="${c.sea}"/><circle cx="68" cy="68" r="61" stroke="#c8b57e" stroke-opacity=".5"/><path d="M32 100C15 76 19 44 35 29m69 71c18-26 12-57-3-71" stroke="#cbb67f" stroke-opacity=".5"/><g fill="#cbb67f" opacity=".45"><path d="m27 84-10-7 2 11 12 5zm-4-18-8-10 1 12 8 7zm2-19-5-9-1 11 4 7zm7-15-1-10-6 10 1 7zm77 52 10-7-2 11-12 5zm4-18 8-10-1 12-8 7zm-2-19 5-9 1 11-4 7zm-7-15 1-10 6 10-1 7z"/></g>${head}<path d="M56 58v21l-21 9-9 25c25 19 60 20 85 0l-11-25-22-10V57z" fill="#c9b394"/><path d="m56 64 11 9 12-9v12l-11 9-12-9z" fill="#ad9274"/><path d="M51 79 33 87l-9 27c25 20 62 21 89-1L101 87 80 78 66 95z" fill="${c.robe}"/><path d="m49 80 17 20 14-22 17 8-17 35-35-33z" fill="#dfd4b3"/><path d="m54 86 14 15 21-17-16 30m-37-16 14 26m45-29-8 29" stroke="${c.fold}" stroke-opacity=".75" stroke-width="3"/><path d="M51 29c3-12 27-15 33 0l-1 22-6 12-10 6-11-8-6-16z" fill="#d8c2a0"/><path d="m72 29 10-3 1 25-6 12-10 6 5-16z" fill="#bea582"/><path d="m65 37 4 12-5 2" stroke="#ad9273" stroke-width="1.5"/><path d="m55 36 8-1m10 0 7 2" stroke="#6e6b56" stroke-width="2"/><path d="M58 39h3m14 1h3" stroke="#4c574d" stroke-width="2"/>${beard}${hair}${female ? '<ellipse cx="50" cy="48" rx="2" ry="4" stroke="#d5bd7e" stroke-width="2"/>' : ''}<circle cx="91" cy="88" r="4" fill="${c.metal}"/><circle cx="91" cy="88" r="1.7" fill="#ebd8a4"/><path d="M47 122h43" stroke="#cbb67f" stroke-width="1.5"/></svg>`;
}
