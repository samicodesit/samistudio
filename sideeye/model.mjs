export const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const pad = (n) => String(n).padStart(2, '0');
export const key = (d) => [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-');
export const date = (k) => new Date(k + 'T12:00:00');
export const weekday = (d) => (d.getDay() + 6) % 7;
export function shift(k, n) {
  const d = date(k);
  d.setDate(d.getDate() + n);
  return key(d);
}
export const daily = '0123456';
function dayNumber(k) {
  const [year, month, day] = k.split('-').map(Number);
  return Date.UTC(year, month - 1, day) / 86400000;
}
export function start(day) {
  const starters = [
    ['walk', 'Walk 30 minutes'],
    ['drop', 'Drink 2L of water'],
    ['book', 'Read 10 pages'],
    ['moon', 'In bed by 11'],
  ];
  return {
    start: day,
    tone: 'Dry',
    habits: starters.map(([icon, name], i) => ({
      id: 'h' + i,
      name,
      icon,
      schedule: { [day]: daily },
    })),
    log: {},
  };
}
export function ready(habit, day) {
  const since = Object.keys(habit.schedule)
    .filter((k) => k <= day)
    .sort()
    .at(-1);
  return !!since && habit.schedule[since].includes(weekday(date(day)));
}
export function summary(state, day) {
  const rows = state.habits.filter((h) => ready(h, day));
  const marks = state.log[day] || {};
  const done = rows.filter((h) => marks[h.id] === 'done').length;
  const skips = Object.keys(marks).filter((id) => marks[id] === 'skip' && rows.some((h) => h.id === id));
  return { rows, marks, done, skips, total: rows.length };
}
export function mark(state, day, id, action) {
  if (!state.habits.some((h) => h.id === id && ready(h, day))) return;
  const marks = (state.log[day] ??= {});
  const previous = marks[id];
  delete marks[id];
  if (action !== previous) marks[id] = action;
  if (!Object.keys(marks).length) delete state.log[day];
}
export function remove(state, id) {
  state.habits = state.habits.filter((h) => h.id !== id);
  for (const [k, v] of Object.entries(state.log)) {
    delete v[id];
    if (!Object.keys(v).length) delete state.log[k];
  }
}

const lines = {
  walk: [
    'The pavement misses you.',
    'Your shoes are still in mint condition.',
    'A big day for the couch.',
    'Even the fridge was a bit far, huh?',
  ],
  drop: [
    'Your water bottle is a lovely vase.',
    'Saving it for a drought?',
    'Hydration by proximity. Bold.',
    'That bottle’s just a prop, huh?',
  ],
  book: [
    'The bookmark holds its ground.',
    'Same page as yesterday. Literally.',
    'Your bookshelf is just wallpaper.',
    'Your thumb can scroll but it can’t turn a page?',
  ],
  moon: [
    'One more episode. Sure.',
    'Tomorrow morning sends its regards.',
    'Your phone has a better bedtime routine.',
    'Can’t wait for the alarm negotiations.',
  ],
  lift: [
    'Rest day again?',
    'Those weights won’t lift themselves.',
    'Your gym loves clients like you.',
    'Your membership is a donation.',
  ],
  pen: [
    'The blank page wins again.',
    'Another day of thinking about writing.',
    'Writer’s block, minus the writing.',
    'That pen is on paid leave.',
  ],
  sun: [
    'You took a break from taking a break.',
    'Even relaxing was a stretch.',
    'No time to sit still? Really?',
    'Busy doing absolutely nothing else.',
  ],
  target: [
    'We’ll call that a rehearsal.',
    'You put more effort into the list.',
    'You really showed that checkbox.',
    'That took some serious lack of effort.',
  ],
};
const patterns = {
  walk: /\b(walk|jog|run|steps|walking|running)\b/i,
  drop: /\b(water|hydrate)\b/i,
  book: /\b(read|books?|pages)\b/i,
  moon: /\b(sleep|bed|bedtime)\b/i,
  lift: /\b(gym|workout|weights|lift)\b/i,
  pen: /\b(write|writing|journal)\b/i,
  sun: /\b(meditate|relax|meditation)\b/i,
};
export function guess(name) {
  return Object.keys(patterns).find((icon) => patterns[icon].test(name)) || 'target';
}
export function comment(state, day, today) {
  const { done, skips, total, rows, marks } = summary(state, day);
  if (!total)
    return day !== today
      ? 'Nothing on the books.'
      : state.habits.length
        ? 'A day off. Officially.'
        : 'Give me something to judge.';
  if (done === total) return 'Fine. I’m impressed.';
  if (skips.length) {
    const habit = rows.find((h) => h.id === skips.at(-1));
    const topic = guess(habit.name);
    const pool = lines[topic];
    const seed = dayNumber(day);
    if (state.tone === 'Gentle') return [pool[0], 'Okay, one little detour.', 'Tomorrow, then?'][seed % 3];
    if (skips.length === total && total > 1) return 'A clean sweep. Wrong direction.';
    if (skips.length > 1)
      return ['You’ve really nailed skipping.', 'I should’ve brought a book.', 'You’re on a roll. Downhill.'][
        skips.length % 3
      ];
    if (topic === 'target' && habit.name.length <= 20 && !/\s{2}|\S{13}/.test(habit.name)) {
      return ['“' + habit.name + '” looked great on paper.', 'So much for “' + habit.name + '”.'][seed % 2];
    }
    return pool[seed % pool.length];
  }
  if (day !== today) return 'Some unfinished business here.';
  if (done)
    return total - done === 1
      ? 'One left. Don’t get comfy.'
      : ['Oh. You actually did it.', 'Okay, that’s something.', 'Careful, this could become a habit.'][
          (done - 1) % 3
        ];
  const yesterday = shift(day, -1);
  const last = summary(state, yesterday);
  const missed = last.rows.filter((h) => !last.marks[h.id]).length;
  if (missed)
    return state.tone === 'Gentle'
      ? 'Rough day yesterday? Fresh start.'
      : missed === last.total
        ? 'Did we take yesterday off without telling me?'
        : missed === 1
          ? 'That one yesterday was optional, huh?'
          : 'Yesterday’s list is still waiting.';
  return [
    'Go on, impress me.',
    'I’ve cleared my schedule to judge yours.',
    'Big plans. Let’s see.',
    'I’ll believe it when I see it.',
  ][Math.abs(dayNumber(day) - dayNumber(state.start)) % 4];
}
