const FRAME_INTERVAL = 1000 / 30;

function smooth(low, high, value) {
  const x = Math.max(0, Math.min(1, (value - low) / (high - low)));
  return x * x * (3 - 2 * x);
}

function mix(from, to, progress) {
  return from + (to - from) * progress;
}

function randomCell(x, y, z, seed) {
  let bits = seed ^ Math.imul(x, 0x1f123bb5) ^ Math.imul(y, 0x5f356495) ^ Math.imul(z, 0x6c50b47b);
  bits = Math.imul(bits ^ (bits >>> 16), 0x7feb352d);
  bits = Math.imul(bits ^ (bits >>> 15), 0x846ca68b);
  return ((bits ^ (bits >>> 16)) >>> 0) / 4294967296;
}

function noisePlane(x, y, z, u, v, seed) {
  const top = mix(randomCell(x, y, z, seed), randomCell(x + 1, y, z, seed), u);
  const bottom = mix(randomCell(x, y + 1, z, seed), randomCell(x + 1, y + 1, z, seed), u);
  return mix(top, bottom, v);
}

function noise(x, y, z, seed) {
  const left = Math.floor(x), top = Math.floor(y), depth = Math.floor(z);
  const u = smooth(0, 1, x - left), v = smooth(0, 1, y - top);
  return mix(noisePlane(left, top, depth, u, v, seed),
    noisePlane(left, top, depth + 1, u, v, seed), smooth(0, 1, z - depth));
}

export function mountAmbient(canvas, reduced) {
  const context = canvas.getContext('2d');
  if (!context) return null;

  const screen = canvas.parentElement;
  const seed = (Math.random() * 4294967296) | 0;
  let image;
  let grain;
  let offsets;
  let field;
  let fieldWidth;
  let fieldHeight;
  let frame = 0;
  let elapsed = 2.8;
  let lastTime = 0;
  let paused = false;

  function paint() {
    const { width, height, data } = image;
    const time = elapsed * .16;
    const shortSide = Math.min(width, height);
    const aspectX = width / shortSide;
    const aspectY = height / shortSide;
    const centerX = .16 + .68 * noise(4.23, 1.79, time * .83, seed);
    const centerY = .14 + .72 * noise(9.61, 8.35, time * .71, seed);
    const tint = .22 + .58 * noise(2.87, 6.11, time * .6, seed);
    const red = 125 + 12 * tint;
    const green = 176 - 31 * tint;
    const blue = 184 + 7 * tint;

    // Sample the changing texture on a small grid so the per-dot pass stays cheap.
    for (let row = 0; row < fieldHeight; row++) {
      const v = row / (fieldHeight - 1);
      const dy = (v - centerY) * aspectY;
      for (let column = 0; column < fieldWidth; column++) {
        const u = column / (fieldWidth - 1);
        const dx = (u - centerX) * aspectX;
        const bias = 1 / (1 + 1.1 * (dx * dx + dy * dy));
        const texture = noise(u * 3 * aspectX - centerX, v * 3 * aspectY - centerY, time, seed);
        const detail = noise(u * 7 * aspectX + 8.19, v * 7 * aspectY + 2.71, time * .76, seed);
        field[row * fieldWidth + column] = (.15 + .63 * texture + .22 * detail) * (.34 + .66 * bias);
      }
    }

    const stepX = (fieldWidth - 1) / width;
    const stepY = (fieldHeight - 1) / height;
    for (let row = 0; row < height; row++) {
      const fieldY = (row + .5) * stepY;
      const top = Math.floor(fieldY);
      const v = fieldY - top;
      for (let column = 0; column < width; column++) {
        const index = row * width + column;
        const pixel = index * 4;
        const fieldX = (column + .5) * stepX;
        const left = Math.floor(fieldX);
        const u = fieldX - left;
        const sample = top * fieldWidth + left;
        const above = mix(field[sample], field[sample + 1], u);
        const below = mix(field[sample + fieldWidth], field[sample + fieldWidth + 1], u);
        const light = mix(above, below, v);
        const intensity = light * light;
        const variation = grain[index];
        const clock = elapsed * (.38 + .44 * variation) + offsets[index];
        const cycle = Math.floor(clock);
        const phase = clock - cycle;
        const peak = .32 + .36 * (offsets[index] % 1);
        const radius = .11 + .105 * variation;
        let glint = 0;

        // A dot gets a new chance to spark each cycle, independently of its neighbours.
        if (Math.abs(phase - peak) < radius && randomCell(column, row, cycle, seed ^ 0x298f9bd1) < .021 + .115 * intensity) {
          glint = (1 - smooth(0, radius, Math.abs(phase - peak))) * (.14 + .86 * light);
        }
        data[pixel] = red + 57 * glint;
        data[pixel + 1] = green + 56 * glint;
        data[pixel + 2] = blue + 53 * glint;
        data[pixel + 3] = 9 + 177 * intensity * (.67 + .33 * variation) + 127 * glint;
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
    offsets = new Float32Array(width * height);
    const shortSide = Math.min(width, height);
    fieldWidth = Math.ceil(8 * width / shortSide) + 1;
    fieldHeight = Math.ceil(8 * height / shortSide) + 1;
    field = new Float32Array(fieldWidth * fieldHeight);
    for (let row = 0; row < height; row++) {
      for (let column = 0; column < width; column++) {
        const index = row * width + column;
        grain[index] = randomCell(column, row, 0, seed);
        offsets[index] = randomCell(column, row, 1, seed) * 11;
      }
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
