const FRAME_INTERVAL = 1000 / 30;
// Ranges for choosing centres, in left, right and centre groups.
const REGIONS = [
  [[.12, .35, .10, .35], [.08, .24, .38, .68], [.16, .40, .72, .93]],
  [[.64, .89, .11, .33], [.76, .93, .38, .67], [.62, .83, .72, .93]],
  [[.33, .64, .07, .23], [.32, .67, .76, .95]],
];

function smooth(low, high, value) {
  const x = Math.max(0, Math.min(1, (value - low) / (high - low)));
  return x * x * (3 - 2 * x);
}

function randomCell(x, y, z, seed) {
  let bits = seed ^ Math.imul(x, 0x1f123bb5) ^ Math.imul(y, 0x5f356495) ^ Math.imul(z, 0x6c50b47b);
  bits = Math.imul(bits ^ (bits >>> 16), 0x7feb352d);
  bits = Math.imul(bits ^ (bits >>> 15), 0x846ca68b);
  return ((bits ^ (bits >>> 16)) >>> 0) / 4294967296;
}

function textureAt(x, y, period, seed) {
  const column = Math.floor(x / period);
  const row = Math.floor(y / period);
  const u = smooth(0, 1, x / period - column);
  const v = smooth(0, 1, y / period - row);
  const a = randomCell(column, row, 0, seed);
  const b = randomCell(column + 1, row, 0, seed);
  const c = randomCell(column, row + 1, 0, seed);
  const d = randomCell(column + 1, row + 1, 0, seed);
  return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
}

function fragmentCells(fragment, width, height, grain) {
  const basis = Math.min(width, height);
  const cx = fragment.x * width + fragment.offsetX * basis;
  const cy = fragment.y * height + fragment.offsetY * basis;
  const length = fragment.length * basis;
  const breadth = fragment.breadth * basis;
  const cos = Math.cos(fragment.angle);
  const sin = Math.sin(fragment.angle);
  const reach = 1.24 * Math.max(length, breadth);
  const left = Math.max(0, Math.floor(cx - reach));
  const right = Math.min(width, Math.ceil(cx + reach));
  const top = Math.max(0, Math.floor(cy - reach));
  const bottom = Math.min(height, Math.ceil(cy + reach));
  const cells = [];

  for (let y = top; y < bottom; y++) {
    for (let x = left; x < right; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const long = (cos * dx + sin * dy) / length;
      const cross = (-sin * dx + cos * dy) / breadth;
      if (Math.abs(long) > 1.16 || Math.abs(cross) > 1.16) continue;
      const broken = textureAt(x, y, 10, fragment.seed);
      const short = textureAt(x + 2.4, y - 3.2, 4.5, fragment.seed ^ 0x6a2a3ae1);
      const ripple = .53 * broken + .47 * short;
      const distance = long * long + cross * cross;
      const edge = 1 - smooth(.06, 1.24, distance + .35 * (.58 - ripple));
      if (edge < .025) continue;

      const index = y * width + x;
      const weight = edge * smooth(.09, .82, ripple) * (.66 + .34 * grain[index]);
      if (weight < .045) continue;
      const delay = .25 * (long + 1) + .25 * grain[index];
      const spark = weight > .23 && randomCell(x, y, 1, fragment.seed) > .952
        ? fragment.crest + .50 * (randomCell(x, y, 2, fragment.seed) - .5)
        : 0;
      cells.push({ pixel: index * 4, weight, delay, spark });
    }
  }
  return cells;
}

export function mountAmbient(canvas, reduced) {
  const context = canvas.getContext('2d');
  if (!context) return null;

  const screen = canvas.parentElement;
  const seed = (Math.random() * 4294967296) | 0;
  let image;
  let grain;
  let regions = [];
  let previousRegion = -1;
  let nextStart = 0;
  let serial = 0;
  let scenes = [];
  let frame = 0;
  let elapsed = 1.9;
  let lastTime = 0;
  let paused = false;

  function random() {
    return randomCell(serial++, 2, 0, seed);
  }

  function startScene() {
    if (!regions.length) regions = [0, 1, 2];
    const available = regions.filter(region => region !== previousRegion);
    const choices = available.length ? available : regions;
    const region = choices[Math.floor(random() * choices.length)];
    regions = regions.filter(candidate => candidate !== region);
    previousRegion = region;

    const areas = REGIONS[region];
    const [left, right, top, bottom] = areas[Math.floor(random() * areas.length)];
    const x = left + (right - left) * random();
    const y = top + (bottom - top) * random();
    const duration = 7.3 + random() * 4.5;
    const angle = random() * Math.PI * 2;
    const drift = .10 + random() * .15;
    const count = random() < .61 ? 3 : 2;
    const strength = .78 + .22 * random();
    const start = nextStart;
    const fragments = [];

    for (let i = 0; i < count; i++) {
      const travel = i === 0 ? 0 : drift * (i === 1 ? .7 : 1);
      const side = i === 2 ? -.075 - .06 * random() : .04 * random();
      const onset = i === 0 ? 0 : duration * (i === 1 ? .15 + random() * .13 : .34 + random() * .11);
      const span = Math.min(duration - onset, duration * (.60 + .17 * random()));
      const fragment = {
        x, y,
        offsetX: Math.cos(angle) * travel - Math.sin(angle) * side,
        offsetY: Math.sin(angle) * travel + Math.cos(angle) * side,
        angle: angle + (random() - .5) * 1.55,
        length: .175 + .13 * random(),
        breadth: .074 + .077 * random(),
        start: start + onset,
        duration: span,
        strength: strength * (i === 0 ? .98 : .77 + .18 * random()),
        crest: .44 + random() * .12,
        seed: (random() * 4294967296) | 0,
      };
      fragment.cells = fragmentCells(fragment, image.width, image.height, grain);
      fragments.push(fragment);
    }
    scenes.push({ end: start + duration + .8, fragments });
    nextStart = start + duration + (random() < .68 ? .42 + random() * 1.75 : -.28 - random() * .44);
  }

  function paint() {
    const { data } = image;
    while (elapsed >= nextStart) startScene();
    scenes = scenes.filter(scene => scene.end > elapsed);
    data.fill(0);

    for (const { fragments } of scenes) {
      for (const fragment of fragments) {
        const age = elapsed - fragment.start;
        if (age <= 0 || age > fragment.duration + .82) continue;
        for (const { pixel, weight, delay, spark } of fragment.cells) {
          const progress = (age - delay) / fragment.duration;
          const light = smooth(0, fragment.crest, progress) * (1 - smooth(fragment.crest, 1, progress));
          if (light <= .015) continue;

          // Asynchronous glints give the light some grain as the broader field ebbs.
          const glintTime = (progress - spark) * fragment.duration;
          const accent = spark ? smooth(-.20, -.025, glintTime) * (1 - smooth(.015, .40, glintTime)) : 0;
          const alpha = Math.min(196, fragment.strength * light * (185 * weight + 94 * accent));
          if (alpha <= data[pixel + 3]) continue;
          data[pixel] = 180 + 41 * accent;
          data[pixel + 1] = 184 + 39 * accent;
          data[pixel + 2] = 189 + 36 * accent;
          data[pixel + 3] = alpha;
        }
      }
    }
    context.putImageData(image, 0, 0);
  }

  function resize() {
    const pitch = parseFloat(getComputedStyle(screen).getPropertyValue('--pitch'));
    const width = Math.max(1, Math.ceil(screen.clientWidth / pitch));
    const height = Math.max(1, Math.ceil(screen.clientHeight / pitch));
    if (image?.width === width && image.height === height && canvas.width * pitch === parseFloat(canvas.style.width)) return;

    canvas.width = width;
    canvas.height = height;
    canvas.style.width = width * pitch + 'px';
    canvas.style.height = height * pitch + 'px';
    image = context.createImageData(width, height);
    grain = new Float32Array(width * height);
    for (let row = 0; row < height; row++) {
      for (let column = 0; column < width; column++) {
        const index = row * width + column;
        grain[index] = randomCell(column, row, 0, seed);
      }
    }
    for (const { fragments } of scenes) {
      for (const fragment of fragments) fragment.cells = fragmentCells(fragment, width, height, grain);
    }
    paint();
  }

  function tick(now) {
    const delta = now - lastTime;
    if (delta >= FRAME_INTERVAL - 1) {
      elapsed += Math.min(delta, 80) / 1000;
      lastTime = now;
      paint();
    }
    frame = requestAnimationFrame(tick);
  }

  function syncMotion() {
    if (paused || reduced.matches || document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else if (!frame) {
      lastTime = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  resize();
  new ResizeObserver(resize).observe(screen);
  reduced.addEventListener('change', syncMotion);
  document.addEventListener('visibilitychange', syncMotion);
  syncMotion();

  return {
    setPaused(value) {
      paused = value;
      syncMotion();
    },
  };
}
