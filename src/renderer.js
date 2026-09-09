import { getTile, BUILDINGS } from './simulation.js';

const SIZE = 24;
const TW = 76;
const TH = 38;
const RISE = 13;
const CENTER = (SIZE - 1) / 2;
const TAU = Math.PI * 2;

function random(x, y = 0, n = 0) {
  const v = Math.sin(x * 127.1 + y * 311.7 + n * 74.7) * 43758.5453;
  return v - Math.floor(v);
}

function polygon(ctx, points, fill, stroke, width = 1) {
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
}

function line(ctx, points, color, width = 1) {
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fillStyle = color;
  ctx.fill();
}

function diamond(ctx, x, y, w, h, fill, stroke, width) {
  polygon(ctx, [[x, y - h], [x + w, y], [x, y + h], [x - w, y]], fill, stroke, width);
}

function worldPoint(x, y) {
  return { x: (x - y) * TW / 2, y: (x + y - CENTER * 2) * TH / 2 - RISE };
}

function tileAt(x, y) {
  if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return { terrain: 'water', buildable: false };
  return getTile(x, y) || { terrain: 'water', buildable: false };
}

function block(ctx, x, y, w, d, h, top = '#eee4cb', left = '#ede4ce', right = '#b7b7a3') {
  polygon(ctx, [[x - w, y], [x, y + d], [x, y + d - h], [x - w, y - h]], left);
  polygon(ctx, [[x, y + d], [x + w, y], [x + w, y - h], [x, y + d - h]], right);
  diamond(ctx, x, y - h, w, d, top);
}

function facade(ctx, x, y, w, d, h, side, u, openingWidth, openingHeight, color) {
  const sign = side === 'left' ? -1 : 1;
  const x1 = x + sign * w * (1 - u);
  const x2 = x + sign * w * (1 - u - openingWidth);
  const y1 = y + d * u - h;
  const y2 = y + d * (u + openingWidth) - h;
  polygon(ctx, [[x1, y1], [x2, y2], [x2, y2 + openingHeight], [x1, y1 + openingHeight]], color);
}

function roof(ctx, x, y, w, d, height = 9, color = '#bb6648') {
  const a = [x - w, y], b = [x, y - d], c = [x + w, y], e = [x, y + d];
  const r1 = [x - w / 2, y - d / 2 - height], r2 = [x + w / 2, y + d / 2 - height];
  polygon(ctx, [a, e, r2, r1], color);
  polygon(ctx, [b, c, r2, r1], '#d38b65');
  polygon(ctx, [c, e, r2], '#ecddbf');
  line(ctx, [r1, r2], '#f0ae7b', 1.7);
  for (let i = 1; i < 7; i++) {
    const t = i / 7;
    line(ctx, [[a[0] + (e[0] - a[0]) * t, a[1] + (e[1] - a[1]) * t],
      [r1[0] + (r2[0] - r1[0]) * t, r1[1] + (r2[1] - r1[1]) * t]], '#9b503a66', .65);
    line(ctx, [[b[0] + (c[0] - b[0]) * t, b[1] + (c[1] - b[1]) * t],
      [r1[0] + (r2[0] - r1[0]) * t, r1[1] + (r2[1] - r1[1]) * t]], '#a65e4355', .6);
  }
}

function tree(ctx, x, y, scale = 1, kind = 'pine', seed = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  ellipse(ctx, 8, 3, 13, 5, '#254a3540');
  if (kind === 'olive') {
    line(ctx, [[0, 2], [-1, -15], [-8, -23]], '#756447', 3.2);
    line(ctx, [[-1, -11], [8, -23]], '#756447', 2.2);
    ellipse(ctx, -6, -23, 12, 10, '#648674');
    ellipse(ctx, 6, -26, 12, 10, '#799785');
    ellipse(ctx, 0, -31, 12, 10, '#96ab82');
    ellipse(ctx, -7, -31, 6, 5, '#b0be93');
    for (let i = 0; i < 9; i++) ellipse(ctx, (random(seed, i) - .5) * 22, -22 - random(seed, i, 2) * 15, .8, 1.1, '#496858');
  } else if (kind === 'cypress') {
    line(ctx, [[0, 3], [0, -43]], '#656340', 2.8);
    polygon(ctx, [[0, -57], [-6, -43], [-8, -21], [-5, -7], [1, -3], [7, -13], [7, -31]], '#2b654d');
    polygon(ctx, [[0, -57], [-5, -35], [-4, -14], [0, -7], [2, -31]], '#4b8460');
    line(ctx, [[0, -49], [-2, -20]], '#75a07855', 1.5);
  } else {
    line(ctx, [[0, 3], [0, -29]], '#756346', 3);
    ellipse(ctx, 0, -24, 15, 12, '#39725a');
    ellipse(ctx, -7, -32, 13, 11, '#4c8561');
    ellipse(ctx, 7, -34, 11, 10, '#5e9569');
    ellipse(ctx, -2, -40, 10, 9, '#77a475');
    ellipse(ctx, -7, -39, 5, 4, '#98b97e70');
  }
  ctx.restore();
}

function pot(ctx, x, y, scale = 1) {
  ellipse(ctx, x, y + 1, 3.6 * scale, 1.8 * scale, '#60473544');
  ellipse(ctx, x, y - 3 * scale, 3.2 * scale, 4.5 * scale, '#b96d4e');
  ellipse(ctx, x, y - 7 * scale, 2.2 * scale, 1.2 * scale, '#e0a06d');
  ellipse(ctx, x, y - 7.3 * scale, 1.2 * scale, .7 * scale, '#624234');
}

function house(ctx, x, y, variation = 0, scale = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  const h = variation % 3 === 0 ? 29 : 24;
  block(ctx, 0, 0, 20, 10, h, '#f4ebd6', '#f5edd8', '#c6c9b4');
  facade(ctx, 0, 0, 20, 10, 16, 'left', .56, .24, 16, '#557b83');
  facade(ctx, 0, 0, 20, 10, h - 5, 'left', .15, .22, 6, '#6c9a9c');
  facade(ctx, 0, 0, 20, 10, h - 5, 'right', .28, .25, 6, '#416f78');
  facade(ctx, 0, 0, 20, 10, h - 5, 'right', .66, .18, 6, '#4e7f86');
  roof(ctx, 0, -h - .5, 23, 12, 10, variation % 2 ? '#b55b43' : '#bb694d');
  block(ctx, -8, -h - 9, 3, 1.7, 8, '#f4ead4', '#e8dcc2', '#bcbea9');
  pot(ctx, -4, 11, .8);
  line(ctx, [[-20, 1], [0, 11], [20, 1]], '#9b967866', .7);
  if (variation % 3 === 1) {
    polygon(ctx, [[-18, -7], [-6, -1], [-8, -6], [-20, -12]], '#a6babb');
    line(ctx, [[-18, -7], [-18, 2]], '#806951', 1);
  }
  ctx.restore();
}

function temple(ctx, x, y) {
  ctx.save(); ctx.translate(x, y);
  block(ctx, 0, 6, 33, 16, 3, '#d5d3bb', '#bcbca5', '#9ba895');
  block(ctx, 0, 3, 30, 14, 3, '#eee7cc', '#ded6bd', '#bec5b0');
  block(ctx, 0, 0, 27, 12, 4, '#faf0d8', '#e9e1c8', '#c7ccb6');
  block(ctx, 0, -4, 20, 9, 28, '#eee9d4', '#b9c0b1', '#829b92');
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < 4; i++) {
      const u = .1 + i * .26, px = side * 26 * (1 - u), py = 12 * u - 3;
      ellipse(ctx, px, py, 3.5, 1.7, '#b7b6a1');
      ctx.fillStyle = side === -1 ? '#fcf3db' : '#e6e4cb'; ctx.fillRect(px - 2.5, py - 27, 5, 27);
      ctx.fillStyle = '#9faea06b'; ctx.fillRect(px + 1, py - 26, 1, 25);
      ellipse(ctx, px, py - 27, 4, 1.8, '#f7edd3');
      ellipse(ctx, px, py, 3.6, 1.6, '#dedbc2');
    }
  }
  block(ctx, 0, -29, 30, 14, 5, '#f4e8cb', '#ece2c7', '#c9ccb5');
  roof(ctx, 0, -35, 33, 16, 13, '#bd7051');
  line(ctx, [[0, -19], [27, -33]], '#ddbf7b', 1.6);
  polygon(ctx, [[6, -25], [24, -34], [15, -42]], '#faf0d3');
  ellipse(ctx, 15, -35, 2.7, 3.3, '#c7b679');
  tree(ctx, -31, -14, .52, 'cypress');
  ctx.restore();
}

function farm(ctx, x, y, time = 0) {
  diamond(ctx, x, y, 32, 15, '#bfa365');
  for (let r = 0; r < 7; r++) {
    const ax = x - 27 + r * 4, ay = y - r * 2 + 1;
    line(ctx, [[ax, ay], [ax + 29, ay + 14]], '#e7c984', 2.8);
    for (let p = 0; p < 6; p++) {
      const sx = ax + p * 4.8, sy = ay + p * 2.25;
      line(ctx, [[sx, sy], [sx + .6, sy - 6]], '#f7dd91', .9);
      line(ctx, [[sx + .5, sy - 5], [sx - 1, sy - 7], [sx + .5, sy - 5], [sx + 2.2, sy - 7.5]], '#f7dc8c', .8);
    }
  }
  line(ctx, [[x - 30, y + 1], [x, y + 16], [x + 31, y + 1]], '#836e44', 1);
  for (const [px, py] of [[-30, 1], [-15, 8], [0, 16], [16, 8], [31, 1]]) {
    line(ctx, [[x + px, y + py + 1], [x + px, y + py - 4]], '#8a754b', 1.6);
  }
  const sx = x + 4, sy = y - 5;
  line(ctx, [[sx, sy], [sx, sy - 18]], '#806142', 1.2);
  line(ctx, [[sx - 6, sy - 13], [sx + 7, sy - 13]], '#806142', 1.1);
  polygon(ctx, [[sx - 4, sy - 14], [sx + 3, sy - 14], [sx + 5, sy - 8], [sx - 4, sy - 9]], '#f2ede0');
  ellipse(ctx, sx, sy - 18, 2.5, 2, '#ac8852');
}

function market(ctx, x, y) {
  diamond(ctx, x, y + 1, 30, 15, '#d2c5a2');
  block(ctx, x, y + 1, 22, 11, 8, '#cab080', '#b99561', '#957747');
  for (const [px, py] of [[-24, 0], [0, 12], [24, 0], [0, -12]]) line(ctx, [[x + px, y + py], [x + px, y + py - 26]], '#796b4e', 1.8);
  const a = [x - 27, y - 23], b = [x, y - 37], c = [x + 27, y - 23], d = [x, y - 9];
  for (let i = 0; i < 6; i++) {
    const u = i / 6, v = (i + 1) / 6;
    polygon(ctx, [[a[0] + 27 * u, a[1] + 14 * u], [a[0] + 27 * v, a[1] + 14 * v],
      [b[0] + 27 * v, b[1] + 14 * v], [b[0] + 27 * u, b[1] + 14 * u]], i % 2 ? '#e9dfc5' : '#479497');
  }
  polygon(ctx, [d, c, [c[0], c[1] + 5], [d[0], d[1] + 5]], '#397d83');
  polygon(ctx, [a, d, [d[0], d[1] + 5], [a[0], a[1] + 5]], '#73b3ad');
  for (let i = 0; i < 4; i++) {
    ellipse(ctx, x - 13 + i * 5, y + i * 2 - 2, 2.5, 1.6, i % 2 ? '#cc9654' : '#7b9855');
  }
  pot(ctx, x + 20, y + 8, 1.1); pot(ctx, x + 26, y + 4, .8);
}

function harbor(ctx, x, y) {
  block(ctx, x + 8, y + 12, 34, 17, 3, '#ab9061', '#736948', '#7e7652');
  for (let i = -6; i < 8; i++) line(ctx, [[x + i * 4.2 - 13, y + i * 2.1 + 5], [x + i * 4.2 + 11, y + i * 2.1 - 7]], '#675e4055', .8);
  house(ctx, x - 8, y - 7, 1, .72);
  for (const [px, py] of [[-21, 13], [9, 28], [40, 13]]) {
    line(ctx, [[x + px, y + py + 4], [x + px, y + py - 7]], '#766b4b', 3.2);
    ellipse(ctx, x + px, y + py - 7, 2.3, 1.2, '#d0b882');
  }
  block(ctx, x + 13, y + 9, 5, 3, 6, '#c8a375', '#b48d5f', '#8d7650');
  pot(ctx, x + 25, y + 11, 1);
  line(ctx, [[x + 25, y - 1], [x + 25, y - 37]], '#795f44', 1.8);
  polygon(ctx, [[x + 25, y - 37], [x + 25, y - 26], [x + 39, y - 32]], '#548c92');
}

function workshop(ctx, type, x, y) {
  if (type === 'lumber') {
    block(ctx, x + 6, y - 3, 16, 9, 15, '#bba376', '#af9669', '#8a855d');
    roof(ctx, x + 6, y - 19, 20, 11, 6, '#887657');
    for (let i = 0; i < 4; i++) {
      const px = x - 19 + i * 5, py = y + 1 + i * 2.5;
      line(ctx, [[px, py - 2], [px + 13, py - 8]], '#806447', 5);
      ellipse(ctx, px, py - 2, 2.4, 2.8, '#d6ac72');
      ellipse(ctx, px, py - 2, 1.2, 1.7, '#b18a58');
    }
    line(ctx, [[x + 15, y + 6], [x + 22, y - 12]], '#796547', 1.7);
    polygon(ctx, [[x + 19, y - 13], [x + 26, y - 10], [x + 25, y - 7], [x + 20, y - 9]], '#94a1a0');
  } else if (type === 'quarry') {
    diamond(ctx, x, y, 31, 15, '#a9ad98');
    const stones = [[-14, 0, 13, 7, 10], [7, 6, 11, 6, 12], [4, -9, 15, 8, 13], [-13, -12, 10, 5, 7]];
    stones.forEach(([px, py, w, d, h]) => block(ctx, x + px, y + py, w, d, h, '#d9d9c7', '#bfc7bb', '#91a79d'));
    line(ctx, [[x + 20, y + 4], [x + 20, y - 36], [x - 1, y - 44]], '#806f4b', 3);
    line(ctx, [[x + 20, y - 15], [x + 4, y - 42]], '#947e53', 1.6);
    line(ctx, [[x + 1, y - 44], [x + 1, y - 22]], '#6f7156', 1);
    block(ctx, x + 1, y - 16, 6, 3, 6, '#d7dacb', '#bdc5b7', '#99aca0');
  } else if (type === 'bakery') {
    house(ctx, x - 4, y - 5, 0, .86);
    ellipse(ctx, x + 16, y + 4, 10, 6, '#b9976e');
    ellipse(ctx, x + 16, y, 9, 10, '#d8b18a');
    ellipse(ctx, x + 16, y + 3, 4, 5, '#70523d');
    ellipse(ctx, x + 16, y + 5, 2.8, 2.2, '#df9a52');
    block(ctx, x - 11, y + 12, 8, 4, 5, '#c5a477', '#ad8b60', '#8c7954');
    for (let i = 0; i < 3; i++) ellipse(ctx, x - 15 + i * 4, y + 6 + i * 1.8, 3, 1.5, '#f1cd86');
  } else if (type === 'olive') {
    diamond(ctx, x, y, 31, 15, '#97a572');
    tree(ctx, x - 15, y - 2, .54, 'olive', 21);
    tree(ctx, x + 11, y - 8, .58, 'olive', 63);
    tree(ctx, x + 7, y + 11, .52, 'olive', 34);
    pot(ctx, x - 14, y + 12, 1);
  } else if (type === 'press') {
    house(ctx, x + 1, y - 6, 2, .82);
    block(ctx, x - 15, y + 10, 8, 4, 5, '#b6b199', '#9c9c83', '#7b8b77');
    ellipse(ctx, x - 15, y + 5, 6, 3, '#c9c5ad');
    line(ctx, [[x - 15, y + 3], [x - 15, y - 9]], '#877452', 2);
    line(ctx, [[x - 23, y - 9], [x - 7, y - 1]], '#877452', 2.4);
    pot(ctx, x + 16, y + 9, 1.2); pot(ctx, x + 23, y + 5, .9);
  }
}

function ship(ctx, x, y, scale, time, seed) {
  ctx.save(); ctx.translate(x, y + Math.sin(time * .0007 + seed) * 1.3); ctx.scale(scale, scale);
  ellipse(ctx, 7, 8, 34, 8, '#c9ece622');
  line(ctx, [[-43, 10], [-28, 12], [-13, 11]], '#d6f4e955', 1.3);
  polygon(ctx, [[-24, 3], [19, -1], [29, -5], [20, 8], [-10, 12]], '#625347');
  polygon(ctx, [[-24, 3], [5, -5], [29, -5], [18, 2], [-10, 9]], '#c39967');
  line(ctx, [[1, 6], [1, -45]], '#785d46', 1.7);
  polygon(ctx, [[-1, -42], [-2, -6], [-23, 0]], '#f8f1d9');
  polygon(ctx, [[4, -40], [5, -8], [26, -10]], '#e5dfcb');
  line(ctx, [[-1, -42], [-23, 0]], '#fff5de99', 1);
  line(ctx, [[1, -45], [27, -5]], '#a4b6a066', .7);
  polygon(ctx, [[1, -45], [12, -43], [1, -39]], '#c57953');
  ctx.restore();
}

export class WorldRenderer {
  constructor(canvas, { getState, onTileClick, onHover } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.getState = getState || (() => ({ buildings: [], resources: {} }));
    this.onTileClick = onTileClick;
    this.onHover = onHover;
    this.tool = null;
    this.grid = false;
    this.hovered = null;
    this.camera = { x: 0, y: 0, zoom: 1 };
    this.pointer = null;
    this.width = 0; this.height = 0;
    this.terrainCache = null;
    this.listeners = [];
    this.bindEvents();
    this.resize();
  }

  bindEvents() {
    const listen = (event, handler, options) => {
      this.canvas.addEventListener(event, handler, options);
      this.listeners.push([event, handler, options]);
    };
    const point = e => { const r = this.canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    listen('pointerdown', e => {
      if (e.button !== 0 && e.button !== 1) return;
      const p = point(e);
      this.pointer = { id: e.pointerId, x: p.x, y: p.y, startX: p.x, startY: p.y, dragged: e.button === 1 };
      this.canvas.setPointerCapture(e.pointerId);
      if (e.button === 1) e.preventDefault();
    });
    listen('pointermove', e => {
      const p = point(e);
      if (this.pointer) {
        const active = this.pointer;
        if (Math.hypot(p.x - active.startX, p.y - active.startY) > 5) active.dragged = true;
        if (active.dragged) {
          this.camera.x += p.x - active.x;
          this.camera.y += p.y - active.y;
          this.canvas.style.cursor = 'grabbing';
        }
        active.x = p.x; active.y = p.y;
      }
      const tile = this.screenToTile(p.x, p.y);
      this.hovered = tile.x >= 0 && tile.x < SIZE && tile.y >= 0 && tile.y < SIZE ? tile : null;
      this.onHover?.(this.hovered?.x ?? -1, this.hovered?.y ?? -1);
    });
    listen('pointerup', e => {
      if (!this.pointer || this.pointer.id !== e.pointerId) return;
      const p = point(e), tile = this.screenToTile(p.x, p.y);
      if (!this.pointer.dragged && e.button === 0 && tile.x >= 0 && tile.x < SIZE && tile.y >= 0 && tile.y < SIZE) this.onTileClick?.(tile.x, tile.y);
      this.pointer = null;
      this.canvas.style.cursor = this.tool ? 'crosshair' : 'grab';
      if (this.canvas.hasPointerCapture(e.pointerId)) this.canvas.releasePointerCapture(e.pointerId);
    });
    listen('pointercancel', () => { this.pointer = null; this.canvas.style.cursor = this.tool ? 'crosshair' : 'grab'; });
    listen('pointerleave', () => { if (!this.pointer) { this.hovered = null; this.onHover?.(-1, -1); } });
    listen('wheel', e => {
      e.preventDefault();
      const p = point(e), oldZoom = this.camera.zoom;
      this.camera.zoom = Math.max(.35, Math.min(2.2, oldZoom * Math.exp(-e.deltaY * .001)));
      const ratio = this.camera.zoom / oldZoom;
      this.camera.x = p.x - (p.x - this.camera.x) * ratio;
      this.camera.y = p.y - (p.y - this.camera.y) * ratio;
    }, { passive: false });
    this.canvas.style.touchAction = 'none';
    this.canvas.style.cursor = 'grab';
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const oldW = this.width, oldH = this.height;
    this.width = rect.width || this.canvas.clientWidth || 1200;
    this.height = rect.height || this.canvas.clientHeight || 800;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    if (!oldW) this.resetCamera();
    else { this.camera.x += (this.width - oldW) / 2; this.camera.y += (this.height - oldH) / 2; }
  }

  resetCamera() {
    this.camera.x = this.width * .52;
    this.camera.y = this.height * .47;
    this.camera.zoom = Math.max(.38, Math.min(1.2, (this.width - (this.width > 1000 ? 210 : 50)) / 1260, (this.height - 180) / 650));
  }

  zoomBy(factor) {
    const old = this.camera.zoom;
    this.camera.zoom = Math.max(.35, Math.min(2.2, old * factor));
    const ratio = this.camera.zoom / old;
    this.camera.x = this.width / 2 - (this.width / 2 - this.camera.x) * ratio;
    this.camera.y = this.height * .47 - (this.height * .47 - this.camera.y) * ratio;
  }

  setTool(type) { this.tool = type; this.canvas.style.cursor = type ? 'crosshair' : 'grab'; }
  setGrid(visible) { this.grid = visible; }

  tileToScreen(x, y) {
    const p = worldPoint(x, y);
    return { x: this.camera.x + p.x * this.camera.zoom, y: this.camera.y + p.y * this.camera.zoom };
  }

  getTilePosition(x, y) { return this.tileToScreen(x, y); }

  screenToTile(px, py) {
    const wx = (px - this.camera.x) / this.camera.zoom;
    const wy = (py - this.camera.y) / this.camera.zoom + RISE;
    return { x: Math.round(wx / TW + wy / TH + CENTER), y: Math.round(wy / TH - wx / TW + CENTER) };
  }

  buildTerrain() {
    const scale = 1.5, w = 2080, h = 1260;
    const canvas = document.createElement('canvas');
    canvas.width = w * scale; canvas.height = h * scale;
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale); ctx.translate(w / 2, h / 2);
    const lands = [];
    for (let sum = 0; sum < SIZE * 2 - 1; sum++) for (let x = 0; x < SIZE; x++) {
      const y = sum - x;
      if (y < 0 || y >= SIZE) continue;
      const tile = tileAt(x, y);
      if (tile.terrain !== 'water') lands.push({ x, y, tile, ...{ point: worldPoint(x, y) } });
    }
    // Translucent turquoise shelves let the actual island outline show through.
    for (const { x, y, point: p } of lands) {
      const coastal = [[1, 0], [0, 1], [-1, 0], [0, -1]].some(([dx, dy]) => tileAt(x + dx, y + dy).terrain === 'water');
      if (coastal) {
        diamond(ctx, p.x, p.y + RISE + 9, TW / 2 + 33, TH / 2 + 18, '#4ab8b756');
        diamond(ctx, p.x, p.y + RISE + 6, TW / 2 + 15, TH / 2 + 8, '#81d2bf48');
      }
    }
    for (const { x, y, tile, point: p } of lands) {
      const sand = tile.terrain === 'sand';
      if (tileAt(x, y + 1).terrain === 'water') {
        polygon(ctx, [[p.x - TW / 2, p.y], [p.x, p.y + TH / 2], [p.x, p.y + TH / 2 + RISE], [p.x - TW / 2, p.y + RISE]], '#bca575');
        line(ctx, [[p.x - TW / 2 - 1, p.y + RISE + 3], [p.x, p.y + TH / 2 + RISE + 3]], '#e5e9bdad', 2);
      }
      if (tileAt(x + 1, y).terrain === 'water') {
        polygon(ctx, [[p.x, p.y + TH / 2], [p.x + TW / 2, p.y], [p.x + TW / 2, p.y + RISE], [p.x, p.y + TH / 2 + RISE]], '#a3956d');
        line(ctx, [[p.x, p.y + TH / 2 + RISE + 3], [p.x + TW / 2 + 1, p.y + RISE + 3]], '#e0edd0b0', 2);
      }
      const tone = random(x, y);
      let fill = sand ? ['#d6c693', '#d8c994', '#daca98'][Math.floor(tone * 3)] :
        tile.terrain === 'rock' ? ['#adb6a1', '#a9b09b', '#b7bda7'][Math.floor(tone * 3)] :
        ['#a7b980', '#a9b980', '#a2b57e', '#a6b67e'][Math.floor(tone * 4)];
      diamond(ctx, p.x, p.y, TW / 2 + .3, TH / 2 + .15, fill);
      // Fine, deterministic ground marks; no grid until requested.
      for (let n = 0; n < 13; n++) {
        const a = random(x, y, n * 2 + 1) - .5, b = random(x, y, n * 2 + 2) - .5;
        const px = p.x + (a - b) * 34, py = p.y + (a + b) * 17;
        line(ctx, [[px, py], [px + 1.4 + tone * 2, py + .7]], sand ? '#f3dfae55' : '#dce4af46', .85);
      }
      if (!sand) {
        for (let n = 0; n < 3; n++) {
          const a = random(x, y, n + 39) - .5, b = random(x, y, n + 44) - .5;
          const px = p.x + (a - b) * 29, py = p.y + (a + b) * 15;
          line(ctx, [[px - 1.6, py - 2], [px, py], [px + .6, py - 3]], '#5f875846', .7);
        }
      }
      if (tileAt(x - 1, y).terrain === 'water') line(ctx, [[p.x - TW / 2, p.y], [p.x, p.y - TH / 2]], '#eee0af9c', 2.2);
      if (tileAt(x, y - 1).terrain === 'water') line(ctx, [[p.x, p.y - TH / 2], [p.x + TW / 2, p.y]], '#eee0af9c', 2.2);
    }
    this.terrainCache = { canvas, width: w, height: h };
  }

  drawOcean(ctx, time) {
    const { width: w, height: h } = this;
    const gradient = ctx.createLinearGradient(0, 0, w * .75, h);
    gradient.addColorStop(0, '#184a61'); gradient.addColorStop(.42, '#24677a'); gradient.addColorStop(1, '#2b8790');
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, w, h);
    ctx.save(); ctx.translate(this.camera.x, this.camera.y); ctx.scale(this.camera.zoom, this.camera.zoom);
    for (let i = 0; i < 210; i++) {
      const x = (random(i, 8) - .5) * 3700, y = (random(i, 17) - .5) * 2300;
      const opacity = .04 + (Math.sin(time * .0006 + i) + 1) * .025;
      const offset = Math.sin(time * .00035 + i) * 4;
      line(ctx, [[x + offset, y], [x + 9 + offset, y + 1], [x + 19 + offset, y - .3]], `rgba(178,223,214,${opacity})`, 1);
    }
    ctx.restore();
  }

  drawRoad(ctx, building, buildings) {
    const p = worldPoint(building.x, building.y);
    const connected = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => buildings.some(b => b.x === building.x + dx && b.y === building.y + dy));
    ctx.lineCap = 'round';
    if (!connected.length) diamond(ctx, p.x, p.y, 16, 8, '#d8cbaa');
    for (const [dx, dy] of connected) {
      const other = worldPoint(building.x + dx, building.y + dy);
      line(ctx, [[p.x, p.y], [(p.x + other.x) / 2, (p.y + other.y) / 2]], '#a49d7d50', 15);
      line(ctx, [[p.x, p.y], [(p.x + other.x) / 2, (p.y + other.y) / 2]], '#ded0ac', 12);
      line(ctx, [[p.x, p.y - 1], [(p.x + other.x) / 2, (p.y + other.y) / 2 - 1]], '#efe0bc70', 2.5);
    }
    ctx.lineCap = 'butt';
  }

  drawNatural(ctx, x, y, terrain) {
    const p = worldPoint(x, y), seed = random(x, y);
    if (terrain === 'forest') {
      tree(ctx, p.x + 8, p.y - 5, .66 + seed * .2, seed > .74 ? 'cypress' : 'pine', x * y);
      if (seed > .25) tree(ctx, p.x - 12, p.y + 2, .53 + seed * .17, seed < .43 ? 'cypress' : 'pine', x + y);
      if (seed > .68) tree(ctx, p.x + 14, p.y + 7, .45, 'pine', x);
    } else if (terrain === 'rock') {
      ctx.save();
      ctx.translate(p.x + (seed - .5) * 8, p.y);
      ctx.scale(.72 + seed * .42, .68 + random(x, y, 4) * .85);
      polygon(ctx, [[-25, 1], [-16, -21], [0, -32], [19, -17], [24, 3], [3, 12]], '#879e93');
      polygon(ctx, [[-25, 1], [-16, -21], [0, -32], [-3, -8], [3, 12]], '#b1bdab');
      polygon(ctx, [[0, -32], [19, -17], [2, -14], [-3, -8]], '#d3d7c1');
      line(ctx, [[-13, -11], [-4, -7], [-7, 3]], '#839b8b', 1);
      if (seed > .4) block(ctx, -20, 8, 7, 4, 6, '#ccd1bd', '#a2b3a1', '#819f91');
      ctx.restore();
    } else if (terrain === 'grass' && seed > .945) {
      tree(ctx, p.x - 6, p.y, .42, 'olive', x * y);
    } else if (terrain === 'sand' && seed > .84) {
      ellipse(ctx, p.x + 7, p.y + 1, 5, 2.8, '#b3b297');
      ellipse(ctx, p.x + 6, p.y, 4, 2, '#ddd6b4');
    }
  }

  drawBuilding(ctx, building, time, ghost = false) {
    const p = worldPoint(building.x, building.y);
    if (building.type === 'road') return;
    if (!ghost) ellipse(ctx, p.x + 12, p.y + 6, 26, 10, '#4255442c');
    switch (building.type) {
      case 'house': house(ctx, p.x, p.y, building.x + building.y); break;
      case 'temple': temple(ctx, p.x, p.y); break;
      case 'farm': farm(ctx, p.x, p.y, time); break;
      case 'market': market(ctx, p.x, p.y); break;
      case 'harbor': harbor(ctx, p.x, p.y); break;
      default: workshop(ctx, building.type, p.x, p.y);
    }
  }

  isValidPlacement(state, x, y) {
    if (!this.tool) return true;
    const tile = tileAt(x, y);
    const occupied = (state.buildings || []).find(b => b.x === x && b.y === y);
    if (this.tool === 'demolish' || this.tool === 'bulldoze') return Boolean(occupied && occupied.type !== 'harbor');
    if (this.tool === 'harbor') return false;
    if (occupied || !tile.buildable) return false;
    const definition = BUILDINGS[this.tool];
    if (!definition) return false;
    const terrain = definition.terrain || definition.terrains;
    if (Array.isArray(terrain) && !terrain.includes(tile.terrain)) return false;
    return Object.entries(definition.cost || {}).every(([resource, cost]) => (state.resources?.[resource] ?? 0) >= cost);
  }

  render(time = 0) {
    const ctx = this.ctx;
    if (!this.terrainCache) this.buildTerrain();
    const state = this.getState() || {}, buildings = state.buildings || [];
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.drawOcean(ctx, time);
    ctx.save(); ctx.translate(this.camera.x, this.camera.y); ctx.scale(this.camera.zoom, this.camera.zoom);
    const cache = this.terrainCache;
    ctx.drawImage(cache.canvas, -cache.width / 2, -cache.height / 2, cache.width, cache.height);
    buildings.filter(b => b.type === 'road').forEach(b => this.drawRoad(ctx, b, buildings));
    if (this.grid || this.tool) {
      for (let x = 0; x < SIZE; x++) for (let y = 0; y < SIZE; y++) {
        if (tileAt(x, y).terrain === 'water') continue;
        const p = worldPoint(x, y);
        diamond(ctx, p.x, p.y, TW / 2, TH / 2, null, this.grid ? '#f6edcd36' : '#f6edcd1b', .7);
      }
    }
    const occupied = new Map(buildings.map(b => [`${b.x},${b.y}`, b]));
    const selected = state.selectedBuildingId || state.selectedId;
    for (let sum = 0; sum < SIZE * 2 - 1; sum++) for (let x = 0; x < SIZE; x++) {
      const y = sum - x;
      if (y < 0 || y >= SIZE) continue;
      const b = occupied.get(`${x},${y}`), p = worldPoint(x, y);
      const isHovered = this.hovered?.x === x && this.hovered?.y === y;
      if ((isHovered && !this.tool) || (b && b.id === selected)) {
        diamond(ctx, p.x, p.y, 36, 18, '#f8e3a822', '#f5e7b9bb', 1.4);
      }
      if (b) this.drawBuilding(ctx, b, time);
      else this.drawNatural(ctx, x, y, tileAt(x, y).terrain);
      if (isHovered && this.tool) {
        const valid = this.isValidPlacement(state, x, y);
        const color = valid ? '#f6dfa4' : '#efa998';
        diamond(ctx, p.x, p.y, 36, 18, valid ? '#edce762b' : '#ce635834', color, 1.9);
        if (valid && this.tool !== 'demolish' && this.tool !== 'bulldoze') {
          ctx.save(); ctx.globalAlpha = .58;
          if (this.tool === 'road') diamond(ctx, p.x, p.y, 16, 8, '#ead7a3');
          else this.drawBuilding(ctx, { type: this.tool, x, y }, time, true);
          ctx.restore();
        }
      }
    }
    for (const [x, y, scale, seed] of [[3, 18, .82, 2], [21, 7, .68, 7], [3, 3, .48, 12]]) {
      if (tileAt(x, y).terrain !== 'water') continue;
      const p = worldPoint(x, y);
      ship(ctx, p.x + Math.sin(time * .000045 + seed) * 9, p.y + 12, scale, time, seed);
    }
    // Tiny walking citizens give the settlement a human scale.
    const roads = buildings.filter(b => b.type === 'road');
    roads.slice(0, 9).forEach((b, i) => {
      const p = worldPoint(b.x, b.y), walk = Math.sin(time * .00035 + i * 2) * 8;
      const px = p.x + walk, py = p.y + walk * .5;
      ellipse(ctx, px + 2, py + 1, 2.3, 1, '#48654a35');
      line(ctx, [[px, py], [px, py - 4]], i % 3 === 0 ? '#b96e53' : '#f3e6c4', 2);
      ellipse(ctx, px, py - 5, 1.15, 1.25, '#c39b70');
    });
    for (let i = 0; i < 5; i++) {
      const x = Math.sin(time * .00008 + i * 1.7) * 470;
      const y = -210 + Math.cos(time * .000065 + i * 2) * 170;
      const wing = 1 + Math.sin(time * .005 + i) * 2;
      line(ctx, [[x - 4, y - wing], [x, y], [x + 4, y - wing]], '#eee8cd90', 1.1);
    }
    ctx.restore();
    const vignette = ctx.createRadialGradient(this.width / 2, this.height * .45, this.width * .15, this.width / 2, this.height / 2, this.width * .75);
    vignette.addColorStop(0, '#082f3e00'); vignette.addColorStop(1, '#082f3e50');
    ctx.fillStyle = vignette; ctx.fillRect(0, 0, this.width, this.height);
  }

  drawMinimap(canvas) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#194e61'; ctx.fillRect(0, 0, w, h);
    const scale = Math.min(w / 1750, h / 920);
    ctx.save(); ctx.translate(w / 2, h / 2); ctx.scale(scale, scale);
    for (let sum = 0; sum < SIZE * 2 - 1; sum++) for (let x = 0; x < SIZE; x++) {
      const y = sum - x;
      if (y < 0 || y >= SIZE) continue;
      const t = tileAt(x, y), p = worldPoint(x, y);
      if (t.terrain === 'water') continue;
      diamond(ctx, p.x, p.y, TW / 2 + 1, TH / 2 + 1, t.terrain === 'sand' ? '#c7bd92' : t.terrain === 'forest' ? '#658d69' : t.terrain === 'rock' ? '#a3b2a3' : '#9dae7d');
    }
    (this.getState()?.buildings || []).forEach(b => {
      const p = worldPoint(b.x, b.y);
      diamond(ctx, p.x, p.y - 5, b.type === 'road' ? 14 : 25, b.type === 'road' ? 7 : 12, b.type === 'road' ? '#e3d4ae' : '#f6e7c5');
    });
    ctx.restore();
    const viewW = this.width / this.camera.zoom * scale, viewH = this.height / this.camera.zoom * scale;
    const viewX = w / 2 - this.camera.x / this.camera.zoom * scale;
    const viewY = h / 2 - this.camera.y / this.camera.zoom * scale;
    ctx.strokeStyle = '#e0c48880'; ctx.lineWidth = 1;
    ctx.strokeRect(viewX, viewY, viewW, viewH);
  }

  destroy() {
    this.listeners.forEach(([name, handler, options]) => this.canvas.removeEventListener(name, handler, options));
    this.listeners = [];
    this.terrainCache = null;
  }
}
