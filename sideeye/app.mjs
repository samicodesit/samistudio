import {
  dayNames,
  key,
  date,
  weekday,
  shift,
  daily,
  start,
  summary,
  mark,
  remove,
  guess,
  comment,
} from './model.mjs';
import { symbols, label, icon, check, pencil } from './icons.mjs';

const $ = (s) => document.querySelector(s);
const dialog = $('dialog');
// WebKit can match :focus-visible on controls after a tap, including on dialog close.
document.addEventListener('pointerdown', () => document.documentElement.setAttribute('data-pointer', ''), true);
document.addEventListener('keydown', () => document.documentElement.removeAttribute('data-pointer'), true);
const storage = 'studio.sideeye.v1';
let today = key(new Date()),
  day = today;
let state,
  unreadable = false;
try {
  const saved = localStorage.getItem(storage);
  if (saved) state = JSON.parse(saved);
} catch {
  unreadable = true;
  $('#warning').hidden = false;
}
function save() {
  if (unreadable) return;
  try {
    localStorage.setItem(storage, JSON.stringify(state));
  } catch {
    $('#warning').hidden = false;
  }
}
if (!state) {
  state = start(today);
  save();
}

function render() {
  const current = day === today;
  const { rows, marks, done, total } = summary(state, day);
  $('h1').textContent = current
    ? 'Today'
    : day === shift(today, -1)
      ? 'Yesterday'
      : date(day).toLocaleDateString('en-US', { weekday: 'long' });
  $('#date').textContent = date(day).toLocaleDateString('en-US', {
    weekday: current ? 'long' : undefined,
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
  $('#add').hidden = !current;
  $('#back').hidden = current;
  const remark = comment(state, day, today);
  $('#remark').textContent = remark;
  $('#remark').classList.toggle('long', remark.length > 31);
  $('#score').textContent = done + ' of ' + total + ' done';
  $('.progress').hidden = !total;
  $('#meter').style.setProperty('--done', (100 * done) / (total || 1) + '%');
  $('#empty').hidden = !!total;
  $('#empty').textContent = current
    ? state.habits.length
      ? 'No habits scheduled for today.'
      : 'Add a habit to get started.'
    : 'Nothing scheduled that day.';
  // Closing an editor can return keyboard focus to a row we're about to replace.
  const editIndex = [...document.querySelectorAll('#habits button.description')].indexOf(document.activeElement);
  $('#habits').replaceChildren(
    ...rows.map((h) => {
      const row = document.createElement('li');
      const status = marks[h.id] || (current ? 'open' : 'miss');
      const skipped = status === 'skip',
        completed = status === 'done';
      row.className = status;
      const tag = current ? 'button' : 'div';
      row.innerHTML = `<${tag} class="description">${icon(h.icon)}<span class="name"></span>${current ? pencil : ''}</${tag}>
      <button class="skip">${skipped ? 'Undo skip' : completed ? 'Done' : current ? 'Skip' : 'Missed'}</button>
      <button class="check">${check}</button>`;
      row.querySelector('.name').textContent = h.name;
      if (current) {
        const edit = row.querySelector('.description');
        edit.setAttribute('aria-label', 'Edit ' + h.name);
        edit.title = 'Edit habit';
        edit.onclick = () => editor(h);
      }
      const skip = row.querySelector('.skip'),
        tick = row.querySelector('.check');
      skip.disabled = completed || status === 'miss';
      skip.setAttribute(
        'aria-label',
        (completed ? 'Done, ' : skipped ? 'Undo skip, ' : current ? 'Skip ' : 'Missed, ') + h.name
      );
      tick.setAttribute('aria-label', 'Complete ' + h.name);
      tick.setAttribute('aria-pressed', String(completed));
      function record(action, button) {
        if (current && today !== key(new Date())) {
          refresh();
          return;
        }
        const hadFocus = button.matches(':focus-visible');
        mark(state, day, h.id, action);
        save();
        render();
        if (hadFocus)
          $('#habits')
            .children[rows.indexOf(h)].querySelector(action === 'done' ? '.check' : '.skip')
            .focus({ preventScroll: true });
        if (action === 'skip' && !skipped && $('.banner').getBoundingClientRect().bottom < 100) {
          $('.banner').scrollIntoView({ block: 'start' });
        }
      }
      skip.onclick = () => record('skip', skip);
      tick.onclick = () => record('done', tick);
      return row;
    })
  );
  if (editIndex >= 0 && current && !document.documentElement.hasAttribute('data-pointer')) {
    const edits = document.querySelectorAll('#habits button.description');
    (edits[editIndex] ?? edits[edits.length - 1] ?? $('#add')).focus({ preventScroll: true });
  }
}
function modal(title, html) {
  const heading = $('#title');
  heading.textContent = title;
  $('#content').innerHTML = html;
  if (!dialog.open) dialog.showModal();
  // The dialog stays open when moving between Settings, the editor and confirmations.
  dialog.scrollTop = 0;
  if (document.activeElement !== heading) heading.focus({ preventScroll: true });
}
$('#close').onclick = () => dialog.close();
dialog.onclick = (e) => {
  if (e.target !== dialog) return;
  const b = dialog.getBoundingClientRect();
  if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) dialog.close();
};

function editor(h) {
  let selected = h?.icon || 'target',
    manual = !!h;
  const days = new Set(h ? h.schedule[Object.keys(h.schedule).sort().at(-1)] : daily);
  modal(
    h ? 'Edit habit' : 'Add habit',
    `<form>
    <label for="name">Habit name</label>
    <input id="name" autocomplete="off" placeholder="e.g. Stretch for 5 minutes" maxlength="64" required>
    <fieldset><legend>Icon</legend><div class="symbols">${symbols.map((k) => `<button type="button" aria-label="${label(k)}" data-icon="${k}">${icon(k)}</button>`).join('')}</div></fieldset>
    <fieldset><legend>Repeat</legend><div class="days">${dayNames.map((d, i) => `<button type="button" data-day="${i}" aria-label="${d}">${d[0]}</button>`).join('')}</div></fieldset>
    <p id="note"></p>
    <div class="actions">${h ? '<button type="button" id="remove">Delete habit</button>' : ''}<button class="solid">${h ? 'Save changes' : 'Add habit'}</button></div>
  </form>`
  );
  const name = $('#name');
  name.value = h?.name || '';
  function update() {
    document
      .querySelectorAll('[data-icon]')
      .forEach((b) => b.setAttribute('aria-pressed', b.dataset.icon === selected));
    document
      .querySelectorAll('[data-day]')
      .forEach((b) => b.setAttribute('aria-pressed', days.has(b.dataset.day)));
    const repeats = [...days]
      .sort()
      .map((i) => dayNames[i])
      .join(', ');
    $('#note').textContent = !days.size
      ? 'Choose at least one day.'
      : days.size === 7
        ? 'Every day'
        : repeats;
    $('form .solid').disabled = !days.size || !name.value.trim();
  }
  name.oninput = () => {
    if (!manual) selected = guess(name.value);
    update();
  };
  $('.symbols').onclick = (e) => {
    const b = e.target.closest('button');
    if (b) {
      selected = b.dataset.icon;
      manual = true;
      update();
    }
  };
  $('.days').onclick = (e) => {
    const i = e.target.dataset.day;
    if (i !== undefined) {
      days.has(i) ? days.delete(i) : days.add(i);
      update();
    }
  };
  update();
  if (h)
    $('#remove').onclick = () => {
      modal(
        'Delete habit?',
        `<p id="confirm"></p><div class="actions"><button id="cancel">Cancel</button><button class="solid" id="delete">Delete habit</button></div>`
      );
      $('#confirm').textContent = 'This removes “' + h.name + '” and all its check-ins.';
      $('#cancel').onclick = () => editor(h);
      $('#delete').onclick = () => {
        remove(state, h.id);
        save();
        dialog.close();
        render();
      };
    };
  $('form').onsubmit = (e) => {
    e.preventDefault();
    if (!days.size || !name.value.trim()) return;
    const habit = h || { id: crypto.randomUUID(), schedule: {} };
    habit.name = name.value.trim();
    habit.icon = selected;
    habit.schedule[today] = [...days].sort().join('');
    if (!h) state.habits.push(habit);
    save();
    dialog.close();
    render();
    if (!days.has(String(weekday(date(today))))) announce('Saved for ' + $('#note').textContent);
  };
}
let timer;
function announce(message) {
  $('#toast').textContent = message;
  $('#toast').hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => ($('#toast').hidden = true), 3500);
}
function settings() {
  modal(
    'Settings',
    `
    <fieldset><legend>Roast style</legend><div class="tones">${['Gentle', 'Dry'].map((t) => `<button aria-pressed="${t === state.tone}">${t}</button>`).join('')}</div></fieldset>
    <h3>Manage habits</h3><div id="manage"></div>
    <p class="hint">Your habits and history are saved only in this browser.</p>`
  );
  document.querySelectorAll('.tones button').forEach((b) => {
    b.onclick = () => {
      state.tone = b.textContent;
      save();
      render();
      document.querySelectorAll('.tones button').forEach((el) => el.setAttribute('aria-pressed', b === el));
    };
  });
  for (const h of state.habits) {
    const b = document.createElement('button');
    b.innerHTML = icon(h.icon) + '<span class="name"></span>' + pencil;
    b.querySelector('.name').textContent = h.name;
    b.onclick = () => editor(h);
    $('#manage').append(b);
  }
  const add = document.createElement('button');
  add.textContent = '+ Add habit';
  add.onclick = () => editor();
  $('#manage').append(add);
  const starters = start(state.start).habits;
  const untouched = starters.filter((h) =>
    state.habits.some(
      (item) =>
        item.id === h.id &&
        item.name === h.name &&
        item.icon === h.icon &&
        Object.keys(item.schedule).length === 1 &&
        item.schedule[state.start] === daily &&
        !Object.values(state.log).some((day) => day[h.id])
    )
  );
  if (untouched.length) {
    const clear = document.createElement('button');
    clear.id = 'clear';
    clear.textContent = 'Remove unused starter habits';
    clear.onclick = () => {
      modal(
        'Remove starter habits?',
        '<p id="confirm"></p><div class="actions"><button id="cancel">Cancel</button><button class="solid" id="delete">Remove</button></div>'
      );
      $('#confirm').textContent = untouched.map((h) => h.name).join(', ');
      $('#cancel').onclick = settings;
      $('#delete').onclick = () => {
        untouched.forEach((h) => remove(state, h.id));
        save();
        dialog.close();
        render();
      };
    };
    $('#manage').after(clear);
  }
}
function calendar(month) {
  const first = month + '-01';
  const after = date(first);
  after.setMonth(after.getMonth() + 1);
  const end = shift(key(after), -1);
  modal(
    'History',
    `<div class="month"><button aria-label="Previous month"><svg viewBox="0 0 24 24"><path d="m15 6-6 6 6 6"/></svg></button>
    <strong>${date(first).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</strong>
    <button aria-label="Next month"><svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg></button></div>
    <div class="grid">${dayNames.map((n) => '<span>' + n[0] + '</span>').join('')}</div>
    <div class="legend"><span><i class="full"></i>All done</span><span><i class="some"></i>Some</span><span><i class="none"></i>Missed</span></div>
    <p class="hint">Choose a day to see or change your check-ins.</p>`
  );
  const prev = $('.month button'),
    next = $('.month button:last-child');
  prev.disabled = state.start >= first;
  next.disabled = today <= end;
  prev.onclick = () => calendar(shift(first, -1).slice(0, 7));
  next.onclick = () => calendar(key(after).slice(0, 7));
  for (let k = first; k <= end; k = shift(k, 1)) {
    const b = document.createElement('button');
    b.textContent = date(k).getDate();
    if (k === first) b.style.gridColumnStart = weekday(date(k)) + 1;
    b.disabled = k < state.start || k > today;
    if (!b.disabled) {
      const { done, total } = summary(state, k);
      b.setAttribute('aria-label', k + ', ' + done + ' of ' + total + ' done');
      if (total) b.className = done === total ? 'full' : done ? 'some' : k < today ? 'none' : '';
      if (k === today) b.setAttribute('aria-current', 'date');
      b.onclick = () => {
        day = k;
        dialog.close();
        render();
        window.scrollTo(0, 0);
      };
    }
    $('.grid').append(b);
  }
}
$('#settings').onclick = settings;
$('#history').onclick = () => calendar(day.slice(0, 7));
$('#back').onclick = () => {
  day = today;
  render();
};
$('#add').onclick = () => editor();
function refresh() {
  const now = key(new Date());
  if (now === today) return;
  if (day === today || day > now) day = now;
  today = now;
  render();
}
window.addEventListener('focus', refresh);
document.addEventListener('visibilitychange', refresh);
setInterval(refresh, 15000);
window.addEventListener('storage', (e) => {
  if (e.key !== storage || !e.newValue) return;
  state = JSON.parse(e.newValue);
  dialog.close();
  render();
});
render();
