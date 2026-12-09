import { peerInvites, searches } from './queries.mjs';
import { mountAlchemyIcon, pixelIcon } from './pixel-icons.mjs';
import { mountPicker } from './pickers.mjs';

const controls = document.querySelector('.search-controls');
const filter = document.querySelector('#filter');
const topic = document.querySelector('#topic');
const range = document.querySelector('#range');
const list = document.querySelector('.search-list');
const template = document.querySelector('#preset');
const more = document.querySelector('.more');
const empty = document.querySelector('.empty-state');
const keywordLink = document.querySelector('.keyword-link');
const clearKeyword = document.querySelector('.clear-keyword');
const resetFilters = document.querySelector('.reset-filters');
const count = document.querySelector('#result-count');
const copyStatus = document.querySelector('#copy-status');
const reduceMotionQuery = '(prefers-reduced-motion: reduce)';
const resultMotion = new Set();

const dialog = document.querySelector('#query-editor');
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

let previousKeyword;
let showAll = false;
let visiblePresets = [];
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
  return originalQuery(preset.phrases);
}

function originalQuery(phrases, days = Number(range.value)) {
  return `${phrases} since:${sinceDate(days)} -filter:replies`;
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
  setOpenQuery(editorOpen, query);
}

function refreshQuery(preset) {
  const query = (preset.edited ?? defaultQuery(preset)).trim();
  if (preset.query !== query) {
    preset.query = query;
    setOpenQuery(preset.link, query);
  }
  if (dialog.open && editorPreset === preset) setEditorQuery(query);
  return query;
}

function updateDialogViewport() {
  const activeDialog = document.querySelector('.query-dialog[open]');
  if (!activeDialog || !viewport) return;
  const covered = document.documentElement.clientHeight - viewport.height;
  const bottom = Math.max(0, covered - viewport.offsetTop);
  if (activeDialog.classList.contains('alchemy-dialog')) activeDialog.toggleAttribute('data-keyboard', covered > 100);
  activeDialog.style.setProperty('--visible-top', Math.max(0, viewport.offsetTop) + 'px');
  activeDialog.style.setProperty('--visible-bottom', bottom + 'px');
  activeDialog.style.setProperty('--visible-height', viewport.height + 'px');
}

function hideEditorNote() {
  editorNote.hidden = true;
  editorNote.textContent = '';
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
  editorOpen.setAttribute('aria-label', `Open in X: ${preset.title}`);
  editorCopy.setAttribute('aria-label', `Copy query for ${preset.title}`);
  clearTimeout(copyTimer);
  delete editorCopy.dataset.copied;
  setEditorQuery(refreshQuery(preset));
  hideEditorNote();
  dialog.showModal();
  updateDialogViewport();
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
  hideEditorNote();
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
for (const [group, entries] of Object.entries(searches)) {
  const groupPresets = [];
  const topicName = [...topic.options].find(option => option.value === group).textContent;
  for (const [title, summary, phrases, icon, starterRank] of entries) {
    const row = template.content.firstElementChild.cloneNode(true);
    const toggle = row.querySelector('.preset-toggle');
    const open = row.querySelector('.open-x');
    const preset = { group, title, phrases, icon, row, toggle, link: open, edited: null };
    preset.keywords = normalize(`${title} ${summary} ${topicName} ${phrases}`);
    toggle.querySelector('.preset-name').textContent = title;
    toggle.querySelector('small').textContent = summary;
    toggle.title = `View or edit ${title}`;
    toggle.setAttribute('aria-label', `View or edit query for ${title}`);
    toggle.addEventListener('click', () => openEditor(preset, toggle));
    open.setAttribute('aria-label', `Open in X: ${title}`);
    bindOpenLink(open, () => preset);

    if (starterRank) starterPresets[starterRank - 1] = preset;
    else groupPresets.push(preset);
  }
  remainingTopics.push(groupPresets);
}

const starters = starterPresets.filter(Boolean);
const presets = [...starters];
const topicDepth = Math.max(...remainingTopics.map(entries => entries.length));
for (let index = 0; index < topicDepth; index++) {
  for (const entries of remainingTopics) {
    if (entries[index]) presets.push(entries[index]);
  }
}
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
  const hideMore = limit >= matches.length;
  const changed = previous.length !== next.length || more.hidden !== hideMore ||
    previous.some((preset, index) => preset !== next[index]);
  const before = animate && changed && !matchMedia(reduceMotionQuery).matches ? captureResultRows(previous) : null;
  if (changed) stopResultMotion();
  visiblePresets = next;
  const visible = new Set(next);

  for (const preset of presets) {
    preset.row.hidden = !visible.has(preset);
    if (!preset.row.hidden && !preset.iconReady) {
      preset.toggle.prepend(pixelIcon(preset.icon));
      preset.iconReady = true;
    }
  }
  more.hidden = hideMore;
  more.textContent = `Show all ${matches.length} searches`;
  empty.hidden = matches.length > 0;
  refreshVisibleQueries();
  clearKeyword.disabled = !filter.value;
  count.textContent = `${matches.length} ${matches.length === 1 ? 'search' : 'searches'}${more.hidden ? '' : `, showing ${visiblePresets.length}`}`;

  if (before) animateResults(before);
}

function inView(box) {
  const top = viewport?.offsetTop ?? 0;
  return box.bottom > top && box.top < top + (viewport?.height ?? window.innerHeight);
}

function stopResultMotion() {
  for (const animation of resultMotion) animation.cancel();
  resultMotion.clear();
}

function captureResultRows(previous) {
  const positions = new Map();
  for (const element of [...previous.map(preset => preset.row), empty, more]) {
    if (element.hidden) continue;
    const box = element.getBoundingClientRect();
    if (inView(box)) positions.set(element, { top: box.top, opacity: Number(getComputedStyle(element).opacity) });
  }
  return positions;
}

function animateResults(before) {
  const elements = [...visiblePresets.map(preset => preset.row), empty, more];
  const frames = [];
  for (const element of elements) {
    if (element.hidden) continue;
    const box = element.getBoundingClientRect();
    if (!inView(box)) continue;
    const old = before.get(element);
    const shift = old ? old.top - box.top : 4;
    const offset = Math.abs(shift) <= 72 ? shift : 4;
    const opacity = old && Math.abs(shift) <= 72 ? old.opacity : .55;
    if (Math.abs(offset) < 1 && opacity === 1) continue;
    frames.push({ element, offset, opacity });
  }
  for (const { element, offset, opacity } of frames) {
    const animation = element.animate([
      { opacity, transform: `translateY(${offset}px)` },
      { opacity: 1, transform: 'translateY(0)' },
    ], { duration: 165, easing: 'cubic-bezier(.22, 1, .36, 1)' });
    resultMotion.add(animation);
    animation.onfinish = () => resultMotion.delete(animation);
  }
}

function refreshKeywordLink() {
  const term = filter.value.replace(/["\u201c\u201d]/g, '').trim().replace(/\s+/g, ' ');
  keywordLink.hidden = empty.hidden || !term;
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
  if (event?.isComposing || filter.value === previousKeyword) return;
  previousKeyword = filter.value;
  applyFilter();
}

matchMedia(reduceMotionQuery).addEventListener('change', event => {
  if (event.matches) stopResultMotion();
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
  filter.focus({ preventScroll: true });
  handleKeywordInput();
  saveControls();
});
resetFilters.addEventListener('click', () => {
  filter.value = '';
  topic.value = 'all';
  range.value = '0';
  syncTopic();
  syncRange();
  previousKeyword = filter.value;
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
  visiblePresets[starters.length]?.toggle.focus({ preventScroll: true });
});

queryText.addEventListener('input', () => {
  editorPreset.edited = queryText.value === defaultQuery(editorPreset) ? null : queryText.value;
  resetQuery.setAttribute('aria-disabled', String(editorPreset.edited === null));
  refreshQuery(editorPreset);
  hideEditorNote();
});
resetQuery.addEventListener('click', () => {
  if (editorPreset.edited === null) return;
  editorPreset.edited = null;
  queryText.value = defaultQuery(editorPreset);
  resetQuery.setAttribute('aria-disabled', 'true');
  refreshQuery(editorPreset);
  hideEditorNote();
  editorTitle.focus({ preventScroll: true });
});
scrim.addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => {
  if (dialog.open) return;
  const focused = document.activeElement;
  if (focused === document.body || dialog.contains(focused)) editorOpener?.focus({ preventScroll: true });
  editorPreset = null;
});
viewport?.addEventListener('resize', updateDialogViewport);
viewport?.addEventListener('scroll', updateDialogViewport);

readControls();
const syncTopic = mountPicker(topic);
const syncRange = mountPicker(range);
previousKeyword = filter.value;
updateList();
controls.hidden = false;
const alchemyTrigger = document.querySelector('.alchemy-trigger');
if (!alchemyTrigger.hidden) {
  const { mountAlchemyDialog, mountAlchemySearch } = await import('./alchemy-dialog.mjs');
  const alchemy = document.querySelector('#alchemy-dialog');
  mountAlchemyIcon(alchemyTrigger.querySelector('.alchemy-icon'));
  mountAlchemyIcon(alchemy.querySelector('.lab-flask'));
  mountAlchemySearch(alchemy, originalQuery, setOpenQuery);
  mountAlchemyDialog(alchemy, alchemyTrigger, updateDialogViewport);
}
