import { minute, hour, day, key, mood, elapsed, parseList } from './model.mjs'

import { animate, chime, complete, positionList, speak } from './feedback.mjs'

const $ = selector => document.querySelector(selector)
const panel = $('#panel')
const tasks = $('#tasks')
const toast = $('#toast')
const field = $('#task')
let list = []
let viewingDone = false
let newest = false
const takes = new Map()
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

function react(preview = false) {
  const now = Date.now()
  const recent = []
  const reactions = new Map()
  const counts = [0,0,0,0,0,0]
  for (const task of list) {
    if (task.done !== null) continue
    const reaction = mood(task, now + offset, (takes.get(task.id) || 1) - 1, recent)
    recent.push(reaction.line)
    if (recent.length > 10) recent.shift()
    reaction.variant = counts[reaction.pose]++ % 4
    reactions.set(task, reaction)
  }
  for (const [i,row] of Array.from(tasks.children).entries()) {
    const task = row.task
    const time = row.querySelector('.age span')
    if (task.done !== null) {
      time.textContent = 'Done ' + ago(elapsed(now - task.done))
      continue
    }
    const { pose, age, line, speech, variant } = reactions.get(task)
    const changed = row.hasAttribute('data-pose') && +row.dataset.pose !== pose
    if (changed) takes.delete(task.id)
    row.dataset.pose = pose
    time.textContent = age === 'Just now' ? age : 'Waiting ' + age
    const portrait = row.querySelector('.portrait')
    const tint = [0,-26,24,51][variant]
    portrait.style.filter = tint ? 'hue-rotate(' + tint + 'deg)' : ''
    portrait.style.scale = ['1','.94','1.04','.98'][variant]
    const text = takes.get(task.id) ? speech : line
    const target = row.querySelector('.line')
    if (target.textContent !== text) target.textContent = text
    if (preview || changed) speak(row,Math.min(i*45,180),changed)
  }
}

function ago(age) {
  return age === 'Just now' ? 'just now' : age + ' ago'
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
    const settle = positionList(tasks)
    if (!viewingDone) complete(row)
    else chime('add')
    change(list.map(t => t === task ? {...t, done:viewingDone ? null : Date.now()} : t),
      viewingDone ? 'Task reopened' : 'Done')
    settle(viewingDone ? 0 : 375)
    if (!viewingDone && !tasks.childElementCount) animate($('#empty'),{opacity:[0,1],transform:['translateY(12px)','none']},400,420)
    if (keyboard) (adjacent?.querySelector('.check') || (viewingDone ? $('#done') : $('#todo'))).focus()
  }
  story.querySelector('b').textContent = task.title
  if (viewingDone) {
    row.className = 'completed'
    story.onclick = () => openPanel(task)
    story.setAttribute('aria-label', 'Edit ' + task.title)
  } else {
    story.onclick = () => {
      takes.set(task.id, ((takes.get(task.id) || 0) + 1) % 4)
      chime('talk', +row.dataset.pose)
      react()
      speak(row)
      $('#announce').textContent = row.querySelector('.line').textContent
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
  for (const id of takes.keys()) if (!list.some(t => t.id === id)) takes.delete(id)
  $('#skip').disabled = !pending.length
  $('#todo span').textContent = pending.length
  $('#done span').textContent = completed.length
  $('#todo').setAttribute('aria-pressed', !viewingDone)
  $('#done').setAttribute('aria-pressed', viewingDone)
  $('#sort').classList.toggle('reverse', newest)
  $('#sort span').textContent = newest ? 'Newest first' : 'Oldest first'
  $('#sort').hidden = visible.length < 2
  $('#empty').hidden = !!visible.length
  $('#empty h2').textContent = viewingDone ? 'Nothing here yet.' : completed.length ? 'Everyone’s calm again.' : 'All quiet here.'
  $('#empty p').textContent = viewingDone ? 'Finished tasks will show up here.' :
    completed.length ? 'You’re all caught up.' : 'Add a task above.'
  $('#empty').dataset.pose = viewingDone ? '1' : '0'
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
  list = next
  save()
  render()
  if (!message) return
  toast.hidden = false
  animate(toast,{opacity:[0,1],translate:['0 10px','0 0']},240)
  $('#toast span').textContent = message
  $('#toast button').onclick = () => {
    document.querySelectorAll('.finishing').forEach(n => n.remove())
    chime('add')
    change(before)
    $('#announce').textContent = 'Change undone'
    if (keyboard) (viewingDone ? $('#done') : $('#todo')).focus()
  }
  undoTimer = setTimeout(() => {
    if (!toast.contains(document.activeElement) && !toast.matches(':hover')) hideUndo()
  }, 6500)
}

function setTime(value) {
  const preview = value !== offset
  if (preview) takes.clear()
  offset = value
  $('#add').hidden = !!offset
  $('#skip span').textContent = offset ? 'Back to now' : 'Skip time'
  $('#travel').hidden = !offset
  $('#skip').setAttribute('aria-expanded', !!offset)
  for (const btn of $('#times').children) btn.setAttribute('aria-pressed', +btn.value === offset)
  react(preview)
  if (preview) {
    const active = $('#times [aria-pressed=true]')
    if (active) $('#times').style.setProperty('--step', Array.from($('#times').children).indexOf(active))
    chime('tick',active ? Array.from($('#times').children).indexOf(active) : 0)
    $('#announce').textContent = active ? 'Previewing ' + active.textContent : 'Back to now'
  }
}
for (const [label, amount] of [['+15m',15*minute],['+2h',2*hour],['+1d',day],['+3d',3*day],['+1w',7*day],['+1y',365*day]]) {
  const button = document.createElement('button')
  button.textContent = label
  button.value = amount
  button.setAttribute('aria-label', 'Skip ahead ' + elapsed(amount))
  button.onclick = e => {
    if (!e.detail || !scrubbed) setTime(amount)
  }
  $('#times').append(button)
}
let scrubbed = false
const times = $('#times')
times.onpointerdown = e => {
  scrubbed = false
  if (e.button !== 0 || !e.target.matches('button')) return
  const start = e.clientX
  const button = e.target
  button.setPointerCapture(e.pointerId)
  button.onpointermove = move => {
    if (!button.hasPointerCapture(move.pointerId)) return
    if (!scrubbed && Math.abs(start-move.clientX) < 6) return
    scrubbed = true
    const rect = times.getBoundingClientRect()
    const n = times.children.length
    const step = Math.floor(n * (move.clientX - rect.left) / rect.width)
    const value = Number(times.children[Math.max(0, Math.min(n-1,step))].value)
    if (value !== offset) setTime(value)
  }
  button.onlostpointercapture = () => { button.onpointermove = null }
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
$('#sort').onclick = () => {
  const settle = positionList(tasks)
  newest = !newest
  render()
  settle()
}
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
  const settle = positionList(tasks)
  change([...list, task])
  settle()
  chime('add')
  const added = newest ? tasks.firstElementChild : tasks.lastElementChild
  animate(added,{opacity:[.2,1],transform:['translateY(-12px) scale(.96)','none']},280)
  speak(added,90,true)
  $('#announce').textContent = 'Added ' + task.title
  if (matchMedia('(pointer:coarse)').matches) field.blur()
  else field.focus({preventScroll:true})
  if (tasks.lastElementChild.getBoundingClientRect().bottom > innerHeight && !newest) {
    toast.hidden = false
    $('#toast span').textContent = 'Task added'
    $('#toast button').textContent = 'View'
    $('#toast button').onclick = () => {
      hideUndo()
      added.scrollIntoView({block:'center'})
      if (keyboard) added.querySelector('.story').focus()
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
  animate(panel,{opacity:[0,1],transform:['translateY(10px) scale(.98)','none']},220)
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
