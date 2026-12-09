import { searches } from './queries.mjs';
import { pixelIcon } from './pixel-icons.mjs';
import { mountPicker } from './pickers.mjs';

const controls = document.querySelector('.search-controls');
const filter = document.querySelector('#filter');
const topic = document.querySelector('#topic');
const range = document.querySelector('#range');
const list = document.querySelector('.search-list');
const template = document.querySelector('#preset');
const more = document.querySelector('.more');
const empty = document.querySelector('.empty-state');
const clearKeyword = document.querySelector('.clear-keyword');
const resetFilters = document.querySelector('.reset-filters');
const count = document.querySelector('#result-count');
const copyStatus = document.querySelector('#copy-status');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const dialog = document.querySelector('.query-dialog');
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
let listMotion;
let editorPreset;
let copyTimer;
let editorOpener;
let pressedBackdrop = false;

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
  const since = preset.community ? '' : ` since:${sinceDate(Number(range.value))}`;
  return `${preset.phrases}${since} -filter:replies`;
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
  const limit = showAll || topic.value !== 'all' || words.length ? matches.length : starters.length;
  const previous = visiblePresets;
  visiblePresets = matches.slice(0, limit);
  const visible = new Set(visiblePresets);

  for (const preset of presets) {
    preset.row.hidden = !visible.has(preset);
    if (!preset.row.hidden && !preset.iconReady) {
      preset.toggle.prepend(pixelIcon(preset.icon));
      preset.iconReady = true;
    }
  }
  refreshVisibleQueries();

  more.hidden = limit >= matches.length;
  more.textContent = `Show all ${matches.length} searches`;
  empty.hidden = matches.length > 0;
  clearKeyword.disabled = !filter.value;
  count.textContent = `${matches.length} ${matches.length === 1 ? 'search' : 'searches'}${more.hidden ? '' : `, showing ${visiblePresets.length}`}`;
  range.disabled = topic.value === 'community';
  range.title = range.disabled ? 'Community searches aren’t date-filtered' : '';
  syncRange();

  const changed = previous.length !== visiblePresets.length ||
    previous.some((preset, index) => preset !== visiblePresets[index]);
  if (animate && changed && !reducedMotion.matches) {
    listMotion?.cancel();
    listMotion = (matches.length ? list : empty).animate([
      { opacity: .76 }, { opacity: 1 },
    ], { duration: 145, easing: 'ease-out' });
  }
}

function refreshVisibleQueries() {
  visiblePresets.forEach(refreshQuery);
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

filter.addEventListener('input', applyFilter);
filter.addEventListener('change', saveControls);
filter.addEventListener('keydown', event => {
  if (event.key !== 'Enter' || event.isComposing || !visiblePresets.length) return;
  event.preventDefault();
  visiblePresets[0].toggle.focus();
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
dialog.addEventListener('pointerdown', event => { pressedBackdrop = event.target === dialog; });
dialog.addEventListener('click', event => {
  if (pressedBackdrop && event.target === dialog) dialog.close();
  pressedBackdrop = false;
});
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
