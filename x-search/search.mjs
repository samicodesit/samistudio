import { peerInvites, searches } from './queries.mjs';
import { pixelIcon } from './pixel-icons.mjs';
import { mountPicker } from './pickers.mjs';

const controls = document.querySelector('.search-controls');
const filter = document.querySelector('#filter');
const typingGlow = document.querySelector('.typing-glow');
const topic = document.querySelector('#topic');
const range = document.querySelector('#range');
const list = document.querySelector('.search-list');
const template = document.querySelector('#preset');
const more = document.querySelector('.more');
const empty = document.querySelector('.empty-state');
const keywordLink = document.querySelector('.keyword-link');
const resultExits = document.querySelector('.result-exits');
const clearKeyword = document.querySelector('.clear-keyword');
const resetFilters = document.querySelector('.reset-filters');
const count = document.querySelector('#result-count');
const copyStatus = document.querySelector('#copy-status');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const resultMotion = new Set();

const dialog = document.querySelector('.query-dialog');
const scrim = dialog.querySelector('.dialog-scrim');
const heading = dialog.querySelector('.editor-heading');
const editorTitle = document.querySelector('#editor-title');
const queryText = document.querySelector('#query-text');
const editorNote = document.querySelector('#editor-note');
const resetQuery = dialog.querySelector('.reset-query');
const editorActionBar = dialog.querySelector('.editor-actions');
const editorOpen = editorActionBar.querySelector('.open-x');
const editorCopy = editorActionBar.querySelector('.copy');
const viewport = window.visualViewport;

let showAll = false;
let visiblePresets = [];
let typingMotion;
let editorPreset;
let copyTimer;
let editorOpener;

function normalize(text) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('’', "'");
}

function sinceDate(daysAgo) {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function defaultQuery(preset) {
  if (preset.community) return `${preset.phrases} -filter:replies`;
  return originalQuery(preset.phrases);
}

function originalQuery(phrases) {
  return `${phrases} since:${sinceDate(Number(range.value))} -filter:replies`;
}

function setOpenQuery(link, query) {
  if (!query) {
    link.removeAttribute('href');
    link.setAttribute('aria-disabled', 'true');
    return;
  }
  const url = new URL('https://x.com/search');
  url.searchParams.set('q', query);
  url.searchParams.set('src', 'typed_query');
  url.searchParams.set('f', 'live');
  link.href = url.href;
  link.removeAttribute('aria-disabled');
}

function setEditorQuery(query) {
  editorCopy.disabled = !query;
  if (!editorOpen.hidden) setOpenQuery(editorOpen, query);
}

function refreshQuery(preset) {
  const query = (preset.edited ?? defaultQuery(preset)).trim();
  if (preset.query !== query) {
    preset.query = query;
    if (preset.link) setOpenQuery(preset.link, query);
  }
  if (dialog.open && editorPreset === preset) setEditorQuery(query);
  return query;
}

function updateEditorViewport() {
  if (!dialog.open || !viewport) return;
  const bottom = Math.max(0, document.documentElement.clientHeight - viewport.offsetTop - viewport.height);
  dialog.style.setProperty('--visible-bottom', `${bottom}px`);
  dialog.style.setProperty('--visible-height', `${viewport.height}px`);
}

function setEditorNote() {
  editorNote.textContent = editorPreset.community ? 'Paste into Search Community on X.' : '';
  editorNote.hidden = !editorPreset.community;
}

function openEditor(preset, opener) {
  if (dialog.open) return;
  editorPreset = preset;
  editorOpener = opener;
  stopResultMotion();
  queryText.value = preset.edited ?? defaultQuery(preset);
  resetQuery.setAttribute('aria-disabled', String(preset.edited === null));
  editorTitle.textContent = preset.title;
  heading.querySelector('.preset-icon')?.remove();
  heading.prepend(pixelIcon(preset.icon));
  editorOpen.hidden = preset.community;
  editorOpen.setAttribute('aria-label', `Open in X: ${preset.title}`);
  editorCopy.setAttribute('aria-label', `Copy query for ${preset.title}`);
  editorActionBar.classList.toggle('copy-only', preset.community);
  clearTimeout(copyTimer);
  delete editorCopy.dataset.copied;
  setEditorQuery(refreshQuery(preset));
  setEditorNote();
  dialog.showModal();
  updateEditorViewport();
  if (document.activeElement !== editorTitle) editorTitle.focus({ preventScroll: true });
}

async function copyEditedQuery() {
  const preset = editorPreset;
  if (!preset || !dialog.open) return;
  const query = refreshQuery(preset);
  if (!query) return;
  copyStatus.textContent = '';
  try {
    await navigator.clipboard.writeText(query);
  } catch {
    if (!dialog.open || editorPreset !== preset) return;
    queryText.focus({ preventScroll: true });
    queryText.setSelectionRange(0, queryText.value.length);
    editorNote.textContent = 'Query selected. Copy it manually.';
    editorNote.hidden = false;
    copyStatus.textContent = editorNote.textContent;
    return;
  }

  if (!dialog.open || editorPreset !== preset) return;
  setEditorNote();
  editorCopy.dataset.copied = '';
  copyStatus.textContent = `${preset.title} query copied.`;
  clearTimeout(copyTimer);
  copyTimer = setTimeout(() => delete editorCopy.dataset.copied, 2000);
}

function bindOpenLink(link, getPreset) {
  const onOpen = event => {
    const preset = getPreset();
    if (!preset || !refreshQuery(preset)) event.preventDefault();
  };
  link.addEventListener('click', onOpen);
  link.addEventListener('auxclick', onOpen);
}

bindOpenLink(editorOpen, () => editorPreset);
editorCopy.addEventListener('click', copyEditedQuery);

const starterPresets = [];
const remainingTopics = [];
const communityPresets = [];
for (const [group, entries] of Object.entries(searches)) {
  const community = group === 'community';
  const groupPresets = community ? communityPresets : [];
  const topicName = [...topic.options].find(option => option.value === group).textContent;
  for (const [title, summary, phrases, icon, starterRank] of entries) {
    const row = template.content.firstElementChild.cloneNode(true);
    const toggle = row.querySelector('.preset-toggle');
    const open = row.querySelector('.open-x');
    const preset = { group, title, phrases, icon, row, toggle, community, link: community ? null : open, edited: null };
    preset.keywords = normalize(`${title} ${summary} ${topicName} ${phrases}`);
    toggle.querySelector('.preset-name').textContent = title;
    toggle.querySelector('small').textContent = summary;
    toggle.title = `View or edit ${title}`;
    toggle.setAttribute('aria-label', `View or edit query for ${title}`);
    toggle.addEventListener('click', () => openEditor(preset, toggle));
    if (community) {
      open.remove();
    } else {
      open.setAttribute('aria-label', `Open in X: ${title}`);
      bindOpenLink(open, () => preset);
    }

    if (starterRank) starterPresets[starterRank - 1] = preset;
    else groupPresets.push(preset);
  }
  if (!community) remainingTopics.push(groupPresets);
}

const starters = starterPresets.filter(Boolean);
const presets = [...starters];
const topicDepth = Math.max(...remainingTopics.map(entries => entries.length));
for (let index = 0; index < topicDepth; index++) {
  for (const entries of remainingTopics) {
    if (entries[index]) presets.push(entries[index]);
  }
}
presets.push(...communityPresets);
list.append(...presets.map(preset => preset.row));

function updateList(animate = false) {
  const words = normalize(filter.value.trim()).split(/\s+/).filter(Boolean);
  const matches = presets.filter(preset =>
    (topic.value === 'all' || preset.group === topic.value) &&
    words.every(word => preset.keywords.includes(word))
  );
  const limit = showAll ? matches.length : starters.length;
  const previous = visiblePresets;
  const next = matches.slice(0, limit);
  const changed = previous.length !== next.length || previous.some((preset, index) => preset !== next[index]);
  const before = animate && changed && !reducedMotion.matches ? captureResultRows(previous) : null;
  visiblePresets = next;
  const visible = new Set(next);

  for (const preset of presets) {
    preset.row.hidden = !visible.has(preset);
    if (!preset.row.hidden && !preset.iconReady) {
      preset.toggle.prepend(pixelIcon(preset.icon));
      preset.iconReady = true;
    }
  }
  more.hidden = limit >= matches.length;
  more.textContent = `Show all ${matches.length} searches`;
  empty.hidden = matches.length > 0;
  refreshVisibleQueries();
  clearKeyword.disabled = !filter.value;
  count.textContent = `${matches.length} ${matches.length === 1 ? 'search' : 'searches'}${more.hidden ? '' : `, showing ${visiblePresets.length}`}`;
  range.disabled = topic.value === 'community';
  range.title = range.disabled ? 'Community searches aren’t date-filtered' : '';
  syncRange();

  if (before) animateResults(before, visible);
}

function inView(rect) {
  return rect.bottom > 0 && rect.top < window.innerHeight;
}

function stopResultMotion() {
  for (const animation of resultMotion) animation.cancel();
  resultMotion.clear();
  resultExits.replaceChildren();
}

function captureResultRows(previous) {
  // Read the current animated positions so fast typing can interrupt a transition.
  const positions = new Map(previous.map(preset => [preset, preset.row.getBoundingClientRect()]));
  stopResultMotion();
  return positions;
}

function animateResult(element, from, to, duration, onFinish) {
  const animation = element.animate([from, to], { duration, easing: 'cubic-bezier(.22, 1, .36, 1)' });
  resultMotion.add(animation);
  animation.onfinish = () => {
    resultMotion.delete(animation);
    onFinish?.();
  };
}

function animateResults(before, visible) {
  const next = [...visible].map(preset => [preset, preset.row.getBoundingClientRect()]);
  const maxTravel = Math.min(140, window.innerHeight / 4);

  for (const [preset, box] of before) {
    if (visible.has(preset) || !inView(box)) continue;
    const ghost = preset.row.cloneNode(true);
    ghost.hidden = false;
    Object.assign(ghost.style, { top: `${box.top}px`, left: `${box.left}px`, width: `${box.width}px` });
    resultExits.append(ghost);
    animateResult(ghost, { opacity: .46 }, { opacity: 0, transform: 'translateY(-3px)' }, 125, () => ghost.remove());
  }

  for (const [preset, box] of next) {
    if (!inView(box)) continue;
    const old = before.get(preset);
    const offset = old ? old.top - box.top : 0;
    if (old && Math.abs(offset) < 1) continue;
    const from = old && inView(old) && Math.abs(offset) <= maxTravel
      ? { transform: `translateY(${offset}px)` }
      : { opacity: .4, transform: 'translateY(5px)' };
    animateResult(preset.row, from, { opacity: 1, transform: 'translateY(0)' }, 195);
  }

  if (!visible.size) {
    animateResult(empty, { opacity: .4, transform: 'translateY(4px)' }, { opacity: 1, transform: 'translateY(0)' }, 175);
  }
}

function refreshKeywordLink() {
  const term = filter.value.replace(/["\u201c\u201d]/g, '').trim().replace(/\s+/g, ' ');
  keywordLink.hidden = empty.hidden || !term || topic.value === 'community';
  if (keywordLink.hidden) return;
  keywordLink.firstElementChild.textContent = `Search X for \u201c${term}\u201d`;
  setOpenQuery(keywordLink, originalQuery(`${peerInvites} "${term}"`));
}

function refreshVisibleQueries() {
  visiblePresets.forEach(refreshQuery);
  refreshKeywordLink();
}

function applyFilter() {
  showAll = false;
  updateList(true);
}

function readControls() {
  const params = new URLSearchParams(location.search);
  filter.value = params.get('q') ?? '';
  const savedTopic = params.get('topic');
  if (Object.hasOwn(searches, savedTopic)) topic.value = savedTopic;
  const savedRange = params.get('range');
  if ([...range.options].some(option => option.value === savedRange)) range.value = savedRange;
}

function saveControls() {
  const url = new URL(location.href);
  for (const [name, value, initial] of [
    ['q', filter.value.trim(), ''],
    ['topic', topic.value, 'all'],
    ['range', range.value, '0'],
  ]) {
    if (value === initial) url.searchParams.delete(name);
    else url.searchParams.set(name, value);
  }
  if (url.href !== location.href) history.replaceState(history.state, '', url);
}

function handleKeywordInput(event) {
  if (event.isComposing) return;
  if (!reducedMotion.matches && filter.value && typingMotion?.playState !== 'running') {
    typingMotion = typingGlow.animate([
      { opacity: .06, transform: 'scaleX(.88)' },
      { opacity: .72, transform: 'scaleX(1)', offset: .26 },
      { opacity: 0, transform: 'scaleX(1)' },
    ], { duration: 265, easing: 'ease-out' });
  }
  applyFilter();
}

reducedMotion.addEventListener('change', () => {
  if (!reducedMotion.matches) return;
  stopResultMotion();
  typingMotion?.cancel();
});
filter.addEventListener('input', handleKeywordInput);
filter.addEventListener('compositionend', handleKeywordInput);
filter.addEventListener('change', saveControls);
filter.addEventListener('keydown', event => {
  if (event.key !== 'Enter' || event.isComposing) return;
  const action = visiblePresets[0]?.toggle ?? (keywordLink.hidden ? null : keywordLink);
  if (!action) return;
  event.preventDefault();
  action.focus();
});
clearKeyword.addEventListener('click', () => {
  filter.value = '';
  applyFilter();
  saveControls();
  filter.focus();
});
resetFilters.addEventListener('click', () => {
  filter.value = '';
  topic.value = 'all';
  syncTopic();
  applyFilter();
  saveControls();
  visiblePresets[0].toggle.focus({ preventScroll: true });
});
topic.addEventListener('change', () => {
  applyFilter();
  saveControls();
});
range.addEventListener('change', () => {
  refreshVisibleQueries();
  saveControls();
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) refreshVisibleQueries();
});
window.addEventListener('focus', refreshVisibleQueries);
more.addEventListener('click', () => {
  showAll = true;
  updateList(true);
  visiblePresets[starters.length]?.toggle.focus();
});

queryText.addEventListener('input', () => {
  editorPreset.edited = queryText.value === defaultQuery(editorPreset) ? null : queryText.value;
  resetQuery.setAttribute('aria-disabled', String(editorPreset.edited === null));
  refreshQuery(editorPreset);
  setEditorNote();
});
resetQuery.addEventListener('click', () => {
  if (editorPreset.edited === null) return;
  editorPreset.edited = null;
  queryText.value = defaultQuery(editorPreset);
  resetQuery.setAttribute('aria-disabled', 'true');
  refreshQuery(editorPreset);
  setEditorNote();
  editorTitle.focus({ preventScroll: true });
});
scrim.addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => {
  if (dialog.open) return;
  editorOpener?.focus({ preventScroll: true });
  editorPreset = null;
});
viewport?.addEventListener('resize', updateEditorViewport);
viewport?.addEventListener('scroll', updateEditorViewport);

readControls();
const syncTopic = mountPicker(topic);
const syncRange = mountPicker(range);
updateList();
controls.hidden = false;
