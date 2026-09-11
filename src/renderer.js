import { getTile, BUILDINGS, getBuildingFootprint as footprintOf, getBuildingAt as findBuildingAt } from './simulation.js';

const TW = 76;
const TH = 38;
const RISE = 13;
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

function residence(ctx, x, y, tier, variation) {
  if (tier < 2) { house(ctx, x, y, variation); return; }
  ctx.save(); ctx.translate(x, y);
  const villa = tier >= 3;
  diamond(ctx, 0, 3, 30, 15, villa ? '#d0ba8e' : '#c6c3a3');
  block(ctx, 0, -6, 23, 11, villa ? 35 : 32, '#fcf2d9', '#f6efd9', '#cbd1bc');
  for (const side of ['left', 'right']) {
    for (const u of [.18, .62]) {
      facade(ctx, 0, -6, 23, 11, 26, side, u, .2, 7, '#618f92');
      facade(ctx, 0, -6, 23, 11, 12, side, u, .2, 8, '#446f77');
    }
  }
  roof(ctx, 0, villa ? -42 : -39, 26, 13, 10, villa ? '#b66b47' : '#c07c59');
  if (villa) {
    // An open peristyle frames the tiled courtyard and its small reflecting pool.
    diamond(ctx, 0, 10, 20, 9, '#d1a272', '#eee0ba', 1.2);
    diamond(ctx, 0, 10, 9, 4, '#6caaa4', '#e8ddbc', 2);
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
      const px = side * (23 - i * 7), py = 5 + i * 3.5;
      ellipse(ctx, px, py, 2.6, 1.3, '#e6dfc4');
      line(ctx, [[px, py - 1], [px, py - 20]], '#faf0d5', 3.2);
      line(ctx, [[px + 1, py - 2], [px + 1, py - 19]], '#bbc5b18a', .7);
      ellipse(ctx, px, py - 20, 3.1, 1.4, '#f4e5c6');
    }
    line(ctx, [[-24, -16], [-9, -8]], '#e2d3b0', 5);
    line(ctx, [[24, -16], [9, -8]], '#c7c9ac', 5);
    line(ctx, [[-24, -18], [-9, -10]], '#bd7852', 3);
    line(ctx, [[24, -18], [9, -10]], '#bd7852', 3);
    pot(ctx, -26, 9, .9); pot(ctx, 26, 9, .9);
  } else {
    diamond(ctx, 4, 10, 16, 7, '#ded4b5');
    block(ctx, 16, 1, 10, 5, 14, '#e8e0c6', '#f6ecd3', '#c7cdb7');
    roof(ctx, 16, -14, 12, 6, 5, '#c68059');
    polygon(ctx, [[-24, -4], [-4, 6], [-2, -1], [-22, -11]], '#619caa');
    polygon(ctx, [[-24, -4], [-4, 6], [-4, 9], [-24, -1]], '#407d8d');
    line(ctx, [[-24, -3], [-24, 8]], '#957b55', 1.2);
    line(ctx, [[-4, 7], [-4, 15]], '#957b55', 1.2);
    pot(ctx, 6, 13, 1); pot(ctx, 25, 6, .9);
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

function vineyard(ctx, x, y) {
  diamond(ctx, x, y, 32, 15, '#a3a270');
  for (let row = 0; row < 4; row++) {
    const ax = x - 25 + row * 9, ay = y + 1 - row * 4.5;
    for (let col = 0; col < 4; col++) {
      const px = ax + col * 7, py = ay + col * 3.5;
      line(ctx, [[px, py], [px, py - 13]], '#937547', 1.4);
      ellipse(ctx, px, py - 11, 5.5, 3.7, col % 2 ? '#658357' : '#7e935e');
      for (let n = 0; n < 3; n++) ellipse(ctx, px + n - 2, py - 7 + n % 2, 1.3, 1.6, '#6f577d');
    }
    line(ctx, [[ax, ay - 11], [ax + 21, ay - .5]], '#667751', 1);
  }
  pot(ctx, x + 27, y + 1, .9);
}

function school(ctx, x, y) {
  block(ctx, x, y + 5, 31, 15, 3, '#e4d9b8', '#c9bb96', '#b1b59a');
  block(ctx, x, y, 25, 12, 21, '#e8ddc0', '#e9dfc5', '#b9c0aa');
  for (let i = 0; i < 4; i++) {
    const px = x - 25 + i * 7, py = y + i * 3.5;
    line(ctx, [[px, py], [px, py - 21]], '#f8edcf', 3.5);
    ellipse(ctx, px, py - 21, 3.4, 1.5, '#fff1cf');
  }
  roof(ctx, x, y - 22, 29, 14, 8, '#ba7754');
  block(ctx, x + 4, y + 14, 7, 3.5, 4, '#cdc29f', '#b7aa86', '#99a18b');
  polygon(ctx, [[x - 1, y + 8], [x + 5, y + 11], [x + 10, y + 7], [x + 4, y + 4]], '#faf0d3');
  line(ctx, [[x + 4, y + 4], [x + 5, y + 11]], '#bea977', .7);
  tree(ctx, x + 25, y + 6, .48, 'cypress');
}

function theater(ctx, x, y) {
  ellipse(ctx, x, y, 33, 17, '#a3a78a');
  // Concentric limestone seating around the open orchestra.
  for (let tier = 4; tier >= 0; tier--) {
    const rx = 14 + tier * 4.5, ry = 7 + tier * 2.1, lift = tier * 3;
    ctx.beginPath(); ctx.ellipse(x, y - lift, rx, ry, 0, Math.PI * .88, Math.PI * 2.35);
    ctx.strokeStyle = tier % 2 ? '#ded3b4' : '#f0e3c2'; ctx.lineWidth = 6; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x, y - lift + 3, rx, ry, 0, Math.PI * .88, Math.PI * 2.35);
    ctx.strokeStyle = '#a8ad94'; ctx.lineWidth = 1.1; ctx.stroke();
  }
  ellipse(ctx, x, y + 1, 12, 6, '#cfb989');
  block(ctx, x + 12, y + 14, 14, 6, 5, '#efe0b9', '#d6c7a3', '#a6ad91');
  line(ctx, [[x + 2, y + 8], [x + 2, y - 2]], '#ad8551', 2);
  line(ctx, [[x + 21, y + 10], [x + 21, y]], '#ad8551', 2);
}

function barracks(ctx, x, y) {
  diamond(ctx, x, y + 1, 32, 16, '#b7ad85');
  house(ctx, x, y - 8, 0, .85);
  block(ctx, x - 16, y + 4, 13, 6, 12, '#b9b7a0', '#c9c3a6', '#99a68f');
  block(ctx, x + 14, y + 6, 15, 7, 12, '#c3bea5', '#d5ccb0', '#a0a891');
  for (let i = 0; i < 4; i++) block(ctx, x - 28 + i * 7, y - 2 + i * 3.5, 2.5, 1.5, 3, '#e7d9b8', '#d7caae', '#a3aa91');
  for (let i = 0; i < 3; i++) {
    ellipse(ctx, x + 10 + i * 6, y - 1 - i * 3, 3.5, 5, '#a77d45');
    ellipse(ctx, x + 10 + i * 6, y - 1 - i * 3, 2, 3.5, '#9b5140');
  }
  line(ctx, [[x - 25, y], [x - 25, y - 41]], '#7d6749', 1.5);
  polygon(ctx, [[x - 25, y - 41], [x - 11, y - 34], [x - 12, y - 22], [x - 25, y - 29]], '#9f5445');
  line(ctx, [[x - 19, y - 35], [x - 19, y - 27]], '#d7b778', 1.3);
}

function monument(ctx, x, y) {
  block(ctx, x, y + 5, 32, 16, 4, '#d3c9a7', '#bfb795', '#a4ad94');
  block(ctx, x, y + 1, 26, 13, 4, '#e9dfbd', '#d9ceb0', '#b5bda3');
  block(ctx, x, y - 3, 13, 7, 17, '#f0e4c5', '#d6caab', '#b4b9a1');
  block(ctx, x, y - 20, 15, 8, 4, '#f9eace', '#e3d7b5', '#b7c0a7');
  // A bronze Athena with spear and shield, raised over the harbor.
  polygon(ctx, [[x - 5, y - 24], [x - 6, y - 47], [x + 4, y - 50], [x + 8, y - 25]], '#688477');
  polygon(ctx, [[x - 5, y - 24], [x - 6, y - 47], [x - 1, y - 48], [x + 1, y - 25]], '#9ca785');
  ellipse(ctx, x - 1, y - 55, 5, 6, '#93a18a');
  polygon(ctx, [[x - 7, y - 57], [x - 5, y - 63], [x + 2, y - 65], [x + 5, y - 58]], '#627c70');
  ellipse(ctx, x + 8, y - 37, 7, 10, '#799183');
  ellipse(ctx, x + 8, y - 37, 4.5, 7.5, '#a1ac87');
  line(ctx, [[x - 11, y - 24], [x - 11, y - 67]], '#8f9066', 1.8);
  polygon(ctx, [[x - 13, y - 65], [x - 11, y - 72], [x - 9, y - 65]], '#b0b38d');
  tree(ctx, x - 26, y, .55, 'cypress'); tree(ctx, x + 27, y, .55, 'cypress');
}

function industry(ctx, type, x, y) {
  if (type === 'vineyard') { vineyard(ctx, x, y); return; }
  if (type === 'fisher') {
    block(ctx, x + 9, y + 8, 27, 13, 2, '#ab986d', '#8b7d56', '#7e7e58');
    for (let i = 0; i < 7; i++) line(ctx, [[x - 13 + i * 5, y + 3 + i * 2.5], [x + 6 + i * 5, y - 6 + i * 2.5]], '#756e5055', .9);
    house(ctx, x - 9, y - 6, 1, .59);
    line(ctx, [[x + 18, y + 6], [x + 18, y - 22], [x + 32, y - 15]], '#796b4d', 1.5);
    polygon(ctx, [[x + 18, y - 20], [x + 31, y - 14], [x + 29, y + 3], [x + 18, y - 2]], '#cee0bd55', '#b6c0a7', .7);
    for (let i = 0; i < 5; i++) line(ctx, [[x + 19 + i * 2.3, y - 18 + i], [x + 19 + i * 2, y - 2 + i]], '#c8ceb388', .6);
    ellipse(ctx, x + 2, y + 8, 6, 2.2, '#8da8a3');
    polygon(ctx, [[x - 3, y + 8], [x - 7, y + 5], [x - 7, y + 11]], '#9eb4a5');
  } else if (type === 'claypit') {
    diamond(ctx, x, y, 32, 15, '#ad8c69');
    diamond(ctx, x - 5, y + 1, 21, 10, '#bc916c', '#d3b288', 3);
    diamond(ctx, x - 4, y + 3, 12, 5, '#946f56');
    for (let i = 0; i < 3; i++) block(ctx, x + 14 + i * 4, y + 6 - i * 4, 5, 3, 5, '#ce9b72', '#b4825c', '#94795a');
    line(ctx, [[x - 17, y + 6], [x - 7, y - 12]], '#7b624a', 1.8);
    polygon(ctx, [[x - 11, y - 13], [x - 4, y - 11], [x - 6, y - 5], [x - 12, y - 7]], '#9aaca3');
  } else if (type === 'mine') {
    polygon(ctx, [[x - 31, y + 4], [x - 20, y - 22], [x - 4, y - 35], [x + 18, y - 23], [x + 29, y + 2], [x, y + 15]], '#78877c');
    polygon(ctx, [[x - 31, y + 4], [x - 20, y - 22], [x - 4, y - 35], [x + 2, y - 7], [x - 5, y + 14]], '#a1ab95');
    polygon(ctx, [[x + 2, y + 10], [x + 2, y - 9], [x + 13, y - 14], [x + 21, y - 3], [x + 21, y + 1]], '#394f48');
    line(ctx, [[x + 1, y + 9], [x + 1, y - 10], [x + 14, y - 17], [x + 23, y - 5], [x + 23, y + 1]], '#94754f', 3.2);
    block(ctx, x + 15, y + 13, 8, 4, 6, '#a1a391', '#887759', '#637265');
    for (let i = 0; i < 4; i++) ellipse(ctx, x + 9 + i * 4, y + 5 + (i % 2) * 3, 3, 2, '#9b8170');
  } else if (type === 'potter') {
    house(ctx, x - 9, y - 5, 2, .7);
    ellipse(ctx, x + 16, y + 1, 12, 8, '#aa7558');
    ellipse(ctx, x + 16, y - 3, 10, 14, '#ca9270');
    ellipse(ctx, x + 16, y + 2, 4, 5, '#5d4a37');
    block(ctx, x + 16, y - 14, 3, 2, 12, '#d4ac7d', '#bb8f68', '#99835e');
    for (let i = 0; i < 4; i++) pot(ctx, x - 12 + i * 7, y + 11 + (i % 2) * 3, .8 + (i % 2) * .3);
  } else if (type === 'winery') {
    house(ctx, x - 3, y - 5, 1, .8);
    block(ctx, x + 16, y + 5, 10, 5, 9, '#a79c73', '#a08056', '#787757');
    ellipse(ctx, x + 16, y - 5, 8, 4, '#705674');
    line(ctx, [[x + 16, y - 5], [x + 16, y - 23]], '#7c674c', 2);
    line(ctx, [[x + 8, y - 23], [x + 25, y - 15]], '#8e754e', 2.7);
    pot(ctx, x - 15, y + 10, 1.3); pot(ctx, x - 5, y + 15, 1.1);
    ellipse(ctx, x - 15, y + 6, 3.3, .8, '#72586c');
  } else if (type === 'smithy') {
    house(ctx, x - 8, y - 5, 0, .73);
    block(ctx, x + 15, y + 4, 10, 6, 11, '#9da794', '#a4a58c', '#758779');
    ellipse(ctx, x + 15, y - 9, 8, 4, '#634e36');
    ellipse(ctx, x + 15, y - 10, 5, 3, '#e3a25c');
    polygon(ctx, [[x + 12, y - 10], [x + 13, y - 19], [x + 16, y - 13], [x + 19, y - 21], [x + 20, y - 10]], '#f1c375');
    block(ctx, x + 24, y - 6, 4, 3, 26, '#b3b29b', '#929c8a', '#707f75');
    block(ctx, x - 8, y + 13, 5, 3, 5, '#6e8079', '#7d9086', '#526c64');
    polygon(ctx, [[x - 17, y + 7], [x - 1, y + 7], [x - 3, y + 11], [x - 13, y + 11]], '#97a99a');
  } else if (type === 'shipyard') {
    block(ctx, x, y + 8, 33, 17, 3, '#bda77b', '#947d56', '#808461');
    polygon(ctx, [[x - 23, y + 3], [x + 5, y - 10], [x + 27, y - 5], [x + 22, y + 8], [x - 5, y + 20]], '#826847');
    for (let i = 0; i < 6; i++) {
      const px = x - 18 + i * 7, py = y + 4 - i * 3;
      line(ctx, [[px, py - 5], [px + 6, py + 4], [px + 13, py - 1]], '#cfb084', 2.7);
    }
    line(ctx, [[x - 25, y + 4], [x - 25, y - 35], [x + 8, y - 49], [x + 28, y - 39], [x + 28, y + 3]], '#9b8157', 3);
    line(ctx, [[x - 25, y - 35], [x - 13, y - 16]], '#af9262', 1.5);
    line(ctx, [[x + 8, y - 49], [x + 8, y - 13]], '#6d7153', 1);
    pot(ctx, x - 24, y + 12, 1);
  }
}

function warehouse(ctx, x, y) {
  diamond(ctx, x, y + 3, 32, 16, '#c4b68e');
  block(ctx, x - 2, y - 3, 25, 12, 27, '#eee4c6', '#ebe0c2', '#b9c1aa');
  facade(ctx, x - 2, y - 3, 25, 12, 20, 'left', .34, .38, 20, '#677e70');
  facade(ctx, x - 2, y - 3, 25, 12, 20, 'right', .3, .4, 20, '#4c675f');
  for (let i = 0; i < 3; i++) facade(ctx, x - 2, y - 3, 25, 12, 24, 'right', .1 + i * .28, .14, 3, '#819987');
  roof(ctx, x - 2, y - 31, 29, 14, 9, '#b77a50');
  for (const [px, py] of [[-19, 11], [-12, 15], [15, 10]]) {
    block(ctx, x + px, y + py, 5, 3, 7, '#c8aa78', '#b99a66', '#8b815a');
    line(ctx, [[x + px - 4, y + py - 6], [x + px, y + py - 1], [x + px + 4, y + py - 6]], '#786b49', .8);
  }
  pot(ctx, x + 25, y + 5, 1.1); pot(ctx, x + 20, y + 10, 1.2);
  line(ctx, [[x - 27, y + 5], [x - 27, y - 23]], '#89764e', 1.5);
  polygon(ctx, [[x - 27, y - 23], [x - 18, y - 19], [x - 18, y - 10], [x - 27, y - 14]], '#5b9792');
}

function ship(ctx, x, y, scale, time, seed, merchant = false) {
  ctx.save(); ctx.translate(x, y + Math.sin(time * .0007 + seed) * 1.3); ctx.scale(scale, scale);
  ellipse(ctx, 7, 8, 34, 8, '#c9ece622');
  line(ctx, [[-43, 10], [-28, 12], [-13, 11]], '#d6f4e955', 1.3);
  polygon(ctx, [[-24, 3], [19, -1], [29, -5], [20, 8], [-10, 12]], '#625347');
  polygon(ctx, [[-24, 3], [5, -5], [29, -5], [18, 2], [-10, 9]], '#c39967');
  line(ctx, [[1, 6], [1, -45]], '#785d46', 1.7);
  polygon(ctx, [[-1, -42], [-2, -6], [-23, 0]], merchant ? '#dece9c' : '#f8f1d9');
  polygon(ctx, [[4, -40], [5, -8], [26, -10]], '#e5dfcb');
  line(ctx, [[-1, -42], [-23, 0]], '#fff5de99', 1);
  line(ctx, [[1, -45], [27, -5]], '#a4b6a066', .7);
  polygon(ctx, [[1, -45], [12, -43], [1, -39]], merchant ? '#6aa9a0' : '#c57953');
  if (merchant) {
    block(ctx, 10, 2, 4, 2, 5, '#d5b57b', '#ad8b59', '#817551');
    block(ctx, -8, 5, 3, 1.5, 4, '#c9a573', '#ac8155', '#807451');
  }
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
    this.coverage = false;
    this.coverageCache = null;
    this.hovered = null;
    this.camera = { x: 0, y: 0, zoom: 1 };
    this.pointer = null;
    this.activePointers = new Set();
    this.gestureBlocked = false;
    this.size = 24;
    this.islandKey = null;
    this.sceneCache = null;
    this.width = 0; this.height = 0;
    this.terrainCache = null;
    this.listeners = [];
    this.syncIsland();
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
      this.activePointers.add(e.pointerId);
      this.canvas.setPointerCapture(e.pointerId);
      if (this.activePointers.size > 1 || this.gestureBlocked) {
        this.gestureBlocked = true;
        if (this.pointer) this.pointer.dragged = true;
        return;
      }
      const p = point(e);
      this.pointer = { id: e.pointerId, x: p.x, y: p.y, startX: p.x, startY: p.y, dragged: e.button === 1 };
      if (e.button === 1) e.preventDefault();
    });
    listen('pointermove', e => {
      if (this.gestureBlocked || (this.pointer && this.pointer.id !== e.pointerId)) return;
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
      this.hovered = this.inBounds(tile.x, tile.y) ? tile : null;
      this.onHover?.(this.hovered?.x ?? -1, this.hovered?.y ?? -1);
    });
    const releasePointer = (e, cancelled = false) => {
      const active = this.pointer;
      if (active?.id === e.pointerId) {
        const p = point(e), tile = this.screenToTile(p.x, p.y);
        if (!cancelled && !this.gestureBlocked && !active.dragged && e.button === 0 && this.inBounds(tile.x, tile.y)) this.onTileClick?.(tile.x, tile.y);
        this.pointer = null;
      }
      this.activePointers.delete(e.pointerId);
      if (!this.activePointers.size) this.gestureBlocked = false;
      this.canvas.style.cursor = this.tool ? 'crosshair' : 'grab';
      if (this.canvas.hasPointerCapture(e.pointerId)) this.canvas.releasePointerCapture(e.pointerId);
    };
    listen('pointerup', e => releasePointer(e));
    listen('pointercancel', e => releasePointer(e, true));
    listen('lostpointercapture', e => {
      if (this.activePointers.has(e.pointerId)) releasePointer(e, true);
    });
    listen('pointerleave', () => { if (!this.pointer) { this.hovered = null; this.onHover?.(-1, -1); } });
    listen('wheel', e => {
      e.preventDefault();
      const p = point(e), oldZoom = this.camera.zoom;
      this.camera.zoom = Math.max(.2, Math.min(2.8, oldZoom * Math.exp(-e.deltaY * .001)));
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
    if (!oldW) this.resetCamera(true);
    else { this.camera.x += (this.width - oldW) / 2; this.camera.y += (this.height - oldH) / 2; }
  }

  syncIsland(state = this.getState() || {}) {
    const island = state.island || { size: state.mapSize || 24, seed: 0, legacy: true };
    const size = island.size || state.mapSize || 24;
    const key = `${island.id || 'legacy'}:${size}:${island.seed || 0}:${island.biome || 'starter'}:${Boolean(island.legacy)}:${island.mapVersion || 1}`;
    if (key === this.islandKey) return;
    this.islandKey = key;
    this.island = island;
    this.size = size;
    this.tiles = Array.from({ length: size * size }, (_, i) => getTile(i % size, Math.floor(i / size), island));
    this.landTiles = [];
    for (let sum = 0; sum < size * 2 - 1; sum++) for (let x = 0; x < size; x++) {
      const y = sum - x;
      if (this.inBounds(x, y) && this.tileAt(x, y).terrain !== 'water') this.landTiles.push({ x, y, tile: this.tileAt(x, y), point: this.worldPoint(x, y) });
    }
    this.terrainCache = null;
    this.sceneCache = null;
    this.gridCache = null;
    this.coverageCache = null;
    this.hovered = null;
    // A pointer held while changing islands must never place in the new settlement.
    if (this.activePointers.size) this.gestureBlocked = true;
    if (this.width) this.resetCamera(true);
  }

  inBounds(x, y) { return x >= 0 && y >= 0 && x < this.size && y < this.size; }

  tileAt(x, y) {
    return this.inBounds(x, y) ? this.tiles[y * this.size + x] : { terrain: 'water', buildable: false };
  }

  worldPoint(x, y) {
    return { x: (x - y) * TW / 2, y: (x + y - this.size + 1) * TH / 2 - RISE };
  }

  resetCamera(focusTown = false) {
    this.camera.x = this.width * .52;
    this.camera.y = this.height * .47;
    this.camera.zoom = Math.max(.2, Math.min(1.2, (this.width - (this.width > 1000 ? 180 : 30)) / (this.size * TW * .77), (this.height - 150) / (this.size * TH * .8)));
    if (focusTown) {
      const buildings = (this.getState()?.buildings || []).filter(b => b.type !== 'road');
      if (buildings.length) {
        this.camera.zoom = Math.min(1.1, Math.max(this.camera.zoom, this.width > 900 ? .85 : .58));
        const x = buildings.reduce((sum, b) => sum + b.x + (footprintOf(b) - 1) / 2, 0) / buildings.length;
        const y = buildings.reduce((sum, b) => sum + b.y + (footprintOf(b) - 1) / 2, 0) / buildings.length;
        const p = this.worldPoint(x, y);
        this.camera.x -= p.x * this.camera.zoom;
        this.camera.y -= p.y * this.camera.zoom;
      }
    }
  }

  zoomBy(factor) {
    const old = this.camera.zoom;
    this.camera.zoom = Math.max(.2, Math.min(2.8, old * factor));
    const ratio = this.camera.zoom / old;
    this.camera.x = this.width / 2 - (this.width / 2 - this.camera.x) * ratio;
    this.camera.y = this.height * .47 - (this.height * .47 - this.camera.y) * ratio;
  }

  setTool(type) { this.tool = type; this.canvas.style.cursor = type ? 'crosshair' : 'grab'; }
  setGrid(visible) { this.grid = visible; }
  setCoverage(visible) { this.coverage = visible; }

  buildingToScreen(building) {
    const offset = (footprintOf(building) - 1) / 2;
    return this.tileToScreen(building.x + offset, building.y + offset);
  }

  getBuildingAt(x, y) {
    return findBuildingAt({ buildings: this.getState()?.buildings || [] }, x, y);
  }

  footprintPoints(building) {
    const size = footprintOf(building), offset = (size - 1) / 2;
    const p = this.worldPoint(building.x + offset, building.y + offset);
    return [[p.x, p.y - TH * size / 2], [p.x + TW * size / 2, p.y], [p.x, p.y + TH * size / 2], [p.x - TW * size / 2, p.y]];
  }

  drawFootprint(ctx, building, fill, stroke, width = 1.4) {
    polygon(ctx, this.footprintPoints(building), fill, stroke, width);
  }

  tileToScreen(x, y) {
    const p = this.worldPoint(x, y);
    return { x: this.camera.x + p.x * this.camera.zoom, y: this.camera.y + p.y * this.camera.zoom };
  }

  getTilePosition(x, y) { return this.tileToScreen(x, y); }

  screenToTile(px, py) {
    const wx = (px - this.camera.x) / this.camera.zoom;
    const wy = (py - this.camera.y) / this.camera.zoom + RISE;
    return { x: Math.round(wx / TW + wy / TH + ((this.size - 1) / 2)), y: Math.round(wy / TH - wx / TW + ((this.size - 1) / 2)) };
  }

  buildTerrain() {
    const scale = 1.25, w = this.size * TW + 160, h = this.size * TH + 240;
    const canvas = document.createElement('canvas');
    canvas.width = w * scale; canvas.height = h * scale;
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale); ctx.translate(w / 2, h / 2);
    const lands = this.landTiles;
    // Translucent turquoise shelves let the actual island outline show through.
    for (const { x, y, point: p } of lands) {
      const coastal = this.tileAt(x, y).coastal || [[1, 0], [0, 1], [-1, 0], [0, -1]].some(([dx, dy]) => this.tileAt(x + dx, y + dy).terrain === 'water');
      if (coastal) {
        diamond(ctx, p.x, p.y + RISE + 9, TW / 2 + 33, TH / 2 + 18, '#4ab8b756');
        diamond(ctx, p.x, p.y + RISE + 6, TW / 2 + 15, TH / 2 + 8, '#81d2bf48');
      }
    }
    for (const { x, y, tile, point: p } of lands) {
      const sand = tile.terrain === 'sand';
      if (this.tileAt(x, y + 1).terrain === 'water') {
        polygon(ctx, [[p.x - TW / 2, p.y], [p.x, p.y + TH / 2], [p.x, p.y + TH / 2 + RISE], [p.x - TW / 2, p.y + RISE]], '#bca575');
        line(ctx, [[p.x - TW / 2 - 1, p.y + RISE + 3], [p.x, p.y + TH / 2 + RISE + 3]], '#e5e9bdad', 2);
      }
      if (this.tileAt(x + 1, y).terrain === 'water') {
        polygon(ctx, [[p.x, p.y + TH / 2], [p.x + TW / 2, p.y], [p.x + TW / 2, p.y + RISE], [p.x, p.y + TH / 2 + RISE]], '#a3956d');
        line(ctx, [[p.x, p.y + TH / 2 + RISE + 3], [p.x + TW / 2 + 1, p.y + RISE + 3]], '#e0edd0b0', 2);
      }
      const tone = random(x, y, this.island.seed || 0);
      let fill = sand ? ['#d6c693', '#d8c994', '#daca98'][Math.floor(tone * 3)] :
        tile.terrain === 'rock' ? ['#adb6a1', '#a9b09b', '#b7bda7'][Math.floor(tone * 3)] :
        ['#a7b980', '#a9b980', '#a2b57e', '#a6b67e'][Math.floor(tone * 4)];
      if (this.island.biome === 'volcanic' && !sand) fill = tile.terrain === 'rock' ? '#7e8b80' : ['#aaa578', '#a5a16f', '#9ba474'][Math.floor(tone * 3)];
      if (this.island.biome === 'marble' && tile.terrain === 'rock') fill = '#c5c7b5';
      if (this.island.biome === 'fertile' && tile.terrain === 'grass') fill = ['#96b37b', '#a0b67f', '#9bb17a'][Math.floor(tone * 3)];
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
      if (this.tileAt(x - 1, y).terrain === 'water') line(ctx, [[p.x - TW / 2, p.y], [p.x, p.y - TH / 2]], '#eee0af9c', 2.2);
      if (this.tileAt(x, y - 1).terrain === 'water') line(ctx, [[p.x, p.y - TH / 2], [p.x + TW / 2, p.y]], '#eee0af9c', 2.2);
    }
    this.terrainCache = { canvas, width: w, height: h, scale };
  }

  buildScene(buildings, signature) {
    const cache = this.terrainCache;
    const canvas = document.createElement('canvas');
    canvas.width = cache.canvas.width; canvas.height = cache.canvas.height;
    const ctx = canvas.getContext('2d');
    ctx.scale(cache.scale, cache.scale); ctx.translate(cache.width / 2, cache.height / 2);
    const occupied = new Map();
    for (const building of buildings) {
      const size = footprintOf(building);
      for (let dx = 0; dx < size; dx++) for (let dy = 0; dy < size; dy++) occupied.set(`${building.x + dx},${building.y + dy}`, building);
    }
    buildings.filter(b => b.type === 'road').forEach(b => this.drawRoad(ctx, b));
    for (const { x, y, tile } of this.landTiles) {
      const building = occupied.get(`${x},${y}`);
      if (building) {
        const far = footprintOf(building) - 1;
        if (x === building.x + far && y === building.y + far) this.drawBuilding(ctx, building, 0);
      } else this.drawNatural(ctx, x, y, tile.terrain);
    }
    this.sceneCache = { canvas, signature, occupied };
  }

  buildGrid() {
    const cache = this.terrainCache, canvas = document.createElement('canvas');
    canvas.width = cache.canvas.width; canvas.height = cache.canvas.height;
    const ctx = canvas.getContext('2d');
    ctx.scale(cache.scale, cache.scale); ctx.translate(cache.width / 2, cache.height / 2);
    for (const { point: p } of this.landTiles) diamond(ctx, p.x, p.y, TW / 2, TH / 2, null, '#f6edcd50', .7);
    this.gridCache = canvas;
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

  drawRoad(ctx, building) {
    const p = this.worldPoint(building.x, building.y);
    const point = (u, v) => [p.x + (u - v) * TW / 2, p.y + (u + v - 1) * TH / 2];
    // Matching edge color closes antialiasing gaps without dark seams.
    diamond(ctx, p.x, p.y, TW / 2, TH / 2, '#ded0ac', '#ded0ac', .7);
    polygon(ctx, [point(0, 0), point(.65, 0), point(.65, 1 / 3), point(0, 1 / 3)], '#f0e3c344');
    polygon(ctx, [point(.35, 2 / 3), point(1, 2 / 3), point(1, 1), point(.35, 1)], '#b9aa8922');
    for (const v of [1 / 3, 2 / 3]) line(ctx, [point(0, v), point(1, v)], '#b5a17e55', .65);
    for (let row = 0; row < 3; row++) {
      const u = (building.x + building.y + row) % 2 ? .35 : .65;
      line(ctx, [point(u, row / 3), point(u, (row + 1) / 3)], '#b5a17e55', .65);
    }
  }

  drawNatural(ctx, x, y, terrain) {
    const p = this.worldPoint(x, y), seed = random(x, y, this.island.seed || 0);
    if (terrain === 'forest') {
      tree(ctx, p.x + 8, p.y - 5, .66 + seed * .2, this.island.biome === 'olive' ? 'olive' : seed > .74 ? 'cypress' : 'pine', x * y);
      if (seed > .25) tree(ctx, p.x - 12, p.y + 2, .53 + seed * .17, this.island.biome === 'olive' ? 'olive' : seed < .43 ? 'cypress' : 'pine', x + y);
      if (seed > .68) tree(ctx, p.x + 14, p.y + 7, .45, 'pine', x);
    } else if (terrain === 'rock') {
      ctx.save();
      ctx.translate(p.x + (seed - .5) * 8, p.y);
      ctx.scale(.72 + seed * .42, .68 + random(x, y, 4) * .85);
      const volcanic = this.island.biome === 'volcanic', marble = this.island.biome === 'marble';
      polygon(ctx, [[-25, 1], [-16, -21], [0, -32], [19, -17], [24, 3], [3, 12]], volcanic ? '#62736c' : marble ? '#b5bdb2' : '#879e93');
      polygon(ctx, [[-25, 1], [-16, -21], [0, -32], [-3, -8], [3, 12]], '#b1bdab');
      polygon(ctx, [[0, -32], [19, -17], [2, -14], [-3, -8]], volcanic ? '#97a291' : marble ? '#f0edda' : '#d3d7c1');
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

  drawField(ctx, building, time) {
    const size = footprintOf(building);
    this.drawFootprint(ctx, building, building.type === 'farm' ? '#bca369' : '#a0a475', '#b5b285', 1.4);
    for (let sum = 0; sum < size * 2 - 1; sum++) for (let dx = 0; dx < size; dx++) {
      const dy = sum - dx;
      if (dy < 0 || dy >= size) continue;
      const p = this.worldPoint(building.x + dx, building.y + dy);
      if (building.type === 'farm') farm(ctx, p.x, p.y, time);
      else if (building.type === 'vineyard') vineyard(ctx, p.x, p.y);
      else workshop(ctx, 'olive', p.x, p.y);
    }
    const front = this.worldPoint(building.x + size - 1, building.y + size - 1);
    if (building.type === 'farm') house(ctx, front.x, front.y - 3, 1, .62);
    if (building.type === 'vineyard') { pot(ctx, front.x - 20, front.y + 9, 1.2); pot(ctx, front.x - 13, front.y + 12, 1); }
  }

  drawBuilding(ctx, building, time, ghost = false) {
    if (building.type === 'road') return;
    const size = footprintOf(building), offset = (size - 1) / 2;
    if (size > 1 && ['farm', 'olive', 'vineyard'].includes(building.type)) { this.drawField(ctx, building, time); return; }
    const center = this.worldPoint(building.x + offset, building.y + offset);
    if (size > 1) this.drawFootprint(ctx, building, '#c6bd9850', '#c3b99199', .8);
    ctx.save(); ctx.translate(center.x, center.y);
    const scale = size === 1 ? 1 : size * .86;
    ctx.scale(scale, scale);
    const p = { x: 0, y: 0 };
    if (!ghost) ellipse(ctx, p.x + 12, p.y + 6, 26, 10, '#4255442c');
    switch (building.type) {
      case 'house': residence(ctx, p.x, p.y, building.tier || 1, building.x + building.y); break;
      case 'temple': temple(ctx, p.x, p.y); break;
      case 'farm': farm(ctx, p.x, p.y, time); break;
      case 'market': market(ctx, p.x, p.y); break;
      case 'harbor': harbor(ctx, p.x, p.y); break;
      case 'warehouse': warehouse(ctx, p.x, p.y); break;
      case 'school': school(ctx, p.x, p.y); break;
      case 'theater': theater(ctx, p.x, p.y); break;
      case 'barracks': barracks(ctx, p.x, p.y); break;
      case 'monument': monument(ctx, p.x, p.y); break;
      case 'fisher': case 'claypit': case 'potter': case 'vineyard':
      case 'winery': case 'mine': case 'smithy': case 'shipyard': industry(ctx, building.type, p.x, p.y); break;
      default: workshop(ctx, building.type, p.x, p.y);
    }
    ctx.restore();
  }

  getPlacementStatus(state, x, y) {
    if (!this.tool) return { ok: true, warnings: [] };
    if (state.island?.owner && state.island.owner !== 'player') return { ok: false, warnings: [] };
    const occupied = this.getBuildingAt(x, y);
    if (this.tool === 'demolish' || this.tool === 'bulldoze') return { ok: Boolean(occupied && occupied.type !== 'harbor'), warnings: [] };
    if (typeof state.placementStatus === 'function') return state.placementStatus(this.tool, x, y);
    const definition = BUILDINGS[this.tool];
    if (!definition || this.tool === 'harbor' || state.availability?.[this.tool] === false) return { ok: false, warnings: [] };
    const size = definition.size || 1;
    const tiles = [];
    for (let dx = 0; dx < size; dx++) for (let dy = 0; dy < size; dy++) {
      const tile = this.tileAt(x + dx, y + dy);
      if (!tile.buildable || this.getBuildingAt(x + dx, y + dy)) return { ok: false, warnings: [] };
      tiles.push(tile);
    }
    if (definition.coastal && !tiles[0].coastal) return { ok: false, warnings: [] };
    const terrain = definition.terrain || definition.terrains;
    if (Array.isArray(terrain) && !terrain.includes(tiles[0].terrain)) return { ok: false, warnings: [] };
    return { ok: Object.entries(state.buildingCosts?.[this.tool] || definition.cost || {}).every(([resource, cost]) => (state.resources?.[resource] ?? 0) >= cost), warnings: [] };
  }

  isValidPlacement(state, x, y) { return this.getPlacementStatus(state, x, y).ok; }

  prepareCoverage(coverage) {
    if (this.coverageCache?.data === coverage) return this.coverageCache;
    const services = new Map();
    const colors = { market: '#d1b85c', temple: '#b6a0d6', theater: '#d79072', school: '#85b7c3' };
    for (const cell of coverage.serviceCoverage || []) {
      if (!this.tileAt(cell.x, cell.y).buildable) continue;
      const service = cell.service || 'market';
      if (!services.has(service)) services.set(service, { path: new Path2D(), color: colors[service] || '#85b7c3' });
      const path = services.get(service).path, p = this.worldPoint(cell.x, cell.y);
      path.moveTo(p.x, p.y - TH / 2); path.lineTo(p.x + TW / 2, p.y);
      path.lineTo(p.x, p.y + TH / 2); path.lineTo(p.x - TW / 2, p.y); path.closePath();
    }
    const roadKeys = new Set((coverage.connectedRoads || []).map(cell => `${cell.x},${cell.y}`));
    const roads = new Path2D();
    for (const cell of coverage.connectedRoads || []) {
      const p = this.worldPoint(cell.x, cell.y);
      roads.moveTo(p.x - 2, p.y); roads.lineTo(p.x + 2, p.y);
      for (const [dx, dy] of [[1, 0], [0, 1]]) if (roadKeys.has(`${cell.x + dx},${cell.y + dy}`)) {
        const next = this.worldPoint(cell.x + dx, cell.y + dy);
        roads.moveTo(p.x, p.y); roads.lineTo(next.x, next.y);
      }
    }
    this.coverageCache = { data: coverage, services, roads, roadKeys,
      connected: new Set(coverage.connectedBuildingIds || []), disconnected: new Set(coverage.disconnectedBuildingIds || []) };
    return this.coverageCache;
  }

  drawCoverageGround(ctx, coverage) {
    const cache = this.prepareCoverage(coverage);
    ctx.save(); ctx.globalAlpha = .24;
    for (const { path, color } of cache.services.values()) { ctx.fillStyle = color; ctx.fill(path); }
    ctx.globalAlpha = .48; ctx.lineWidth = .7;
    for (const { path, color } of cache.services.values()) { ctx.strokeStyle = color; ctx.stroke(path); }
    ctx.restore();
  }

  drawCoverageStatus(ctx, coverage, buildings) {
    const cache = this.prepareCoverage(coverage);
    ctx.save(); ctx.lineCap = 'round'; ctx.lineWidth = 3 / this.camera.zoom;
    ctx.strokeStyle = '#9cddc6'; ctx.stroke(cache.roads);
    for (const building of buildings) {
      if (building.type === 'road') {
        if (!cache.roadKeys.has(`${building.x},${building.y}`)) {
          const p = this.worldPoint(building.x, building.y);
          ellipse(ctx, p.x, p.y, 2.3 / this.camera.zoom, 1.5 / this.camera.zoom, '#d8a06e');
        }
        continue;
      }
      if (cache.connected.has(building.id)) this.drawFootprint(ctx, building, null, '#8cceb688', 1 / this.camera.zoom);
      if (cache.disconnected.has(building.id)) {
        this.drawFootprint(ctx, building, '#c9894312', '#e4ad6e', 1.3 / this.camera.zoom);
        const [px, py] = this.footprintPoints(building)[2];
        ctx.save(); ctx.translate(px, py + 5 / this.camera.zoom); ctx.scale(1 / this.camera.zoom, 1 / this.camera.zoom);
        polygon(ctx, [[0, -9], [7, 3], [-7, 3]], '#efc781', '#725c43', .8);
        line(ctx, [[0, -5], [0, -1]], '#765d3e', 1.5); ellipse(ctx, 0, 1, .8, .8, '#765d3e');
        ctx.restore();
      }
    }
    ctx.restore();
  }

  drawMerchantShips(ctx, voyages, time) {
    const visible = voyages.filter(voyage => voyage.destinationId && voyage.remaining > 0 && (voyage.islandId === this.island.id || voyage.destinationId === this.island.id)).slice(0, 4);
    if (!visible.length) return;
    const harbor = (this.getState()?.buildings || []).find(building => building.type === 'harbor');
    if (!harbor) return;
    const laneKey = `${this.islandKey}:${harbor.x},${harbor.y}`;
    if (this.harborLane?.key !== laneKey) {
      let best = null;
      for (const [dx, dy] of [[-1, 0], [0, 1], [1, 0], [0, -1]]) {
        let length = 0;
        while (length < 6 && this.tileAt(harbor.x + dx * (length + 1), harbor.y + dy * (length + 1)).terrain === 'water') length++;
        if (length && (!best || length > best.length)) best = { dx, dy, length };
      }
      if (!best) return;
      this.harborLane = { key: laneKey, near: this.worldPoint(harbor.x + best.dx, harbor.y + best.dy),
        far: this.worldPoint(harbor.x + best.dx * best.length, harbor.y + best.dy * best.length) };
    }
    visible.forEach((voyage, index) => {
      const { near, far } = this.harborLane;
      const progress = Math.max(0, Math.min(1, 1 - voyage.remaining / (voyage.duration || 1)));
      const distance = voyage.destinationId === this.island.id ? 1 - progress : progress;
      const x = near.x + (far.x - near.x) * distance + index * 9;
      const y = near.y + (far.y - near.y) * distance + 10 + index * 5;
      ship(ctx, x, y, .78, time, voyage.id || index, true);
    });
  }

  render(time = 0) {
    const ctx = this.ctx;
    const state = this.getState() || {}, buildings = state.buildings || [];
    this.syncIsland(state);
    if (!this.terrainCache) this.buildTerrain();
    const signature = buildings.map(b => `${b.id}:${b.type}:${b.x}:${b.y}:${b.tier || 1}:${footprintOf(b)}`).join('|');
    if (!this.sceneCache || this.sceneCache.signature !== signature) this.buildScene(buildings, signature);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.drawOcean(ctx, time);
    ctx.save(); ctx.translate(this.camera.x, this.camera.y); ctx.scale(this.camera.zoom, this.camera.zoom);
    const cache = this.terrainCache;
    ctx.drawImage(cache.canvas, -cache.width / 2, -cache.height / 2, cache.width, cache.height);
    if (this.coverage && state.coverage) this.drawCoverageGround(ctx, state.coverage);
    ctx.drawImage(this.sceneCache.canvas, -cache.width / 2, -cache.height / 2, cache.width, cache.height);
    if (this.coverage && state.coverage) this.drawCoverageStatus(ctx, state.coverage, buildings);
    if (this.grid || this.tool) {
      if (!this.gridCache) this.buildGrid();
      ctx.save(); ctx.globalAlpha = this.grid ? .8 : .32;
      ctx.drawImage(this.gridCache, -cache.width / 2, -cache.height / 2, cache.width, cache.height);
      ctx.restore();
    }
    const selected = state.selectedBuildingId || state.selectedId;
    const highlighted = buildings.find(b => b.id === selected);
    if (highlighted) {
      this.drawFootprint(ctx, highlighted, '#f8e3a822', '#f5e7b9dd', 1.7);
      this.drawBuilding(ctx, highlighted, time);
    }
    if (this.hovered) {
      const { x, y } = this.hovered;
      const target = this.sceneCache.occupied.get(`${x},${y}`);
      if (this.tool) {
        const status = this.getPlacementStatus(state, x, y);
        const warning = status.ok && status.warnings?.length;
        const demolition = this.tool === 'demolish' || this.tool === 'bulldoze';
        const preview = demolition && target ? target : { x, y, type: this.tool, footprint: BUILDINGS[this.tool]?.size || 1 };
        const color = !status.ok ? '#efa998' : warning ? '#e6bd70' : '#f6dfa4';
        this.drawFootprint(ctx, preview, !status.ok ? '#ce635834' : warning ? '#e4a53e24' : '#edce762b', color, 1.9);
        if (status.ok && !demolition) {
          ctx.save(); ctx.globalAlpha = .68;
          if (this.tool === 'road') this.drawRoad(ctx, preview);
          else this.drawBuilding(ctx, preview, time, true);
          ctx.restore();
        }
      } else if (target || this.tileAt(x, y).terrain !== 'water') this.drawFootprint(ctx, target || { x, y, footprint: 1 }, '#f8e3a811', '#f5e7b977', 1.1);
    }
    this.drawMerchantShips(ctx, state.voyages || [], time);
    for (const [fx, fy, scale, seed] of [[.12, .75, .82, 2], [.88, .29, .68, 7], [.12, .12, .48, 12]]) {
      const x = Math.floor(fx * this.size), y = Math.floor(fy * this.size);
      if (this.tileAt(x, y).terrain !== 'water') continue;
      const p = this.worldPoint(x, y);
      ship(ctx, p.x + Math.sin(time * .000045 + seed) * 9, p.y + 12, scale, time, seed);
    }
    // Tiny walking citizens give the settlement a human scale.
    const roads = buildings.filter(b => b.type === 'road');
    roads.slice(0, 9).forEach((b, i) => {
      const p = this.worldPoint(b.x, b.y), walk = Math.sin(time * .00035 + i * 2) * 8;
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
    this.syncIsland();
    const scale = Math.min(w / (this.size * TW + 60), h / (this.size * TH + 60));
    ctx.save(); ctx.translate(w / 2, h / 2); ctx.scale(scale, scale);
    for (let sum = 0; sum < this.size * 2 - 1; sum++) for (let x = 0; x < this.size; x++) {
      const y = sum - x;
      if (y < 0 || y >= this.size) continue;
      const t = this.tileAt(x, y), p = this.worldPoint(x, y);
      if (t.terrain === 'water') continue;
      diamond(ctx, p.x, p.y, TW / 2 + 1, TH / 2 + 1, t.terrain === 'sand' ? '#c7bd92' : t.terrain === 'forest' ? '#658d69' : t.terrain === 'rock' ? '#a3b2a3' : '#9dae7d');
    }
    (this.getState()?.buildings || []).forEach(b => {
      const size = footprintOf(b), offset = (size - 1) / 2, p = this.worldPoint(b.x + offset, b.y + offset);
      diamond(ctx, p.x, p.y - (b.type === 'road' ? 0 : 5), b.type === 'road' ? TW / 2 : 30 * size, b.type === 'road' ? TH / 2 : 15 * size, b.type === 'road' ? '#e3d4ae' : '#f6e7c5');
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
    this.sceneCache = null;
    this.gridCache = null;
    this.coverageCache = null;
    this.activePointers.clear();
  }
}
