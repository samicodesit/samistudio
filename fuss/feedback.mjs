const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const spring = 'cubic-bezier(.22,1,.32,1)'
let audio
const sound = document.querySelector('#sound')
try {
  if (localStorage.getItem('fuss.sound') === 'off') sound.setAttribute('aria-pressed','false')
} catch {}
sound.onclick = () => {
  const on = sound.getAttribute('aria-pressed') !== 'true'
  sound.setAttribute('aria-pressed',on)
  try { localStorage.setItem('fuss.sound', on ? 'on' : 'off') } catch {}
  if (on) chime('add')
}

// Short plucks, generated on the device and only in response to a gesture.
export function chime(kind, mood = 0) {
  if (sound.getAttribute('aria-pressed') !== 'true' || !window.AudioContext) return
  try {
    audio ??= new AudioContext()
    if (audio.state === 'suspended') audio.resume().catch(()=>{})
    const start = audio.currentTime
    const pluck = (from, to, at, duration, volume) => {
      const t = start + at
      const osc = audio.createOscillator()
      const gain = audio.createGain()
      osc.frequency.setValueAtTime(from, t)
      osc.frequency.exponentialRampToValueAtTime(to, t + duration * .55)
      gain.gain.setValueAtTime(0,t)
      gain.gain.linearRampToValueAtTime(volume, t + .008)
      gain.gain.exponentialRampToValueAtTime(.0001,t + duration)
      osc.connect(gain).connect(audio.destination)
      osc.start(t)
      osc.stop(t + duration)
    }
    if (kind === 'check' || kind === 'last') {
      pluck(320,680,0,.13,.12)
      pluck(785,785,.065,.26,.075)
      pluck(1175,1175,.135,.36,.055)
      if (kind === 'last') pluck(1568,1568,.225,.5,.05)
    } else if (kind === 'talk') {
      const base = [470,300,390,540,200,170][mood]
      pluck(base,base * 1.45,0,.13,.082)
      pluck(base * 1.3,base * (mood > 0 ? .65 : 1.65),.082,.18,.082)
      if (mood === 4) pluck(310,130,.18,.15,.1)
    } else if (kind === 'add') pluck(260,860,0,.19,.102)
    else pluck(280 + mood * 65,185,0,.085,.075)
  } catch { /* The list remains usable when media playback is unavailable. */ }
}

export function animate(node, frames, duration = 360, delay = 0, easing = spring) {
  if (reduce.matches || !node?.animate) return
  node.getAnimations().forEach(a => { if (!a.transitionProperty) a.cancel() })
  return node.animate(frames,{duration,delay,easing,fill:'backwards'})
}

export function speak(row, delay = 0, entering = false) {
  const mood = +row.dataset.pose
  const path = [
    ['translateY(12px)','translateY(-13px) rotate(7deg)','translateY(2px)','none'],
    ['none','rotate(-10deg)','rotate(3deg)','none'],
    ['none','translateX(-7px)','translateX(6px)','translateX(-3px)','none'],
    ['none','translateY(-12px) rotate(-8deg)','translateY(3px)','translateY(-7px) rotate(4deg)','none'],
    ['none','rotate(-10deg)','rotate(11deg)','rotate(-9deg)','rotate(7deg)','rotate(-4deg)','rotate(2deg)','none'],
    ['none','translateY(-6px) rotate(-5deg)','translateY(3px)','none']
  ]
  const jump = ['translateY(90%) rotate(-7deg)','translateY(-5%) rotate(2deg)','translateY(2%)','none']
  animate(row.querySelector('.fur'),{transform:entering ? jump : path[mood]},entering ? 530 : mood===4 ? 440 : 370,delay, entering ? 'cubic-bezier(.15,.55,.3,1)' : 'ease-in-out')
  animate(row.querySelector('.line'),{transform:['translateY(5px)','none'],opacity:[.2,1]},270,delay+30)
}

function burst(row, origin) {
  for (let i=0;i<14;i++) {
    const fleck = document.createElement('i')
    const angle = Math.PI * 2 * i / 14
    const distance = 33 + (i*37)%43
    const x = Math.cos(angle)*distance
    const y = Math.sin(angle)*distance
    const color = ['var(--color)','#24221f','var(--color)','#efab26'][i%4]
    fleck.style.cssText = 'position:absolute;width:5px;height:10px;border-radius:4px;background:'+color+';left:' + origin.offsetLeft + 'px;top:50%'
    row.append(fleck)
    fleck.animate([
      {transform:'translate(24px,0) scale(.3)',opacity:0},
      {offset:.2,opacity:1},
      {offset:.64,transform:'translate('+(x+24)+'px,'+y+'px) rotate('+i*75+'deg)',opacity:1},
      {transform:'translate('+(x*1.12+24)+'px,'+(y+24)+'px) scale(.45) rotate('+i*108+'deg)',opacity:0}
    ],{duration:480,delay:55,fill:'both',easing:'ease-out'})
  }
}

// Commit immediately. Only an inert visual copy stays behind for the check and exit.
export function complete(row) {
  chime(row.parentNode.children.length === 1 ? 'last' : 'check')
  if (reduce.matches) return
  const {left,top,width,height} = row.getBoundingClientRect()
  const copy = row.cloneNode(true)
  copy.inert = true
  const portrait = copy.querySelector('.portrait')
  portrait.dataset.pose = '0'
  portrait.style.filter = ''
  portrait.style.bottom = ''
  copy.setAttribute('aria-hidden','true')
  copy.classList.add('finishing')
  Object.assign(copy.style,{top:(scrollY+top)+'px',left:left+'px',width:width+'px',height:height+'px'})
  document.body.append(copy)
  const check = copy.querySelector('.check')
  check.setAttribute('aria-checked','true')
  burst(copy,check)
  animate(check,{transform:['scale(.72)','scale(1.19)','scale(.95)','none']},320,0,'ease-out')
  animate(check.querySelector('path'),{strokeDasharray:['24','24'],strokeDashoffset:[24,0]},210)
  animate(copy.querySelector('.fur'),{transform:['none','translateY(-18px) rotate(7deg)','translateY(3px)','none']},370,0,'ease-in-out')
  const exit = animate(copy,{transform:['none','scale(.92) translateY(-13px)'],opacity:[1,0]},200,280,'ease-in')
  exit.onfinish = exit.oncancel = () => copy.remove()
}

export function positionList(list) {
  if (reduce.matches) return () => {}
  const items = () => [...list.children,document.querySelector('footer')]
  const before = new Map(items().map(n=>[n,n.getBoundingClientRect().top]))
  return (delay = 0) => {
    for (const n of items()) {
      if (!before.has(n)) continue
      const y = before.get(n)-n.getBoundingClientRect().top
      if (Math.abs(y) > 1) animate(n, {transform:['translateY('+y+'px)','none']},390,delay)
    }
  }
}
