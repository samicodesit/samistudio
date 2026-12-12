import { test } from 'node:test';
import assert from 'node:assert/strict';
import { wordTimes, lead, delay } from '../headstart/timing.mjs';

const hit = (start, word = 'crypto', conf = 1) => ({ word, start, end:start + .48, conf });

test('Headstart gives the recognizer four seconds before the five-second cue', () => {
  assert.equal(lead, 5);
  assert.equal(delay - lead, 4);
});

test('Headstart rejects related words, uncertain matches and clipped fragments', () => {
  assert.deepEqual(wordTimes([hit(1, 'cryptography'), hit(2,'crypto',.34),
    { ...hit(3), end:3.12 }, hit(4, 'cryptocurrency')]), []);
});

test('Headstart maps overlapped windows to source time, without double alerts', () => {
  const first = wordTimes([hit(2.4)]);
  assert.deepEqual(first, [2.4]);
  assert.deepEqual(wordTimes([hit(3.61), hit(4.2)], first[0]), [3]);
  const [later] = wordTimes([hit(3.2 * 1200 + .5)]);
  assert.equal(later, 2400.5);
});
