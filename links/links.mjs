import { CLOSE_MS, OPEN_MS } from './motion.mjs';
import { pixelIcons, tipIcons } from './pixel-icons.mjs?v=drawer-motion';
import { mountAmbient } from './ambient.mjs';

const directory = document.querySelector('.directory');
const rows = [...directory.querySelectorAll('.row:has(.reveal)')];
const panels = rows.map(row => row.querySelector('.reveal'));
const control = document.querySelector('.motion-control');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const svgNS = 'http://www.w3.org/2000/svg';
const chevron = '<svg class="chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3.5 4.4 4.5L6 12.5" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"/></svg>';
let open = -1;
function makeGlyph(name) {
  const icon = document.createElementNS(svgNS, 'svg');
  icon.classList.add('glyph');
  icon.setAttribute('viewBox', '0 0 25 25');
  icon.setAttribute('aria-hidden', 'true');
  for (const point of pixelIcons[name]) {
    const cell = makeCell(point);
    if (name === 'growth') {
      const [x, y, , tone] = point;
      const phase = (x * 17 + y * 11) % 23;
      if (tone >= .55 && phase % 3 === 0) {
        cell.classList.add('pixel-echo');
        // Offset neighbouring sparks and give them different repeat periods.
        cell.style.setProperty('--echo-delay', (1720 + (phase % 8) * 58 + x * 13) + 'ms');
        cell.style.setProperty('--echo-period', (2050 + (y % 5) * 157 + (phase % 4) * 120) + 'ms');
      }
    }
    icon.append(cell);
  }
  return icon;
}

function makeCell([x, y, delay, tone], visible = true) {
  const cell = document.createElementNS(svgNS, 'rect');
  cell.classList.add('pixel');
  cell.setAttribute('x', x);
  cell.setAttribute('y', y);
  cell.setAttribute('width', visible ? '.78' : '0');
  cell.setAttribute('height', visible ? '.78' : '0');
  cell.setAttribute('rx', '.13');
  cell.style.setProperty('--tone', tone);
  cell.style.setProperty('--wait', delay + 'ms');
  return cell;
}

function toggle(index) {
  open = index === open ? -1 : index;
  rows.forEach((row, i) => {
    const active = i === open;
    row.toggleAttribute('data-open', active);
    row.querySelector('.trigger').setAttribute('aria-expanded', String(active));
    const panel = panels[i];
    panel.inert = !active;
    panel.setAttribute('aria-hidden', String(!active));
  });
}

for (const [i, row] of rows.entries()) {
  const name = row.dataset.row;
  const heading = row.querySelector('.row-heading');
  const panel = panels[i];
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'trigger';
  button.id = name + '-trigger';
  button.setAttribute('aria-controls', panel.id);
  button.setAttribute('aria-expanded', 'false');
  panel.inert = true;
  panel.setAttribute('aria-hidden', 'true');
  const icon = makeGlyph(name);
  button.append(icon, ...heading.childNodes);
  button.insertAdjacentHTML('beforeend', chevron);
  heading.append(button);
  button.addEventListener('click', () => toggle(i));
}

for (const link of directory.querySelectorAll('.row a.trigger')) {
  const name = link.closest('.row').dataset.row;
  if (pixelIcons[name]) link.prepend(makeGlyph(name));
}

for (const row of directory.querySelectorAll('.row')) {
  row.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') row.setAttribute('data-pointer-hover', '');
  });
  row.addEventListener('pointerleave', event => {
    if (event.pointerType === 'mouse') row.removeAttribute('data-pointer-hover');
  });
}
directory.style.setProperty('--open', OPEN_MS + 'ms');
directory.style.setProperty('--close', CLOSE_MS + 'ms');
directory.setAttribute('data-enhanced', '');

function setupNewsletterForms() {
  for (const form of directory.querySelectorAll('[data-newsletter]')) {
    const status = form.querySelector('.form-status');
    const button = form.querySelector('button');
    const email = form.querySelector('#growth-email');
    const newsletter = form.querySelector('[name="newsletter"]');
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (button.disabled) return;
      button.disabled = true;
      button.setAttribute('aria-busy', 'true');
      form.dataset.signupState = 'pending';
      status.textContent = 'Saving your request…';
      try {
        const response = await fetch('/api/growth-signup', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ email: email.value, newsletter: newsletter.checked }),
        });
        if (!response.ok) throw new Error('Signup failed');
        form.reset();
        form.dataset.signupState = 'success';
        status.textContent = 'You’re on the list. I’ll email you the guide when it’s ready.';
      } catch {
        delete form.dataset.signupState;
        status.textContent = 'Couldn’t save your request. Please try again.';
      } finally {
        button.removeAttribute('aria-busy');
        button.disabled = false;
      }
    });
    form.addEventListener('input', () => {
      if (button.disabled) return;
      delete form.dataset.signupState;
      status.textContent = '';
    });
    button.disabled = false;
  }
}

function setupTip() {
  const row = directory.querySelector('[data-row="coffee"]');
  const icon = row.querySelector('.glyph');
  const range = row.querySelector('.tip-range');
  const stops = [...row.querySelectorAll('.tip-step')];
  const titles = [...row.querySelectorAll('.tip-title span')];
  const checkout = row.querySelector('[data-tip-checkout]');
  const checkoutLabel = checkout.querySelector('span');
  const checkoutUrl = URL.canParse(checkout.dataset.tipCheckout) ? new URL(checkout.dataset.tipCheckout) : null;
  const hasHostedCheckout = checkoutUrl?.origin === 'https://buy.stripe.com' && checkoutUrl.pathname.length > 1;
  const amounts = [5, 10, 25, 100];
  const tipNames = ['coffee', 'lunch', 'dinner', 'Claude subscription'];
  icon.classList.add('tip-glyph');

  // Retain the same dots through the morph. Spare dots grow in when the
  // next glyph needs them and shrink away when it uses fewer.
  const count = Math.max(...tipIcons.map(shape => shape.length));
  while (icon.children.length < count) icon.append(makeCell([12, 14, 0, .8], false));
  const dots = [...icon.children];
  for (const dot of dots) {
    dot.style.x = dot.getAttribute('x') + 'px';
    dot.style.y = dot.getAttribute('y') + 'px';
    dot.style.width = dot.getAttribute('width') + 'px';
    dot.style.height = dot.getAttribute('height') + 'px';
  }

  function morph(index) {
    const available = dots.map(dot => ({
      dot,
      x: parseFloat(dot.style.x),
      y: parseFloat(dot.style.y),
      visible: parseFloat(dot.style.width) > 0,
    }));
    for (const [x, y, delay, tone] of tipIcons[index]) {
      let nearest = 0;
      let distance = Infinity;
      for (const [candidate, position] of available.entries()) {
        const d = (position.x - x) ** 2 + (position.y - y) ** 2 + (position.visible ? 0 : 14);
        if (d < distance) {
          distance = d;
          nearest = candidate;
        }
      }
      const [{ dot }] = available.splice(nearest, 1);
      dot.style.x = x + 'px';
      dot.style.y = y + 'px';
      dot.style.width = '.78px';
      dot.style.height = '.78px';
      dot.style.setProperty('--tone', tone);
      dot.style.setProperty('--wait', delay + 'ms');
    }
    for (const { dot } of available) {
      dot.style.width = '0px';
      dot.style.height = '0px';
    }
  }

  let selected = Number(range.value);
  const select = () => {
    const index = Number(range.value);
    row.style.setProperty('--tip-position', index);
    const amount = amounts[index];
    range.setAttribute('aria-valuetext', '€' + amount + ', ' + tipNames[index]);
    checkoutLabel.textContent = 'Tip €' + amount;
    if (hasHostedCheckout) {
      checkoutUrl.searchParams.set('prefilled_amount', amount * 100);
      checkout.href = checkoutUrl.href;
    }
    stops.forEach((stop, i) => stop.toggleAttribute('data-current', i === index));
    titles.forEach((title, i) => {
      title.setAttribute('aria-hidden', String(i !== index));
      title.toggleAttribute('data-before', i < index);
    });
    if (index !== selected) morph(index);
    selected = index;
  };
  range.addEventListener('input', select);
  range.disabled = false;
  select();
  if (hasHostedCheckout) checkout.removeAttribute('aria-disabled');
}

setupNewsletterForms();
setupTip();

// Center the resting layout, then let drawers grow down from the same origin.
const signal = directory.closest('.signal');
const intro = signal.querySelector('.intro');
const footer = signal.querySelector('.footer');
const triggers = [...directory.querySelectorAll('.trigger')];
function measureRestingHeight() {
  const headerHeight = triggers.reduce((height, trigger) => height + trigger.getBoundingClientRect().height, 0);
  const introGap = parseFloat(getComputedStyle(intro).marginBottom);
  const dividers = triggers.length + 1;
  const height = headerHeight + dividers + intro.getBoundingClientRect().height + introGap + footer.getBoundingClientRect().height;
  signal.style.setProperty('--closed-signal-height', height + 'px');
}

measureRestingHeight();
const layoutObserver = new ResizeObserver(measureRestingHeight);
[intro, footer, ...triggers].forEach(element => layoutObserver.observe(element));

document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || open < 0) return;
  const i = open;
  if (rows[i].contains(document.activeElement)) rows[i].querySelector('.trigger').focus();
  toggle(i);
});

const ambient = mountAmbient(document.querySelector('.ambient-light'), reduced);

function setAmbient(paused) {
  ambient?.setPaused(paused);
  document.body.toggleAttribute('data-ambient-paused', paused);
  const label = paused ? 'Resume background motion' : 'Pause background motion';
  control.setAttribute('aria-label', label);
  control.title = label;
}
control.addEventListener('click', () => {
  const paused = !document.body.hasAttribute('data-ambient-paused');
  setAmbient(paused);
  try { sessionStorage.setItem('ambient-paused', paused ? 'yes' : 'no'); } catch { /* Optional. */ }
});
try { setAmbient(sessionStorage.getItem('ambient-paused') === 'yes'); } catch { /* Optional. */ }
control.hidden = !ambient;
