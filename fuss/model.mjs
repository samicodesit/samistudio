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
const speeches = [
  ['Look at us.|Making plans!', 'I have a good|feeling about you.', 'Oh, this’ll take|two minutes.'],
  ['I cleared my|whole afternoon.', 'Are we still|doing this?', 'I’ll just stand|here, shall I?'],
  ['You said|“in a minute.”', 'Should I call|someone?', 'Is it something|I said?'],
  ['I’ve written my will.|You get nothing.', 'I was so young|when we met.', 'I wore my good|shoes for this.'],
  ['THEY’RE NAMING|A STORM AFTER ME.', 'I CAN SEE TIME.|IT’S ON FIRE.', 'I’VE CALLED|THE MAYOR.'],
  ['Tell my mother|I was productive.', 'At least come|to the funeral.', 'I can see my|house from here.'],
  ['I haunt this|tab now.', 'The séance is|at seven.', 'I’ve met your|other deadlines.'],
  ['They’ve put up|a little plaque.', 'I’m in a museum.|Come visit.', 'They teach this|in schools now.']
]

const lines = [
  ['No rush.', 'Plenty of time.', 'We’ve got this.', 'Whenever’s good.', 'I’ll be right here.', 'I brought snacks.', 'I can wait.', 'Look at all this time.'],
  ['Still here, by the way.', 'I kept my coat on.', 'I’ll pop the kettle on.', 'Any minute now.'],
  ['I’ve started pacing.', 'I gave up a window seat for this.', 'You saw me. We made eye contact.', 'I’ve been rehearsing what to say.'],
  ['I’ve stopped buying green bananas.', 'I’d like to speak to your next of kin.', 'My family thinks I’m still at work.', 'I’ve started a diary. It’s bleak.'],
  ['THE VIOLINS ARE GETTING LOUDER.', 'I’VE LOST FEELING IN MY CHECKBOX.', 'I AM ON THE SIX O’CLOCK NEWS.', 'THE PRIEST IS STUCK IN TRAFFIC.'],
  ['Died waiting. Lovely turnout.', 'They played my favourite song.', 'My obituary just says “pending”.', 'Buried with full admin honours.'],
  ['A cold spot has formed near the Wi-Fi.', 'The dog can still see me.', 'Three knocks for “do it”.', 'Your new tasks are sitting on my grave.'],
  ['Archaeologists think I was a ritual.', 'My descendants are suing.', 'The town observes a minute of silence.', 'Protected by the historical society.']
]

// Pick a few specific grievances when the task gives us material. Everything runs locally.
const grievances = [
  [/\b(plants?|basil|flowers?|fern)\b/i, [,, 'The fern is looking at the tap.', 'The basil has asked for a priest.', 'THE CACTUS HAS CAUGHT FIRE.', 'The windowsill is a memorial garden.', 'I still hear the rustle of his leaves.', 'Every spring, we lay flowers for Basil.']],
  [/\b(package|parcel|post office)\b/i, [,, 'I live in the hallway now, I guess.', 'The doormat and I are engaged.', 'THE COURIER IS AT OUR WEDDING.', 'Return to sender. I beg you.', 'The box rattles at midnight.', 'The hallway is legally mine now.']],
  [/\b(laundry|socks?|washing|clothes)\b/i, ['I’m fine in the basket.',, 'The socks are pairing off on their own.', 'A new colour has appeared.', 'THE PILE HAS ELECTED A KING.', 'My socks were never reunited.', 'The hamper levitates at night.', 'The pile has its own weather.']],
  [/\b(email|reply|inbox|e-mail)\b/i, [,, 'Just circling back.', 'I hope this email finds you alive.', 'I’VE CC’D YOUR ENTIRE FAMILY.', 'Sent from my coffin.']],
  [/\b(dishes|dishwasher|wash up)\b/i, [,, 'The spoon is stuck.', 'The mugs are staging an intervention.', 'THE SINK HAS A TIDE.', 'A little reef grows here now.']],
  [/\b(call|phone|ring)\b/i, [,, 'I’ve practised saying hello 46 times.', 'We could have walked there by now.', 'I’VE HIRED A TOWN CRIER.', 'Please leave flowers after the tone.']],
  [/\b(clean|tidy|vacuum|hoover)\b/i, [,, 'Something under the sofa moved.', 'The dust bunnies have had children.', 'THEY’VE CHANGED THE LOCKS.', 'I leave the house to the dust.']],
  [/\b(gym|workout|exercise|jog|run)\b/i, [,, 'I’ve been stretching for hours.', 'I’ve worn a hole in the starting line.', 'MY LEGS HAVE RESIGNED.', 'At least I’m lying flat.']]
]

export function mood(task, now, take = 0, recent = []) {
  const age = Math.max(0, now - task.created)
  const level = levels.findLastIndex(min => age >= min)
  const seed = task.example ? Number(task.id.at(-1)) : Array.from(task.id).reduce((s,c) => s * 31 + c.charCodeAt(0) >>> 0, 0)
  const special = grievances.find(([pattern]) => pattern.test(task.title))?.[1][level]
  const options = lines[level]
  const choices = options.map((_,i) => options[(seed + i) % options.length])
  const line = special && !recent.includes(special) ? special :
    choices.find(text => !recent.includes(text)) || choices.sort((a,b) => recent.lastIndexOf(a) - recent.lastIndexOf(b))[0]
  return { pose: Math.min(5, level), age: elapsed(age), line,
    speech: speeches[level][(seed + take) % speeches[level].length] }
}
