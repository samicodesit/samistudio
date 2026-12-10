const handles = ['bisyriy', 'ayodejiolujare', 'adammalherbe', 'nthntrvls', 'marycher_18'];
const initialDelay = 1800;
const dwell = 5400;
const duration = 440;
const bleed = 9;
const tileSize = 3;

const clamp = (value) => Math.min(1, Math.max(0, value));

function smooth(value) {
  const x = clamp(value);
  return x * x * (3 - 2 * x);
}

function avatarTiles(side) {
  const tiles = [];
  const radius = side / 2;
  for (let y = 0; y < side; y += tileSize) {
    for (let x = 0; x < side; x += tileSize) {
      const width = Math.min(tileSize, side - x);
      const height = Math.min(tileSize, side - y);
      const dx = x + width / 2 - radius;
      const dy = y + height / 2 - radius;
      if (Math.hypot(dx, dy) > radius + .5) continue;
      const phase = ((x * 53 + y * 97) % 109) / 109;
      const travel = .06 + .15 * phase;
      tiles.push({ x, y, width, height, phase, dx: dx * travel, dy: dy * travel - 2 });
    }
  }
  return tiles;
}

function paintTiles(context, image, tiles, side, time, arriving) {
  const sourceScale = image.naturalWidth / side;
  for (const tile of tiles) {
    const delay = arriving ? .34 + tile.phase * .18 : tile.phase * .14;
    const progress = clamp((time - delay) / (arriving ? .43 : .49));
    const opacity = arriving ? 1 - (1 - progress) ** 2 : 1 - progress ** 1.5;
    if (opacity <= 0) continue;
    const drift = (1 - opacity) ** 1.15;
    context.globalAlpha = opacity;
    context.drawImage(image,
      tile.x * sourceScale, tile.y * sourceScale, tile.width * sourceScale, tile.height * sourceScale,
      bleed + tile.x + tile.dx * drift, bleed + tile.y + tile.dy * drift, tile.width, tile.height);
  }
  context.globalAlpha = 1;
}

function mountCircle(section) {
  const link = section.querySelector('.circle-profile');
  const portrait = section.querySelector('img');
  const handle = section.querySelector('.circle-handle');
  const canvas = section.querySelector('canvas');
  const meter = section.querySelector('.circle-meter > span');
  const context = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const images = handles.map((name, index) => {
    if (index === 0) return portrait.cloneNode();
    const image = new Image();
    image.decoding = 'async';
    image.fetchPriority = 'low';
    image.src = './avatars/' + name + '.jpg';
    return image;
  });

  let index = 0;
  let frame = 0;
  let firstShow = 0;
  let hovered = false;

  const timer = meter.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }],
    { duration: dwell, fill: 'both' });
  timer.pause();
  timer.currentTime = 0;

  function paused() {
    return hovered || document.hidden || document.prerendering || section.matches(':focus-within');
  }

  function paintProfile(next) {
    const name = handles[next];
    portrait.src = images[next].src;
    handle.textContent = '@' + name;
    link.href = 'https://x.com/' + name;
    index = next;
  }

  function restart() {
    cancelAnimationFrame(frame);
    frame = 0;
    canvas.hidden = true;
    canvas.style.removeProperty('opacity');
    portrait.style.removeProperty('opacity');
    handle.style.removeProperty('opacity');
    meter.style.removeProperty('opacity');
    timer.currentTime = 0;
    if (paused()) timer.pause();
    else timer.play();
  }

  function reconcile() {
    if (section.hasAttribute('data-waiting')) {
      if (paused()) {
        clearTimeout(firstShow);
        firstShow = 0;
      } else if (!firstShow) {
        firstShow = setTimeout(() => {
          firstShow = 0;
          if (paused()) return;
          section.removeAttribute('data-waiting');
          if (!reduced.matches) section.animate([{ opacity: 0 }, { opacity: 1 }],
            { duration: 150, easing: 'ease-out' });
          timer.play();
        }, initialDelay);
      }
      return;
    }
    if (paused()) {
      if (frame) restart();
      else timer.pause();
    } else if (!frame) {
      timer.play();
    }
  }

  function swap() {
    if (paused()) {
      restart();
      return;
    }
    const next = (index + 1) % handles.length;
    const from = images[index];
    const to = images[next];
    if (!to.naturalWidth) {
      restart();
      return;
    }
    if (reduced.matches || !context || !from.naturalWidth) {
      paintProfile(next);
      restart();
      return;
    }

    const side = portrait.getBoundingClientRect().width;
    const size = side + 2 * bleed;
    const scale = Math.min(devicePixelRatio || 1, 2);
    canvas.width = canvas.height = Math.round(size * scale);
    const pixelRatio = canvas.width / size;
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    const tiles = avatarTiles(side);
    const start = performance.now();

    function animate(now) {
      const time = clamp((now - start) / duration);
      if (time >= .5 && index !== next) paintProfile(next);
      if (time === 1) {
        restart();
        return;
      }
      context.clearRect(0, 0, size, size);
      paintTiles(context, from, tiles, side, time, false);
      paintTiles(context, to, tiles, side, time, true);
      const scatter = smooth(time / .16);
      const reveal = smooth((time - .64) / .30);
      const settle = smooth((time - .78) / .22);
      canvas.hidden = false;
      canvas.style.opacity = String(scatter * (1 - settle));
      portrait.style.opacity = String(time < .5 ? 1 - scatter : reveal);
      handle.style.opacity = String(.12 + .88 * smooth(Math.abs(2 * time - 1)));
      meter.style.opacity = String(1 - smooth((time - .18) / .60));
      frame = requestAnimationFrame(animate);
    }
    frame = requestAnimationFrame(animate);
  }

  timer.onfinish = swap;
  section.addEventListener('pointerenter', event => {
    if (event.pointerType === 'touch') return;
    hovered = true;
    reconcile();
  });
  section.addEventListener('pointerleave', () => { hovered = false; reconcile(); });
  section.addEventListener('focusin', reconcile);
  section.addEventListener('focusout', () => queueMicrotask(reconcile));
  document.addEventListener('visibilitychange', reconcile);
  document.addEventListener('prerenderingchange', reconcile, { once: true });
  reduced.addEventListener('change', () => {
    if (reduced.matches && frame) restart();
  });
  reconcile();
}

const featured = document.querySelector('.circle-feature');
if (featured) mountCircle(featured);
