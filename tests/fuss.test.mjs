import { test } from 'node:test'
import assert from 'node:assert/strict'
import { day, hour, minute, elapsed, mood, parseList } from '../fuss/model.mjs'

const now = Date.UTC(2026, 11, 12)
const task = Object.freeze({id:'local', title:'Reply to the email', created:now, done:null})

test('Fuss starts with examples once and preserves empty lists and dates', () => {
  assert.equal(parseList(null, now).length, 3)
  assert.deepEqual(parseList('[]', now), [])
  assert.deepEqual(parseList(JSON.stringify([task]), now + day), [task])
  assert.throws(() => parseList('[{}]', now))
})

test('Fuss ages tasks independently and previewing leaves the real clock untouched', () => {
  const limits = [0, 15 * minute, 2 * hour, day, 3 * day, 7 * day]
  for (const [index, time] of limits.entries()) {
    assert.equal(mood(task,now + time).pose, index)
    assert.equal(mood(task,now + time - 1).pose, Math.max(0,index - 1))
  }
  assert.match(mood(task, now + 3 * day).line, /next of kin/)
  assert.equal(mood(task, now + 365 * day).age, '1 year')
  assert.equal(mood(task, now).age, 'Just now')
  assert.equal(elapsed(day), '1 day')
  assert.equal(elapsed(23 * hour), '23 hours')
})

test('Fuss continues the same story across days and keeps the delivery deadpan', () => {
  const plant = {...task,title:'Water the plants'}
  assert.match(mood(plant,now+day).line,/priest/)
  assert.match(mood(plant,now+7*day).line,/buried/)
  for (const n of [0,1,3,7,30,365]) {
    const {speech,line} = mood(task,now+day*n)
    assert.doesNotMatch(speech+line, /[A-Z]{3}|[!]{2}|[|]/)
  }
})

test('Fuss gives the three examples different dialogue even a year later', () => {
  const list = parseList(null,now)
  for (const time of [0, day, 3 * day, 7 * day, 30 * day, 365 * day]) {
    const reactions = list.map(t => mood(t, now + time).line)
    assert.equal(new Set(reactions).size, 3)
  }
  assert.notEqual(mood(task,now).speech, mood(task,now,1).speech)
  assert.notEqual(mood(task,now).line, mood(task,now,0,[mood(task,now).line]).line)
})
