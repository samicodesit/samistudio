
const FRAME_INTERVAL = 1000 / 30;

function smooth(low, high, value) {
  const x = Math.max(0, Math.min(1, (value - low) / (high - low)));
  return x * x * (3 - 2 * x);
}

function dotSeed(column, row) {
  let n = Math.imul(column + 13, 374761393) ^ Math.imul(row + 31, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

export function mountAmbient(canvas, reduced) {
  const context = canvas.getContext('2d');
  if (!context) return null;

  const screen = canvas.parentElement;
  let image;
  let seeds;
  let frame = 0;
  let elapsed = 2.8;
  let lastTime = 0;
  let paused = false;

  function paint() {
    const { width, height, data } = image;
    const t = elapsed;
    for (let row = 0; row < height; row++) {
      const v = (row + .5) / height;
      // The field bends through the grid. Its width and bend change over time.
      const bend = .59 + .25 * Math.cos(v * 5.2 + t * .16)
        + .105 * Math.sin(v * 9.1 - t * .27) + .11 * Math.sin(t * .22);
      const widthAtRow = .30 + .083 * Math.sin(v * 6.7 - t * .29);
      const phaseAtRow = v * 5.6 + .67 * Math.sin(v * 6.2 + t * .22) - t * .47;
      const tint = .5 + .5 * Math.sin(v * 3.8 - t * .22 + 1.4);
      const red = 129 + 40 * tint;
      const green = 176 - 47 * tint;
      const blue = 184 - 15 * tint;

      for (let column = 0; column < width; column++) {
        const index = row * width + column;
        const pixel = index * 4;
        const u = (column + .5) / width;
        const distance = Math.abs(u - bend) / widthAtRow;
        const field = 1 - smooth(.13, 1.45, distance);
        const phase = phaseAtRow - u * 3.2;
        const pass = .50 + .50 * Math.cos(phase);
        const texture = .88 + .12 * Math.sin(phase * 2.3 + u * 5.6);
        const seed = seeds[index];
        const twinklePhase = (t * (.27 + seed * .24) + seed * 31 + v * .55) % 1;
        const twinkle = seed > .93 ? 1 - smooth(.025, .24, Math.abs(twinklePhase - .5)) : 0;
        const glint = twinkle * smooth(.2, .8, field) * (.28 + .72 * pass);
        const brightness = field * texture * (.13 + .66 * pass) * (.74 + .26 * seed);
        data[pixel] = red + 65 * glint;
        data[pixel + 1] = green + 58 * glint;
        data[pixel + 2] = blue + 51 * glint;
        data[pixel + 3] = 181 * brightness + 96 * glint;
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
    seeds = new Float32Array(width * height);
    for (let row = 0; row < height; row++) {
      for (let column = 0; column < width; column++) {
        seeds[row * width + column] = dotSeed(column, row);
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
