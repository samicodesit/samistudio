import { minute, hour, day, key, mood, elapsed, parseList } from './model.mjs'

const $ = selector => document.querySelector(selector)
const panel = $('#panel')
const tasks = $('#tasks')
const toast = $('#toast')
const field = $('#task')
let list = []
let viewingDone = false
let newest = false
let selected = null
let take = 0
let editing = null
let offset = 0
let undoTimer
let blocked = false
let keyboard = false

document.addEventListener('keydown', e => {
  keyboard = true
  if (e.key === 'Escape' && offset && !panel.open) {
    setTime(0)
    $('#skip').focus({preventScroll:true})
  }
})
document.addEventListener('pointerdown', () => { keyboard = false }, true)

function warn(message) {
  $('#warning').textContent = message
  $('#warning').hidden = !message
}
function read() {
  try {
    const raw = localStorage.getItem(key)
    list = parseList(raw, Date.now())
    blocked = false
    if (!raw) save()
  } catch {
    blocked = true
    warn('Can’t read saved tasks. Changes will only last until you leave this page.')
  }
}
function save() {
  if (blocked) return
  try {
    localStorage.setItem(key, JSON.stringify(list))
    warn('')
  } catch {
    warn('This browser couldn’t save your changes. Keep this page open or copy your list.')
  }
}
window.addEventListener('storage', e => {
  if (e.key !== key && e.key !== null) return
  hideUndo()
  read()
  if (editing && !list.some(t => t.id === editing)) panel.close()
  render()
})

function say(pose, speech, title = '') {
  $('#mascot').style.backgroundPosition = (pose % 3 * 50) + '% ' + (pose < 3 ? '0%' : '100%')
  const [first, last] = speech.split('|')
  const label = title ? title + '. ' : ''
  if ($('#first').textContent !== first || $('#speaker').textContent !== label) {
    $('#speaker').textContent = label
    $('#first').textContent = first
    $('#last').textContent = last
  }
}

function react() {
  const now = Date.now()
  const pending = list.filter(t => t.done === null)
  const star = pending.find(t => t.id === selected) || pending[0]
  const recent = []
  const reactions = new Map()
  for (const task of pending) {
    const reaction = mood(task, now + offset, task.id === selected ? take : 0, recent)
    recent.push(reaction.line)
    if (recent.length > 10) recent.shift()
    reactions.set(task, reaction)
  }
  if (viewingDone) say(0, pending.length === list.length ? 'I’ve saved you|a spot.' : 'I always said|you had it in you.')
  else if (!star) say(0, list.length ? 'I can cancel|the violins!' : 'It’s quiet.|Too quiet.')
  for (const row of tasks.children) {
    const task = row.task
    if (task.done !== null) {
      row.querySelector('.age').textContent = elapsed(now - task.done)
      continue
    }
    const { pose, age, line, speech } = reactions.get(task)
    const active = star === task
    row.dataset.pose = pose
    row.querySelector('.age').textContent = age
    row.querySelector('.story span').textContent = line
    row.querySelector('.story').setAttribute('aria-pressed', active)
    if (active) say(pose, speech, task.title)
  }
}

function createRow(task) {
  const row = $('#row').content.firstElementChild.cloneNode(true)
  row.task = task
  const check = row.querySelector('.check')
  const story = row.querySelector('.story')
  const options = row.querySelector('.options')
  check.setAttribute('aria-checked', viewingDone)
  check.setAttribute('aria-label', task.title)
  check.onclick = () => {
    const adjacent = row.nextElementSibling || row.previousElementSibling
    change(list.map(t => t === task ? {...t, done:viewingDone ? null : Date.now()} : t),
      viewingDone ? 'Task reopened' : 'Task completed')
    if (keyboard) (adjacent?.querySelector('.check') || (viewingDone ? $('#done') : $('#todo'))).focus()
  }
  story.querySelector('b').textContent = task.title
  if (viewingDone) {
    row.className = 'completed'
    story.onclick = () => openPanel(task)
    story.setAttribute('aria-label', 'Edit ' + task.title)
  } else {
    story.onclick = () => {
      take = story.getAttribute('aria-pressed') === 'true' ? take + 1 : 0
      selected = task.id
      react()
      if ($('#mascot').getBoundingClientRect().bottom < 60) $('#stage').scrollIntoView({block:'start'})
    }
  }
  options.setAttribute('aria-label','Edit or delete ' + task.title)
  options.onclick = () => openPanel(task)
  return row
}

function render() {
  const pending = list.filter(t => t.done === null)
  const completed = list.filter(t => t.done !== null)
  const visible = viewingDone ? completed : pending
  if (!pending.length || viewingDone) offset = 0
  if (!pending.some(t => t.id === selected)) { selected = null; take = 0 }
  $('#skip').disabled = !pending.length
  $('#todo span').textContent = pending.length
  $('#done span').textContent = completed.length
  $('#todo').setAttribute('aria-pressed', !viewingDone)
  $('#done').setAttribute('aria-pressed', viewingDone)
  $('#sort').classList.toggle('reverse', newest)
  $('#sort span').textContent = newest ? 'Newest first' : 'Oldest first'
  $('#sort').hidden = visible.length < 2
  $('#empty').hidden = !!visible.length
  $('#empty').textContent = viewingDone ? 'Finished tasks will show up here.' :
    completed.length ? 'All done.' : 'Add your first task above.'
  $('#clear').hidden = !visible.some(t => t.example)
  const by = viewingDone ? 'done' : 'created'
  visible.sort((a,b) => (a[by] - b[by]) * (newest ? -1 : 1))
  const previous = new Map(Array.from(tasks.children, row => [row.task, row]))
  const rows = visible.map(t => previous.get(t) || createRow(t))
  tasks.replaceChildren(...rows)
  setTime(offset)
}

function hideUndo() {
  clearTimeout(undoTimer)
  toast.hidden = true
  $('#toast button').onclick = null
  $('#toast button').textContent = 'Undo'
}
function change(next, message) {
  hideUndo()
  const before = list
  const focus = selected
  list = next
  save()
  render()
  if (!message) return
  toast.hidden = false
  $('#toast span').textContent = message
  $('#toast button').onclick = () => {
    selected = focus
    change(before)
    $('#announce').textContent = 'Change undone'
    if (keyboard) (viewingDone ? $('#done') : $('#todo')).focus()
  }
  undoTimer = setTimeout(() => {
    if (!toast.contains(document.activeElement) && !toast.matches(':hover')) hideUndo()
  }, 6500)
}

function setTime(value) {
  offset = value
  $('#travel').hidden = !offset
  $('#skip').setAttribute('aria-expanded', !!offset)
  for (const btn of $('#times').children) btn.setAttribute('aria-pressed', +btn.value === offset)
  react()
}
for (const [label, amount] of [['+15 min',15*minute],['+2 hrs',2*hour],['+1 day',day],['+3 days',3*day],['+1 wk',7*day],['+1 yr',365*day]]) {
  const button = document.createElement('button')
  button.textContent = label
  button.value = amount
  button.onclick = () => setTime(amount)
  $('#times').append(button)
}
$('#skip').onclick = () => {
  if (viewingDone) {
    viewingDone = false
    render()
  }
  setTime(offset ? 0 : day)
}
$('#reset').onclick = () => {
  setTime(0)
  if (keyboard) $('#skip').focus({preventScroll:true})
}
$('#todo').onclick = () => { viewingDone = false; render() }
$('#done').onclick = () => { viewingDone = true; render() }
$('#sort').onclick = () => { newest = !newest; render() }
$('#clear').onclick = () => {
  change(list.filter(t => !t.example || (t.done !== null) !== viewingDone), 'Examples cleared')
  if (keyboard) (viewingDone ? $('#done') : $('#todo')).focus()
}

function valid(input) {
  input.setCustomValidity(input.value.trim() ? '' : 'Give this task a name.')
  return input.reportValidity()
}
for (const input of [field, $('#rename')]) input.oninput = () => input.setCustomValidity('')
$('#add').onsubmit = e => {
  e.preventDefault()
  if (!valid(field)) return
  const task = { id:crypto.randomUUID(), title:field.value.trim(), created:Date.now(), done:null }
  field.value = ''
  viewingDone = false
  offset = 0
  selected = task.id
  take = 0
  change([...list, task])
  $('#announce').textContent = 'Added ' + task.title
  if (matchMedia('(pointer:coarse)').matches) field.blur()
  else field.focus({preventScroll:true})
  if (tasks.lastElementChild.getBoundingClientRect().bottom > innerHeight && !newest) {
    toast.hidden = false
    $('#toast span').textContent = 'Task added'
    $('#toast button').textContent = 'View'
    $('#toast button').onclick = () => {
      hideUndo()
      tasks.lastElementChild.scrollIntoView({block:'center'})
      if (keyboard) tasks.lastElementChild.querySelector('.story').focus()
    }
    undoTimer = setTimeout(hideUndo, 5000)
  }
}

function openPanel(task) {
  editing = task?.id
  $('#heading').textContent = task ? 'Edit task' : 'About Fuss'
  $('#about').hidden = !!task
  $('#edit').hidden = !task
  if (task) {
    $('#rename').value = task.title
    $('#rename').setCustomValidity('')
  }
  panel.showModal()
}
$('#help').onclick = () => openPanel()
$('#close').onclick = () => panel.close()
panel.onclick = e => {
  if (e.target !== panel) return
  const b = panel.getBoundingClientRect()
  if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) panel.close()
}
$('#rename').onkeydown = e => {
  if (e.key === 'Enter' && !e.isComposing) {
    e.preventDefault()
    $('#edit').requestSubmit()
  }
}
$('#edit').onsubmit = e => {
  e.preventDefault()
  if (!valid($('#rename'))) return
  const title = $('#rename').value.trim().replace(/[\r\n]+/g, ' ')
  panel.close()
  change(list.map(t => t.id === editing && title !== t.title ? {...t,title,example:false} : t))
  if (keyboard) Array.from(tasks.children).find(row => row.task.id === editing)?.querySelector('.options').focus()
}
$('#remove').onclick = () => {
  panel.close()
  change(list.filter(t => t.id !== editing), 'Task deleted')
  if (keyboard) $('#toast button').focus()
}
read()
render()
setInterval(react, 15000)
document.addEventListener('visibilitychange', () => { if (!document.hidden) react() })
