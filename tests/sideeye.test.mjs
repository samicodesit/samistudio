import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { shift, start, comment, mark, ready, remove, summary } from '../sideeye/model.mjs';

const day = '2026-12-12';
const tomorrow = shift(day, 1);
test('Sideeye uses its own canonical route and share image', async () => {
  const page = await readFile(new URL('../sideeye/index.html', import.meta.url), 'utf8');
  assert.match(page, /rel="canonical" href="https:\/\/samistudio\.nl\/sideeye\/"/);
  assert.match(page, /property="og:image" content="https:\/\/samistudio\.nl\/sideeye\/share\.jpg"/);
});

test('Sideeye stores reversible skips, check-ins and the latest roast', () => {
  const state = start(day);
  const reaction = () => comment(state, day, day);
  const initial = reaction();
  mark(state, day, 'h2', 'skip');
  const first = reaction();
  assert.match(first, /page/);
  mark(state, day, 'h1', 'skip');
  assert.notEqual(reaction(), first);
  mark(state, day, 'h1', 'skip');
  assert.equal(reaction(), first);
  mark(state, day, 'h2', 'done');
  assert.equal(summary(state, day).done, 1);
  assert.equal(summary(state, day).skips.length, 0);
  mark(state, day, 'h2', 'done');
  assert.equal(reaction(), initial);
  for (const h of state.habits) mark(state, day, h.id, 'done');
  assert.equal(reaction(), 'Fine. I’m impressed.');
  assert.equal(summary(state, tomorrow).done, 0);
  assert.doesNotMatch(comment(state, tomorrow, tomorrow), /yesterday/);
});

test('Sideeye respects local calendar boundaries, schedule revisions and corrections', () => {
  assert.equal(shift('2026-03-29', 1), '2026-03-30');
  assert.equal(shift('2026-10-25', 1), '2026-10-26');
  assert.equal(shift('2027-01-01', -1), '2026-12-31');
  const state = start(day);
  const h = state.habits[0];
  assert.equal(ready(h, shift(day, -1)), false);
  assert.match(comment(state, tomorrow, tomorrow), /yesterday/);
  h.schedule[tomorrow] = '01234';
  assert.equal(ready(h, day), true);
  assert.equal(ready(h, tomorrow), false);
  assert.equal(ready(h, shift(day, 2)), true);
  mark(state, day, h.id, 'done');
  assert.equal(summary(state, day).done, 1);
  remove(state, h.id);
  assert.deepEqual(state.log, {});
  assert.equal(summary(state, day).total, 3);
});
