const FRAME_INTERVAL = 1000 / 30;
const PASS_SECONDS = 14.5;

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

export function mountAmbient(canvas, reduced) {
  const context = canvas.getContext('2d');
  if (!context) return null;

  const screen = canvas.parentElement;
  const seed = (Math.random() * 4294967296) | 0;
  let image;
  let grain;
  let offsets;
  let frame = 0;
  let elapsed = 2.8;
  let lastTime = 0;
  let paused = false;

  function paint() {
    const { width, height, data } = image;
    const pass = Math.floor(elapsed / PASS_SECONDS);
    const progress = elapsed / PASS_SECONDS - pass;
    const direction = pass % 2 === 0 ? 1 : -1;
    const phone = width < height;
    const offset = randomCell(pass, 1, 0, seed);
    const drift = direction > 0 ? progress : 1 - progress;
    const centerY = -.08 + 1.16 * drift;
    const reachX = (phone ? .22 : .25) + .035 * offset;
    const reachY = .26 + .036 * offset;
    const strength = smooth(.03, .22, progress) * (1 - smooth(.70, .92, progress));
    const side = !phone && pass % 4 >= 2 ? -1 : 1;
    const origin = (phone ? .91 : .88) - .07 * Math.sin(drift * Math.PI) + .045 * (offset - .5);

    for (let row = 0; row < height; row++) {
      const v = (row + .5) / height;
      const bend = .044 * Math.sin(v * 7.7 - drift * 3.1 + offset * 4)
        + .022 * Math.sin(v * 18.1 + drift * 4 + offset * 2);
      for (let column = 0; column < width; column++) {
        const index = row * width + column;
        const pixel = index * 4;
        if (strength === 0 || Math.abs(v - centerY) > reachY * 1.5) {
          data[pixel + 3] = 0;
          continue;
        }

        const u = (column + .5) / width;
        const edge = side === 1 ? u : 1 - u;
        const variation = grain[index];
        const horizontal = (edge - origin - bend) / reachX;
        const vertical = (v - centerY + .15 * (edge - origin)) / reachY;
        const roughness = (variation - .5) * .17 + .10 * Math.sin(v * 20 + u * 13);
        const falloff = Math.exp(-1.7 * (horizontal * horizontal + vertical * vertical) + roughness);
        // Fade one region into the fixed dot grid and leave its surroundings still.
        const light = strength * smooth(.14, .93, falloff);
        if (light === 0) {
          data[pixel + 3] = 0;
          continue;
        }

        let glint = 0;
        if (light > .38) {
          const timing = elapsed * (.32 + .26 * variation) + offsets[index];
          const cycle = Math.floor(timing);
          const phase = Math.abs(timing - cycle - .5);
          if (phase < .24 && randomCell(column, row, cycle, seed ^ 0x298f9bd1) < .045) {
            glint = smooth(.38, .92, light) * (1 - smooth(.025, .24, phase));
          }
        }
        data[pixel] = 174 + 43 * glint;
        data[pixel + 1] = 178 + 42 * glint;
        data[pixel + 2] = 184 + 39 * glint;
        data[pixel + 3] = 103 * light * (.57 + .43 * variation) + 71 * glint;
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
