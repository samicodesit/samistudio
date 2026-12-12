export const minute = 60_000
export const hour = 60 * minute
export const day = 24 * hour
export const key = 'fuss.list.v1'

export function examples(now) {
  return [
    ['Water the plants', 2 * day], ['Return that package', 5 * hour], ['Do the laundry', 6 * minute]
  ].map(([title, age], i) => ({ id: 'example-' + i, example: true, title, created: now - age, done: null }))
}

export function parseList(json, now) {
  if (json == null) return examples(now)
  const list = JSON.parse(json)
  if (!Array.isArray(list) || !list.every(t => typeof t?.id === 'string' &&
    typeof t.title === 'string' && t.title.trim() && Number.isFinite(t.created) &&
    (t.done === null || Number.isFinite(t.done)))) throw new Error('Unreadable list')
  return list
}

export function elapsed(ms) {
  if (ms < minute) return 'Just now'
  for (const [unit, name] of [[365 * day, 'year'], [day, 'day'], [hour, 'hour'], [minute, 'min']]) {
    const n = Math.floor(ms / unit)
    if (n) return n + ' ' + name + (n === 1 ? '' : 's')
  }
}

const levels = [0, 15 * minute, 2 * hour, day, 3 * day, 7 * day, 30 * day, 365 * day]
// The first line is the task's own complaint. Taps get a different aside.
const speeches = [
  ['I’ll be here.', 'Take your time.', 'We’ve got all day.'],
  ['Did we say today?', 'I’ll keep my coat on.', 'Should I sit down?'],
  ['I can hear you doing other things.', 'I cancelled plans for this.', 'You said a minute.'],
  ['I was so young when we met.', 'I’ve written my will. You get nothing.', 'I wore my good shoes for this.'],
  ['I begged you.', 'My mother was right about you.', 'I’ve had to tell the children.'],
  ['I could’ve used you on Tuesday.', 'You missed a lovely service.', 'At least bring flowers.'],
  ['I haunt this tab now.', 'The dog can still see me.', 'I know you heard the floorboards.'],
  ['They named a bench after me.', 'They bring school trips here.', 'You kept the list.']
]

const lines = [
  ['No rush.', 'Whenever’s good.', 'I can wait.', 'Plenty of time.', 'I’ll be right here.', 'We’ve got time.'],
  ['Still here.', 'I kept my coat on.', 'I’ll put the kettle on.', 'Any minute now.'],
  ['I’ve started pacing.', 'I turned down other plans.', 'You saw me. We made eye contact.', 'I’ve reheated my tea twice.'],
  ['I’ve told them to eat without me.', 'I slept here last night.', 'My family thinks I’m still at work.', 'I remember daylight.'],
  ['They’ve called off the search.', 'I’ve signed everything over to my sister.', 'They’re interviewing my neighbours.', 'They’ve asked for a recent photo.'],
  ['Died waiting. Lovely turnout.', 'They played my favourite song.', 'My obituary just says “pending”.', 'I saved you a seat in the front row.'],
  ['The lights flicker when you scroll past.', 'The dog can still see me.', 'That was me at the window.', 'Your new tasks are sitting on my grave.'],
  ['They’re turning the house into a museum.', 'My grandchildren still ask about you.', 'The town observes a minute of silence.', 'There’s a little plaque here now.']
]

// Each set starts at two hours and escalates without sending task text anywhere.
const grievances = [
  [/\b(plants?|basil|flowers?|fern)\b/i, 'The fern is looking at the tap.', 'The basil has asked for a priest.', 'He was only six weeks old.', 'We buried him in his favourite pot.', 'I still water the empty pot.', 'Every spring, we lay flowers for Basil.'],
  [/\b(package|parcel|post office)\b/i, 'I’ve started getting mail here.', 'I live in the hallway now.', 'I’m marrying the doormat on Friday.', 'The return window outlived me.', 'The box rattles at midnight.', 'The hallway is legally mine now.'],
  [/\b(laundry|socks?|clothes|washing machine)\b/i, 'I miss the drawer.', 'We’re down to the wedding socks.', 'The pile has reached the windowsill.', 'They found the chair underneath.', 'There’s still a sock looking for me.', 'The pile has its own postcode.'],
  [/\b(emails?|reply|inbox|e-mail)\b/i, 'Just following up.', 'I hope this email finds you alive.', 'I’ve copied in your next of kin.', 'My out of office is permanent.', 'Still following up.', 'It’s in the family archives now.'],
  [/\b(dishes|dishwasher|wash up|washing up)\b/i, 'The spoon is stuck.', 'We’re drinking out of bowls.', 'The sink has a tide.', 'They’ve declared it a wetland.'],
  [/\b(call|phone|ring)\b/i, 'I’ve rehearsed saying hello.', 'We could’ve walked there by now.', 'I’ve sent someone on horseback.', 'Please leave flowers after the tone.'],
  [/\b(clean|tidy|vacuum|hoover)\b/i, 'Something under the sofa moved.', 'It has children now.', 'They’ve changed the locks.', 'I left them the house.'],
  [/\b(bill|bills|pay|rent|tax|taxes|invoice)\b/i, 'Just a friendly reminder.', 'One last friendly reminder.', 'They’ve stopped saying friendly.', 'I leave you my outstanding balance.'],
  [/\b(groceries|grocery|milk|supermarket|shopping|buy food)\b/i, 'Dinner might be toast.', 'We’re down to two olives.', 'We’ve eaten the garnish.', 'They found me licking a stock cube.'],
  [/\b(dentist|appointment|haircut)\b/i, 'The morning slots are gone.', 'I know the hold music by heart.', 'The receptionist has retired.', 'There’s an opening next Tuesday.'],
  [/\b(study|homework|thesis|exam|essay|assignment)\b/i, 'We’ve picked a font.', 'I’ve written the date twice.', 'I’m asking for an extension.', 'They’ve named a library after me.'],
  [/\b(bins?|trash|garbage|rubbish|recycling)\b/i, 'The lid won’t close.', 'The smell has reached upstairs.', 'The neighbours have written to us.', 'I was collected on Thursday.'],
  [/\b(gym|workout|exercise|jog|run)\b/i, 'I’ve been stretching for hours.', 'I slept in my trainers.', 'The gym sent a search party.', 'At least I’m lying flat.']
]

export function mood(task, now, take = 0, recent = []) {
  const age = Math.max(0, now - task.created)
  const level = levels.findLastIndex(min => age >= min)
  const seed = task.example ? Number(task.id.at(-1)) : Array.from(task.id).reduce((s,c) => s * 31 + c.charCodeAt(0) >>> 0, 0)
  const special = level >= 2 ? grievances.find(([pattern]) => pattern.test(task.title))?.[level - 1] : null
  const options = lines[level]
  const choices = options.map((_,i) => options[(seed + i) % options.length])
  const line = special && !recent.includes(special) ? special :
    choices.find(text => !recent.includes(text)) || choices.sort((a,b) => recent.lastIndexOf(a) - recent.lastIndexOf(b))[0]
  return { pose: Math.min(5, level), age: elapsed(age), line,
    speech: speeches[level][(seed + take) % speeches[level].length] }
}
