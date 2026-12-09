// Polylines are drawn on the same 25 by 25 phosphor grid as the links page.
// Each line of artwork represents a separate silhouette or detail.
const outlines = {
  grokOrbit: '6,6 11,3 17,3 22,7 22,12 18,17 11,21 5,22 2,19 5,15 15,8 22,5|6,8 5,11 6,14 10,17 15,17 19,14 20,10',
  claudeBurst: '12,2 12,22|2,12 22,12|5,5 19,19|5,19 19,5|8,3 16,21|3,16 21,8|3,8 21,16|8,21 16,3',
  codingTerminal: '3,5 22,5 22,19 3,19 3,5|6,9 10,12 6,15|12,15 18,15|6,2 18,2|6,22 18,22',
  appWand: '3,3 20,3 20,8|3,3 3,21 20,21 20,16|3,7 10,7|8,17 17,8 20,11 11,20 8,17|15,10 18,13|18,4 22,4|20,2 20,6',
  agentsFlow: '9,2 15,2 15,7 9,7 9,2|12,7 12,11 5,11 5,16|12,11 20,11 20,16|2,16 8,16 8,22 2,22 2,16|17,16 23,16 23,22 17,22 17,16',
  aiChip: '6,6 19,6 19,19 6,19 6,6|3,9 6,9|3,12 6,12|3,16 6,16|19,9 22,9|19,12 22,12|19,16 22,16|9,3 9,6|15,3 15,6|9,19 9,22|15,19 15,22|10,15 12,9 15,15|11,13 14,13',
  webFramework: '3,5 22,5 22,20 3,20 3,5|3,9 22,9|8,11 5,14 8,17|17,11 20,14 17,17|14,11 11,17|6,7 6,7|9,7 9,7',
  linuxBoard: '3,4 22,4 22,21 3,21 3,4|9,8 16,8 16,15 9,15 9,8|5,8 7,8|5,11 7,11|5,15 7,15|18,9 20,9|18,12 20,12|18,15 20,15|7,18 18,18',
  rocket: '11,7 18,3 22,3 22,7 18,14 13,17 8,12 11,7|8,13 5,13 3,17 8,16|13,17 13,20 9,22 10,17|16,7 19,7 19,10 16,10 16,7|7,19 4,22',
  package: '4,7 12,3 21,7 21,18 12,22 4,18 4,7|4,7 12,11 21,7|12,11 12,22|8,5 17,9 17,13',
  chat: '3,5 22,5 22,17 10,17 5,21 5,17 3,17 3,5|9,9 10,7 14,7 16,9 16,11 12,13|12,15 12,15',
  hash: '10,4 6,21|18,4 14,21|4,10 22,10|3,16 21,16',
  peers: '6,5 10,5 12,7 12,10 10,12 6,12 4,10 4,7 6,5|2,21 2,17 5,15 12,15 15,17 15,21|16,6 20,6 22,8 22,11 20,13 17,13|17,16 21,16 23,18 23,21',
  plant: '6,16 19,16 17,22 8,22 6,16|12,16 12,8 9,5 4,5 5,10 8,12 12,12|12,9 15,5 21,4 19,10 15,12 12,12',
  spark: '12,2 14,10 22,12 14,14 12,22 10,14 2,12 10,10 12,2|5,4 5,8|3,6 7,6|20,17 20,22|18,20 22,20',
  door: '4,22 4,3 16,3 16,7|7,22 7,7 15,5 15,22 7,22|12,13 12,13|18,12 23,12 20,9|23,12 20,15|2,22 22,22',
  moon: '14,3 10,6 8,11 9,15 13,18 19,18 22,15 21,19 17,22 10,22 5,19 3,14 4,9 8,5 14,3|17,5 23,5|20,2 20,8',
  globe: '9,3 16,3 21,7 23,12 21,18 16,22 9,22 4,18 2,12 4,7 9,3|12,3 8,8 8,17 12,22|13,3 17,8 17,17 13,22|3,12 22,12',
  tools: '5,4 9,8 7,10 3,6 3,11 7,14 10,13 19,22 22,19 13,10 14,7 11,3 5,4|4,22 9,17|15,9 20,4 22,6 17,11',
  heart: '12,21 3,13 3,7 6,4 10,4 12,7 15,4 19,4 22,7 22,13 12,21|6,12 10,12 12,9 14,15 17,12 20,12',
  iphone: '8,2 17,2 19,4 19,21 17,23 8,23 6,21 6,4 8,2|10,5 15,5|10,20 15,20|10,10 13,8 16,10 16,14 13,16 10,14 10,10',
  phones: '4,6 11,6 11,22 4,22 4,6|14,2 21,2 21,18 14,18 14,2|6,19 9,19|16,15 19,15|6,9 9,9|16,5 19,5',
  android: '5,10 7,7 17,7 20,10 20,19 5,19 5,10|8,7 5,3|17,7 20,3|9,11 9,11|16,11 16,11|8,19 8,22|17,19 17,22|2,11 2,16|23,11 23,16',
  layers: '2,9 12,3 23,9 12,15 2,9|2,13 12,19 23,13|2,17 12,23 23,17|9,9 12,7 15,9 12,11 9,9',
  appTiles: '4,3 10,3 10,9 4,9 4,3|14,3 20,3 20,9 14,9 14,3|4,13 10,13 10,20 4,20 4,13|14,13 20,13 20,20 14,20 14,13|16,16 18,16 18,18 16,18 16,16',
  studio: '3,4 22,4 22,18 3,18 3,4|3,8 22,8|8,11 5,14 8,16|17,11 20,14 17,16|8,22 17,22|12,18 12,22',
  webTools: '3,6 22,6 22,21 3,21 3,6|8,6 8,3 17,3 17,6|3,11 22,11|10,10 15,10 15,15 10,15 10,10',
  browser: '3,4 22,4 22,21 3,21 3,4|3,9 22,9|6,6 6,6|9,6 9,6|12,6 12,6|7,13 12,13 12,17 7,17 7,13|15,13 19,13|15,16 19,16',
  framer: '6,3 20,3 20,9 13,9 20,15 13,15 13,22 6,15 6,3|6,9 13,9|6,15 13,15',
  brush: '9,15 18,4 21,3 22,6 12,18 9,15|9,15 6,15 4,17 4,20 2,22 8,22 12,18|16,7 19,10',
  layout: '3,3 22,3 22,21 3,21 3,3|3,8 22,8|10,8 10,21|13,11 19,11 19,14 13,14 13,11|13,17 19,17',
  cube: '12,2 22,7 22,18 12,23 2,18 2,7 12,2|2,7 12,12 22,7|12,12 12,23|7,5 17,10 17,20',
  branch: '7,6 7,18|7,15 10,12 15,12 18,9 18,7|5,2 9,2 11,4 9,7 5,7 3,4 5,2|16,3 20,3 22,5 20,8 16,8 14,5 16,3|5,17 9,17 11,20 9,23 5,23 3,20 5,17',
  server: '4,3 21,3 21,8 4,8 4,3|4,10 21,10 21,15 4,15 4,10|4,17 21,17 21,22 4,22 4,17|7,5 7,5|7,12 7,12|7,19 7,19|15,6 18,6|15,13 18,13|15,20 18,20',
  chart: '3,4 3,22 22,22|6,21 6,15 9,15 9,21|11,21 11,11 14,11 14,21|16,21 16,7 19,7 19,21|5,10 10,6 13,7 20,3',
  gear: '10,2 15,2 15,5 18,6 21,5 23,9 20,11 20,14 23,16 21,20 18,19 15,20 15,23 10,23 10,20 7,19 4,20 2,16 5,14 5,11 2,9 4,5 7,6 10,5 10,2|10,9 15,9 17,12 15,16 10,16 8,12 10,9',
  shop: '3,9 6,3 19,3 22,9 3,9|3,9 3,12 6,14 9,12 12,14 15,12 18,14 22,12 22,9|5,14 5,22 20,22 20,14|10,22 10,16 15,16 15,22',
  tag: '3,12 13,2 22,2 22,11 12,21 3,12|16,5 19,5 19,8 16,8 16,5|7,13 13,7|10,16 16,10',
  target: '9,3 16,3 21,8 21,16 16,21 8,21 3,16 3,9 9,3|9,7 15,7 18,10 18,15 15,18 9,18 6,15 6,10 9,7|10,11 14,11 14,15 10,15 10,11|12,13 22,3 22,7|22,3 18,3',
  gamepad: '7,7 18,7 21,9 23,17 21,20 18,19 15,16 10,16 7,19 4,20 2,17 4,9 7,7|6,12 11,12|8,10 8,14|17,11 17,11|20,13 20,13',
  swords: '3,3 7,4 18,15 15,18 4,7 3,3|22,3 18,4 7,15 10,18 21,7 22,3|4,15 10,21|3,22 7,18|15,21 21,15|22,22 18,18',
  engine: '3,8 8,8 8,5 16,5 16,8 21,8 21,11 23,11 23,17 20,17 18,20 8,20 4,16 3,16 3,8|11,10 15,10 13,13 16,13 10,18 12,14 9,14 11,10',
  arcade: '6,3 18,3 20,6 20,13 22,15 22,22 3,22 3,15 5,13 5,6 6,3|8,6 17,6 17,12 8,12 8,6|3,16 22,16|8,15 8,12|14,18 14,18|18,18 18,18',
  timer: '8,6 17,6 22,11 22,17 17,22 8,22 3,17 3,11 8,6|12,6 12,2|9,2 16,2|12,10 12,14 16,14|19,8 22,5',
  palette: '8,4 16,3 21,6 23,11 21,15 15,15 13,18 15,21 11,22 6,20 3,16 2,11 4,7 8,4|6,10 7,9|10,7 11,6|15,7 16,6|19,10 20,10',
  ptFlag: '5,3 5,23|5,4 21,4 19,10 21,16 5,16|10,7 13,7 15,10 13,13 10,13 8,10 10,7',
  ptChat: '3,4 21,4 21,17 10,17 5,21 5,17 3,17 3,4|8,14 8,7 13,7 15,9 13,11 8,11|17,14 19,14',
  esSun: '9,7 16,7 19,10 19,16 16,19 9,19 6,16 6,10 9,7|12,2 12,4|12,22 12,23|2,13 4,13|21,13 23,13|4,5 6,7|19,7 21,5|4,21 6,19|19,19 21,21',
  esGame: '4,7 20,7 23,17 20,20 15,16 10,16 5,20 2,17 4,7|7,10 7,15|5,12 10,12|15,10 20,10|16,13 19,13|11,3 15,3',
  zhChat: '3,4 22,4 22,17 11,17 6,21 6,17 3,17 3,4|8,7 17,7 17,14 8,14 8,7|12,5 12,16',
  jpGate: '3,5 6,7 19,7 22,5|5,10 20,10|7,7 7,22|17,7 17,22|4,14 21,14|11,8 14,8 14,12 11,12 11,8',
  jpWave: '3,15 7,11 11,11 17,16 20,16 23,13|2,20 6,16 10,16 15,21 19,21 23,18|12,8 15,4 19,4 22,8|15,8 19,8',
  jpApp: '6,3 19,3 21,5 21,21 19,23 6,23 4,21 4,5 6,3|8,6 17,6|8,15 8,11 11,9 15,9 18,11 18,15 15,17 11,17 8,15|10,20 15,20',
  jpGame: '5,7 20,7 22,9 22,20 20,22 5,22 3,20 3,9 5,7|5,7 8,3 17,3 20,7|5,12 19,12|8,15 8,19|6,17 10,17|16,16 16,16|19,18 19,18',
  jpTeam: '2,5 10,5 10,12 5,12 2,15 2,5|14,4 22,4 22,14 18,10 14,10 14,4|5,22 5,19 9,16 13,16 17,19 17,22|9,13 12,13 13,15 12,16 9,16 8,15 9,13',
  krCircle: '9,3 16,3 21,7 23,12 21,18 16,22 9,22 4,18 2,12 4,7 9,3|3,12 7,8 11,8 13,12 15,16 19,16 22,12',
  nlWindmill: '7,22 9,13 15,13 18,22 7,22|12,12 5,5 7,3 14,10|12,12 19,5 21,7 14,14|12,12 5,19 3,17 10,10|12,12 19,19 17,21 10,14|3,22 22,22',
  frTower: '12,2 10,9 8,15 4,22 9,22 9,20 12,18 15,20 15,22 20,22 16,15 14,9 12,2|8,12 16,12|6,16 18,16|11,7 13,7',
  deCastle: '3,7 3,3 6,3 6,6 9,6 9,3 12,3 12,9 14,9 14,6 17,6 17,3 21,3 21,21 3,21 3,7|8,21 8,16 10,14 14,14 16,16 16,21|6,9 6,13|18,9 18,13',

};

const namespace = 'http://www.w3.org/2000/svg';
const cache = new Map();

function rasterize(outline, width) {
  const cells = new Set();
  for (const stroke of outline.split('|')) {
    const vertices = stroke.split(' ').map(point => point.split(',').map(Number));
    for (let index = 1; index < vertices.length; index++) {
      const [x, y] = vertices[index - 1];
      const [endX, endY] = vertices[index];
      const steps = Math.max(1, Math.abs(endX - x), Math.abs(endY - y));
      for (let step = 0; step <= steps; step++) {
        const col = Math.round(x + (endX - x) * step / steps);
        const row = Math.round(y + (endY - y) * step / steps);
        cells.add(row * width + col);
      }
    }
  }

  return cells;
}

function compile(outline) {
  const planes = ['', '', ''];
  for (const cell of rasterize(outline, 25)) {
    const x = cell % 25;
    const y = Math.floor(cell / 25);
    const plane = (x + y * 2) % 7;
    const tone = plane < 1 ? 2 : plane < 3 ? 1 : 0;
    planes[tone] += `M${x} ${y}h.84v.84h-.84Z`;
  }
  return planes;
}

export function pixelIcon(name) {
  if (!cache.has(name)) cache.set(name, compile(outlines[name]));
  const svg = document.createElementNS(namespace, 'svg');
  svg.setAttribute('viewBox', '0 0 25 25');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('preset-icon');
  for (const plane of cache.get(name)) {
    const path = document.createElementNS(namespace, 'path');
    path.setAttribute('d', plane);
    svg.append(path);
  }
  return svg;
}

// The static engraving and the moving trace share the same 54-column pixel grid.
const flaskGrid = 54;
const flaskOutline = '19,8 32,8 34,10 34,12 32,14 32,21 43,37 45,42 43,47 39,50 15,50 11,47 9,42 11,37 22,21 22,14 19,12 19,8';
const liquidSurface = '14,35 18,34 22,34 26,36 30,37 33,36 36,34 40,34';

function paintFlask(canvas, outline) {
  const ctx = canvas.getContext('2d');
  const pitch = canvas.width / flaskGrid;
  ctx.scale(pitch, pitch);

  ctx.fillStyle = '#141a21';
  ctx.beginPath();
  outline.forEach(cell => ctx.lineTo(cell % flaskGrid + .5, Math.floor(cell / flaskGrid) + .5));
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.clip();
  const surfaceRows = new Map([...rasterize(liquidSurface, flaskGrid)].map(cell => [cell % flaskGrid, Math.floor(cell / flaskGrid)]));
  for (let x = 9; x <= 45; x++) {
    for (let y = surfaceRows.get(Math.min(40, Math.max(14, x))); y < 50; y++) {
      const variation = (x * 13 + y * 7) % 17;
      ctx.fillStyle = y < 39 ? (variation < 6 ? '#4a7473' : '#2c4a4b')
        : (variation < 4 ? '#424262' : variation < 11 ? '#292b43' : '#1d2434');
      ctx.fillRect(x + .08,y + .08,.84,.84);
    }
  }
  ctx.restore();

  const stroke = (path, color, size = .82) => {
    ctx.fillStyle = color;
    for (const cell of rasterize(path, flaskGrid)) {
      ctx.fillRect(cell % flaskGrid + (1 - size) / 2, Math.floor(cell / flaskGrid) + (1 - size) / 2, size, size);
    }
  };

  stroke('13,36 17,33 21,32 25,34 29,35 33,34 37,32 41,34', '#315357');
  stroke(liquidSurface, '#82c6ba');
  stroke('17,35 20,35|23,35 26,36|34,36 36,35|37,35 39,35', '#b0e5c9', .66);
  stroke('13,43 15,46 18,47 36,47 39,46 41,42', '#617090');
  stroke('17,46 21,46|27,46 34,46', '#a8a2c2', .67);
  stroke('22,13 31,13|24,19 24,23 16,35|15,37 14,39|30,16 30,22 37,34', '#758b96', .73);
  stroke('23,24 21,27|19,30 18,32|28,17 28,21|19,43 20,43|34,43 35,42|22,40 22,40', '#bfddd9', .70);
  stroke('20,11 32,11|22,10 23,10|26,10 28,10', '#ae9b84', .80);
  stroke('19,8 31,8|17,43 17,43|38,40 38,40', '#d2c3ad', .72);
  stroke(flaskOutline, '#869da6');
  stroke('32,14 32,21 43,37 45,42 43,47 39,50', '#607486');

  stroke('26,28 27,27 28,28 27,29 26,28|30,33 31,32 32,33 31,34 30,33', '#a1beb8', .63);
  stroke('10,22 10,26|8,24 12,24|43,13 43,19|40,16 46,16|37,22 37,22', '#4b6269', .62);
  stroke('10,24 10,24|43,16 43,16|9,30 9,30|47,25 47,25', '#b5c5b9', .64);
}

export function mountAlchemyIcon(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const outline = [...rasterize(flaskOutline, flaskGrid)];
  const still = document.createElement('canvas');
  still.width = canvas.width;
  still.height = canvas.height;
  paintFlask(still, outline);
  const pitch = canvas.width / flaskGrid;
  const cycleMs = 4800;
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  let lastFrame = 0;
  let frameRequest = 0;
  let visible = true;

  function draw(phase) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(still, 0, 0);
    if (phase === null) return;

    const cursor = phase * outline.length;
    const current = Math.floor(cursor);
    ctx.fillStyle = '#d7fff1';
    ctx.globalCompositeOperation = 'lighter';
    for (let tail = 14; tail >= 0; tail--) {
      const cell = outline[(current + outline.length - tail) % outline.length];
      ctx.globalAlpha = .76 * Math.pow(1 - (tail + cursor - current) / 15, 2);
      const x = (cell % flaskGrid) * pitch + .15 * pitch;
      const y = Math.floor(cell / flaskGrid) * pitch + .15 * pitch;
      ctx.fillRect(x, y, pitch * .70, pitch * .70);
    }

    const shimmer = Math.pow(Math.max(0, Math.cos((phase - .16) * Math.PI * 2)), 5);
    ctx.fillStyle = '#e7e6cb';
    ctx.globalAlpha = .64 * shimmer;
    ctx.fillRect(43.15 * pitch, 16.15 * pitch, .7 * pitch, .7 * pitch);
    ctx.globalAlpha = .22 * shimmer;
    ctx.fillRect(42.15 * pitch, 16.15 * pitch, .7 * pitch, .7 * pitch);
    ctx.fillRect(44.15 * pitch, 16.15 * pitch, .7 * pitch, .7 * pitch);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  function tick(now) {
    if (now - lastFrame >= 1000 / 32) {
      draw((now % cycleMs) / cycleMs);
      lastFrame = now;
    }
    frameRequest = requestAnimationFrame(tick);
  }

  function syncMotion() {
    const active = visible && !document.hidden && !preference.matches;
    if (active && !frameRequest) frameRequest = requestAnimationFrame(tick);
    if (!active && frameRequest) {
      cancelAnimationFrame(frameRequest);
      frameRequest = 0;
      if (preference.matches) draw(null);
    }
  }

  draw(null);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncMotion();
  }).observe(canvas);
  document.addEventListener('visibilitychange', syncMotion);
  preference.addEventListener('change', syncMotion);
}
