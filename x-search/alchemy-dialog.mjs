import { peerInvites } from './queries.mjs';

const steps = 18;
const margin = 30;
const dustColors = ['#dff5ee', '#9dcbc3', '#8795c4', '#bac7ce'];

function noise(x, y, salt) {
  return ((x * 73 + y * 137 + salt * 41) % 211) / 211;
}

function preparePixels(width, height) {
  // Coarse tiles build the panel. Smaller dots travel into those same tiles.
  const tileSize = Math.max(8, Math.ceil(Math.sqrt(width * height / 850)));
  const columns = Math.ceil(width / tileSize);
  const rows = Math.ceil(height / tileSize);
  const masks = Array.from({ length: steps }, () => []);
  const particles = [];

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const px = x * tileSize;
      const py = y * tileSize;
      const edge = x === 0 || y === 0 || x === columns - 1 || y === rows - 1;
      const distance = Math.hypot((x / columns - .56) * 1.1, y / rows - .50);
      const reveal = Math.min(steps - 2, 2 + Math.floor(steps * (.63 * distance + .35 * noise(x, y, 1))));
      const right = Math.min(px + tileSize, width);
      const bottom = Math.min(py + tileSize, height);
      const rect = 'M' + px + ' ' + py + 'H' + right + 'V' + bottom + 'H' + px + 'Z';
      for (let stage = reveal; stage < steps; stage++) masks[stage].push(rect);

      if (edge || noise(x, y, 2) > .72) {
        const angle = noise(x, y, 3) * Math.PI * 2;
        const travel = 8 + 22 * noise(x, y, 4);
        particles.push({
          x: (px + right) / 2,
          y: (py + bottom) / 2,
          dx: Math.cos(angle) * travel,
          dy: Math.sin(angle) * travel,
          arrives: (reveal + 1) / steps,
          size: 2 + Math.floor(noise(x, y, 5) * 3),
          color: dustColors[Math.floor(noise(x, y, 6) * dustColors.length)],
        });
      }
    }
  }

  return {
    masks: masks.map(rects => rects.length ? 'path("' + rects.join('') + '")' : 'inset(50%)'),
    particles,
  };
}

export function mountAlchemyDialog(dialog, trigger, updateViewport) {
  const panel = dialog.querySelector('.dialog-inner');
  const scrim = dialog.querySelector('.dialog-scrim');
  const dust = dialog.querySelector('.alchemy-dust');
  const context = dust.getContext('2d');
  const motionQuery = '(prefers-reduced-motion: reduce)';
  let frame = 0;
  let progress = 0;
  let destination = 0;
  let scene;

  function prepareScene() {
    const box = panel.getBoundingClientRect();
    const origin = dialog.getBoundingClientRect();
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.ceil(box.width) + margin * 2;
    const height = Math.ceil(box.height) + margin * 2;
    dust.width = width * scale;
    dust.height = height * scale;
    Object.assign(dust.style, {
      left: (box.left - origin.left - margin) + 'px',
      top: (box.top - origin.top - margin) + 'px',
      width: width + 'px',
      height: height + 'px',
    });
    context.setTransform(scale, 0, 0, scale, 0, 0);
    scene = { ...preparePixels(Math.ceil(box.width), Math.ceil(box.height)), width, height };
    dust.hidden = false;
  }

  function paint(value) {
    const stage = Math.min(steps - 1, Math.floor(value * steps));
    panel.style.clipPath = scene.masks[stage];
    scrim.style.backgroundColor = 'rgb(0 0 0 / ' + (.667 * value) + ')';
    context.clearRect(0, 0, scene.width, scene.height);
    for (const {x, y, dx, dy, arrives, size, color} of scene.particles) {
      if (value >= arrives || value === 0) continue;
      const path = value / arrives;
      const remaining = Math.pow(1 - path, 1.2);
      context.globalAlpha = Math.sin(path * Math.PI) * .85;
      context.fillStyle = color;
      context.fillRect(Math.round(margin + x + dx * remaining), Math.round(margin + y + dy * remaining), size, size);
    }
    context.globalAlpha = 1;
  }

  function settle(next) {
    cancelAnimationFrame(frame);
    frame = 0;
    progress = next;
    dust.hidden = true;
    panel.style.removeProperty('clip-path');
    scrim.style.removeProperty('background-color');
    scene = null;
    if (next === 0 && dialog.open) dialog.close();
  }

  function transitionTo(next) {
    cancelAnimationFrame(frame);
    destination = next;
    if (!context || matchMedia(motionQuery).matches || progress === next || !CSS.supports('clip-path', 'path("M0 0H8V8Z")')) {
      settle(next);
      return;
    }

    prepareScene();
    const from = progress;
    const duration = (next === 1 ? 190 : 155) * Math.abs(next - from);
    const started = performance.now();
    paint(from);

    function tick(now) {
      const fraction = Math.min(1, Math.max(0, (now - started) / duration));
      if (fraction >= 1) {
        settle(next);
        return;
      }
      progress = from + (next - from) * fraction;
      paint(progress);
      frame = requestAnimationFrame(tick);
    }

    frame = requestAnimationFrame(tick);
  }

  function close(event) {
    event.preventDefault();
    if (destination !== 0) transitionTo(0);
  }

  trigger.addEventListener('click', () => {
    trigger.focus({ preventScroll: true });
    dialog.showModal();
    updateViewport();
    transitionTo(1);
  });
  scrim.addEventListener('click', close);
  dialog.addEventListener('submit', event => { if (event.target.method === 'dialog') close(event); });
  dialog.addEventListener('cancel', close);
  matchMedia(motionQuery).addEventListener('change', event => {
    if (event.matches && frame) settle(destination);
  });
}


const suggestedTopics = {
  Founders: ['solo founder', 'indie founder', 'indie hacker'],
  iOS: ['SwiftUI', 'iOS developer', 'iOS app'],
  'Game dev': ['indie game', 'game dev', '#indiegamedev'],
  'Web dev': ['web developer', 'frontend developer', 'frontend'],
  'AI tools': ['AI coding', 'Claude Code', 'Codex', 'Cursor IDE'],
  Design: ['product design', 'UI design', 'UX design'],
  'Open source': ['open source', '#opensource', 'open-source developer'],
  Writing: ['#amwriting', 'creative writing', 'writing a book'],
  Photography: ['photography', 'film photography', 'street photography'],
};

function topicKey(text) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
}

function cleanTopic(text) {
  return text.normalize('NFC').replace(/["\u201c\u201d]/g, '').trim().replace(/\s+/g, ' ');
}

function quoteTerm(term) {
  return /^[#@]?[\p{L}\p{N}_]+$/u.test(term) && !/^(?:and|or|not)$/i.test(term)
    ? term
    : '"' + term + '"';
}

function anyOf(terms) {
  const values = [...new Set(terms.map(quoteTerm))];
  return values.length === 1 ? values[0] : '(' + values.join(' OR ') + ')';
}

export function mixAlchemyTopics(topics, match, connect) {
  if (!topics.length) return '';
  const ideas = match === 'all' ? topics.map(anyOf).join(' ') : anyOf(topics.flat());
  return connect ? peerInvites + ' ' + ideas : ideas;
}

export function mountAlchemySearch(dialog, originalQuery, setOpenQuery) {
  const input = dialog.querySelector('#alchemy-topic');
  const add = dialog.querySelector('.lab-add');
  const clear = dialog.querySelector('.lab-clear');
  const chips = dialog.querySelector('.lab-chips');
  const hint = dialog.querySelector('#alchemy-mode-hint');
  const details = dialog.querySelector('.lab-query');
  const output = dialog.querySelector('#alchemy-query');
  const copy = dialog.querySelector('.lab-copy');
  const open = dialog.querySelector('.lab-open');
  const feedback = dialog.querySelector('.lab-feedback');
  const known = new Map(Object.entries(suggestedTopics).map(([label, terms]) =>
    [topicKey(label), { label, terms, custom: false }]));
  const selected = new Map();
  const buttons = new Map();

  function settings(name) {
    return dialog.querySelector('input[name="alchemy-' + name + '"]:checked').value;
  }

  function draftTopic() {
    const label = cleanTopic(input.value);
    if (!label) return null;
    const key = topicKey(label);
    return { key, topic: known.get(key) ?? { label, terms: [label], custom: true } };
  }

  function fitsQuery(terms) {
    return [...originalQuery(mixAlchemyTopics(terms, 'any', true), 6)].length <= 470;
  }

  function refresh() {
    const connect = settings('mode') === 'connect';
    const draft = draftTopic();
    const topics = [...selected.values()];
    if (draft && !selected.has(draft.key)) topics.push(draft.topic);
    const terms = topics.map(item => item.terms);
    const fits = fitsQuery(terms);
    const mixed = fits ? mixAlchemyTopics(terms, settings('match'), connect) : '';
    const query = mixed ? originalQuery(mixed, Number(settings('range'))) : '';
    output.value = query;
    setOpenQuery(open, query);
    open.tabIndex = query ? 0 : -1;
    copy.disabled = !query;
    add.disabled = !draft;
    clear.disabled = topics.length === 0;
    if (!fits) feedback.textContent = 'Remove a topic to make room.';
    hint.textContent = connect ? 'Find posts inviting people to connect.' : 'Find posts about your topics.';
    return query;
  }

  function makeChip(key, topic) {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'lab-chip';
    chip.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true">' +
      '<path class="lab-chip-plus" d="M8 3.5v9M3.5 8h9"/>' +
      '<path class="lab-chip-tick" d="m3.3 8.3 3 3L12.7 5"/>' +
      '<path class="lab-chip-remove" d="M4.5 4.5l7 7m0-7-7 7"/>' +
      '</svg>';
    chip.append(document.createTextNode(topic.label));
    chip.setAttribute('aria-pressed', 'false');
    chip.setAttribute('aria-label', topic.label);
    chip.addEventListener('click', () => toggleTopic(key, topic));
    if (topic.custom) {
      chip.dataset.custom = '';
      chips.prepend(chip);
    } else chips.append(chip);
    buttons.set(key, chip);
    return chip;
  }

  function toggleTopic(key, topic) {
    feedback.textContent = '';
    if (selected.has(key)) {
      selected.delete(key);
      const chip = buttons.get(key);
      if (topic.custom) {
        if (document.activeElement === chip) (chip.nextElementSibling ?? chip.previousElementSibling)?.focus({ preventScroll: true });
        chip.remove();
        buttons.delete(key);
      } else chip.setAttribute('aria-pressed', 'false');
    } else {
      const topics = [...selected.values(), topic].map(item => item.terms);
      if (!fitsQuery(topics)) {
        feedback.textContent = 'Remove a topic to make room.';
        return false;
      }
      selected.set(key, topic);
      const chip = buttons.get(key) ?? makeChip(key, topic);
      chip.setAttribute('aria-pressed', 'true');
      if (topic.custom) chip.setAttribute('aria-label', 'Remove ' + topic.label);
    }
    refresh();
    return true;
  }

  function addTopic() {
    const draft = draftTopic();
    if (!draft) return;
    const pending = input.value;
    input.value = '';
    if (selected.has(draft.key)) {
      refresh();
      feedback.textContent = 'Already in your mix.';
    } else if (!toggleTopic(draft.key, draft.topic)) {
      input.value = pending;
      refresh();
      return;
    }
    input.focus({ preventScroll: true });
  }

  for (const [key, topic] of known) makeChip(key, topic);

  clear.addEventListener('click', () => {
    for (const [key, topic] of selected) {
      const chip = buttons.get(key);
      if (topic.custom) {
        chip.remove();
        buttons.delete(key);
      } else chip.setAttribute('aria-pressed', 'false');
    }
    const hadFocus = document.activeElement === clear;
    selected.clear();
    input.value = '';
    details.open = false;
    feedback.textContent = '';
    refresh();
    if (hadFocus) chips.firstElementChild.focus({ preventScroll: true });
  });

  function updateDraft(event) {
    if (event.isComposing) return;
    feedback.textContent = '';
    refresh();
  }
  input.addEventListener('input', updateDraft);
  input.addEventListener('compositionend', updateDraft);
  input.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || event.isComposing) return;
    event.preventDefault();
    addTopic();
  });
  add.addEventListener('click', addTopic);
  dialog.addEventListener('change', event => {
    if (event.target.type !== 'radio') return;
    feedback.textContent = '';
    refresh();
  });
  open.addEventListener('click', event => { if (!refresh()) event.preventDefault(); });
  copy.addEventListener('click', async () => {
    const query = refresh();
    if (!query) return;
    try {
      await navigator.clipboard.writeText(query);
      feedback.textContent = 'Copied.';
    } catch {
      details.open = true;
      output.focus({ preventScroll: true });
      output.select();
      feedback.textContent = 'Query selected. Copy it manually.';
    }
  });
  refresh();
}
