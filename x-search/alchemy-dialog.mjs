import { peerInvites } from './queries.mjs';
import { mountPicker } from './pickers.mjs';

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
  const halo = dialog.querySelector('.lab-halo');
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
    scrim.style.opacity = String(value);
    halo.style.opacity = String(Math.max(0, (value - .14) / .86));
    halo.style.transform = 'scale(' + (.982 + .018 * value) + ')';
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
    scrim.style.removeProperty('opacity');
    halo.style.removeProperty('opacity');
    halo.style.removeProperty('transform');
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
  'Indie games': ['indie game', 'game dev', '#indiegamedev'],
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

function groupTopics(topics, joins) {
  const groups = [];
  topics.forEach((topic, index) => {
    if (index === 0 || joins[index - 1] === 'and') groups.push([]);
    groups.at(-1).push(topic);
  });
  return groups;
}

export function mixAlchemyTopics(topics, match, connect) {
  if (!topics.length) return '';
  const joins = Array.isArray(match) ? match : topics.slice(1).map(() => match === 'all' ? 'and' : 'or');
  const ideas = groupTopics(topics, joins).map(group => anyOf(group.flat())).join(' ');
  return connect ? peerInvites + ' ' + ideas : ideas;
}

export function mountAlchemySearch(dialog, originalQuery, setOpenQuery) {
  const input = dialog.querySelector('#alchemy-topic');
  const add = dialog.querySelector('.lab-add');
  const clear = dialog.querySelector('.lab-clear');
  const chips = dialog.querySelector('.lab-chips');
  const suggestionsSection = chips.closest('section');
  const expression = dialog.querySelector('.lab-expression');
  const selection = dialog.querySelector('.lab-selection');
  const mode = dialog.querySelector('#alchemy-mode');
  const dates = dialog.querySelector('.lab-dates');
  const preview = dialog.querySelector('#alchemy-preview');
  const view = dialog.querySelector('.lab-view');
  const output = dialog.querySelector('#alchemy-query');
  const copy = dialog.querySelector('.lab-copy');
  const open = dialog.querySelector('.lab-open');
  const feedback = dialog.querySelector('.lab-feedback');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const touch = matchMedia('(pointer: coarse)');
  const known = new Map(Object.entries(suggestedTopics).map(([label, terms]) =>
    [topicKey(label), { label, terms }]));
  const selected = new Map();
  const suggestions = new Map();
  let copyTimer;

  mountPicker(mode);
  const modeControl = mode.nextElementSibling ?? mode;

  function draftTopic() {
    const label = cleanTopic(input.value);
    if (!label) return null;
    const key = topicKey(label);
    return { key, topic: known.get(key) ?? { label, terms: [label] } };
  }

  function fitsQuery(terms) {
    return [...originalQuery(mixAlchemyTopics(terms, 'any', true), 6)].length <= 470;
  }

  function setPreview(visible) {
    preview.toggleAttribute('data-open', visible);
    preview.inert = !visible;
    view.setAttribute('aria-expanded', String(visible));
    view.textContent = visible ? 'Hide query' : 'View query';
  }

  function refresh() {
    const connect = mode.value === 'connect';
    const topics = [...selected.values()];
    const terms = topics.map(item => item.terms);
    const joins = topics.slice(1).map(item => item.join);
    const mixed = mixAlchemyTopics(terms, joins, connect);
    const query = mixed ? originalQuery(mixed, Number(dates.querySelector(':checked').value)) : '';
    const usableQuery = [...query].length <= 470 ? query : '';
    output.value = usableQuery;
    setOpenQuery(open, usableQuery);
    open.tabIndex = usableQuery ? 0 : -1;
    copy.disabled = !usableQuery;
    view.disabled = !usableQuery;
    add.disabled = !draftTopic();
    if (!usableQuery && !preview.inert) setPreview(false);
    if (query && !usableQuery) feedback.textContent = 'Remove a topic to make room.';
    return usableQuery;
  }

  function renderExpression() {
    const active = expression.contains(document.activeElement) ? document.activeElement : null;
    const entries = [...selected.values()];
    const joins = entries.slice(1).map(item => item.join);
    const grouped = joins.includes('or') && joins.includes('and');
    const groups = groupTopics(entries, joins);
    let earlier;
    const segments = groups.map(group => {
      const row = document.createElement('span');
      row.className = 'lab-branch';
      const cluster = document.createElement('span');
      cluster.className = 'lab-cluster';
      if (grouped && group.length > 1) {
        cluster.setAttribute('role', 'group');
        cluster.setAttribute('aria-label', 'Match one topic in this group');
        cluster.classList.add('lab-alternatives');
      }
      group.forEach((item, index) => {
        const part = document.createElement('span');
        part.className = 'lab-piece';
        if (earlier) {
          item.connector.textContent = item.join;
          item.connector.dataset.join = item.join;
          const next = item.join === 'or' ? 'AND' : 'OR';
          item.connector.setAttribute('aria-label', item.join.toUpperCase() + ' between ' + earlier.label + ' and ' + item.label + '. Switch to ' + next);
          item.connector.title = 'Switch to ' + next;
          (index === 0 ? row : part).append(item.connector);
        }
        part.append(item.token);
        cluster.append(part);
        earlier = item;
      });
      row.append(cluster);
      return row;
    });
    expression.replaceChildren(...segments);
    selection.hidden = entries.length === 0;
    suggestionsSection.hidden = ![...suggestions.values()].some(chip => !chip.hidden);
    if (active && expression.contains(active)) active.focus({ preventScroll: true });
  }

  function addTopic(key, topic, origin) {
    const terms = [...selected.values(), topic].map(item => item.terms);
    if (!fitsQuery(terms)) {
      feedback.textContent = 'Remove a topic to make room.';
      return false;
    }

    const token = document.createElement('button');
    token.type = 'button';
    token.className = 'lab-token';
    token.setAttribute('aria-label', 'Remove ' + topic.label);
    const name = document.createElement('span');
    name.textContent = topic.label;
    token.append(name);
    token.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 4.5l7 7m0-7-7 7"/></svg>');
    token.addEventListener('click', () => removeTopic(key));

    const connector = document.createElement('button');
    connector.className = 'lab-connector';
    connector.type = 'button';
    const entry = { ...topic, join: 'or', token, connector };
    connector.addEventListener('click', () => {
      entry.join = entry.join === 'or' ? 'and' : 'or';
      feedback.textContent = '';
      renderExpression();
      refresh();
    });

    const hadFocus = origin && document.activeElement === origin;
    feedback.textContent = '';
    selected.set(key, entry);
    const suggestion = suggestions.get(key);
    if (suggestion) suggestion.hidden = true;
    renderExpression();
    refresh();

    if (hadFocus) {
      const remaining = [...suggestions.values()].filter(button => !button.hidden);
      (remaining.find(button => origin.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING) ??
        remaining.at(-1) ?? token).focus({ preventScroll: true });
    }
    if (!reducedMotion.matches) token.animate(
      [{ opacity: .48, transform: 'translateY(3px)' }, { opacity: 1, transform: 'translateY(0)' }],
      { duration: 155, easing: 'cubic-bezier(.22, 1, .36, 1)' },
    );
    return true;
  }

  function removeTopic(key) {
    const hadFocus = document.activeElement === selected.get(key).token;
    const suggestion = suggestions.get(key);
    feedback.textContent = '';
    selected.delete(key);
    if (suggestion) suggestion.hidden = false;
    renderExpression();
    refresh();
    if (hadFocus) (suggestion ?? [...selected.values()].at(-1)?.token ?? modeControl)
      .focus({ preventScroll: true });
  }

  function acceptDraft() {
    const draft = draftTopic();
    if (!draft) return true;
    if (selected.has(draft.key)) {
      feedback.textContent = 'Already in your mix.';
      return false;
    }
    if (!addTopic(draft.key, draft.topic)) return false;
    input.value = '';
    refresh();
    return true;
  }

  for (const [key, topic] of known) {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'lab-chip';
    chip.textContent = topic.label;
    chip.addEventListener('click', () => {
      if (addTopic(key, topic, chip) && draftTopic()?.key === key) {
        input.value = '';
        refresh();
      }
    });
    chips.append(chip);
    suggestions.set(key, chip);
  }

  clear.addEventListener('click', () => {
    const hadFocus = document.activeElement === clear;
    selected.clear();
    input.value = '';
    for (const chip of suggestions.values()) chip.hidden = false;
    renderExpression();
    setPreview(false);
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
    if (acceptDraft() && touch.matches) input.blur();
  });
  add.addEventListener('click', () => {
    if (acceptDraft()) {
      if (touch.matches) input.blur();
      else input.focus({ preventScroll: true });
    }
  });
  mode.addEventListener('change', updateDraft);
  dates.addEventListener('change', updateDraft);

  view.addEventListener('click', () => setPreview(preview.inert));
  open.addEventListener('click', event => { if (!refresh()) event.preventDefault(); });
  copy.addEventListener('click', async () => {
    const query = refresh();
    if (!query) return;
    try {
      await navigator.clipboard.writeText(query);
      feedback.textContent = 'Copied.';
      copy.dataset.copied = '';
      clearTimeout(copyTimer);
      copyTimer = setTimeout(() => delete copy.dataset.copied, 1600);
    } catch {
      setPreview(true);
      output.focus({ preventScroll: true });
      output.select();
      feedback.textContent = 'Query selected. Copy it manually.';
    }
  });

  refresh();
}
