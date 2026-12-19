'use strict'
const {evaluate,prompts,valid}=Parallel
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const text=(s,v)=>$(s).textContent=v
const preference=matchMedia('(prefers-reduced-motion: reduce)')
let quiet=preference.matches, frame, solo, deck, profiles, turn, at, handoff, result
function animate(el,frames,duration=700,delay=0){
  if(quiet)return
  el.getAnimations().forEach(a=>a.cancel())
  el.animate(frames,{duration,delay,easing:'cubic-bezier(.2,.68,.22,1)',fill:'backwards'})
}
function enter(el,delay=0){
  animate(el,[{opacity:.12,transform:'translateY(14px)'},{opacity:1,transform:'none'}],540,delay)
}
function move(id,focus){
  $(id).scrollIntoView({block:'start'})
  $(focus).focus({preventScroll:true})
}
function setMotion(value){
  quiet=value
  if(quiet){
    document.getAnimations().forEach(a=>a.cancel())
    cancelAnimationFrame(frame)
    if(result)paint(1)
  }
  text('#motion',quiet?'Motion off':'Motion on')
  $('#motion').setAttribute('aria-pressed',!quiet)
}
preference.onchange=e=>setMotion(e.matches)
$('#motion').onclick=()=>setMotion(!quiet)
function view(active){
  for(const name of ['#home','#inside'])$(name).hidden=active
  $('#return').hidden=active
  $('#method').hidden=false
}
function clearResult(){
  $('#duration').hidden=true
  cancelAnimationFrame(frame)
  result=null
  $('#report').hidden=$('#reveal').hidden=true
  $('#rows').replaceChildren()
  for(const s of ['#headline','#summary','#ask','.dial strong','#insight','#copyStatus','#talkLabel','#try','#mode','#roomStatus','#tally'])text(s,'')
  ctx.clearRect(0,0,canvas.width,canvas.height)
}
function reset(){
  clearClock()
  $('#pairing').hidden=true
  text('#submitStatus','')
  clearResult()
  profiles=[{},{}];at=turn=0;handoff=false
  $('#answers').replaceChildren()
  $('#quiz').hidden=true
  view(false);move('#home','#solo')
}
function start(alone){
  view(true)
  clearResult()
  profiles=[{},{}];at=turn=0;handoff=false;solo=alone;deck=prompts(solo)
  show()
}
$('#solo').onclick=()=>start(true)
$('#both').onclick=()=>pairOptions()
$('#clear').onclick=reset
$('#edit').onclick=()=>{clearResult();at=0;show()}
function choose(i){
  const q=deck[at],p=profiles[turn],v=p[q.id]||[]
  if(q.type==='two'){
    if(v.includes(i))p[q.id]=v.length===1?undefined:v.filter(n=>n!==i)
    else if(v.length<2)p[q.id]=[...v,i]
    else{text('#instruction','Unselect one first.');return}
  }else p[q.id]=[i]
  mark()
}
function mark(){
  const q=deck[at],v=profiles[turn][q.id]
  $('#next').disabled=!valid(q,v)
  all('#answers button').forEach((b,i)=>b.setAttribute('aria-pressed',!!v?.includes(i)))
  $('#unknown').setAttribute('aria-pressed',v?.length===0)
  if(q.type==='two')text('#instruction',v?.length===0?'Unknown':q.id==='seen0'?'Pick one or two':v?.length===2?'Two selected':v?.length?'Pick one more':'Pick two')
  if(q.type==='dial'){
    const index=v?.[0]
    const input=$('.drum input')
    input.value=index??2
    input.setAttribute('aria-valuetext',q.options[input.value])
    text('.drum output',index===undefined?(v?'Unknown':'Slide or tap') :q.options[index])
    $('.drum circle:last-child').setAttribute('stroke-dasharray',index===undefined?'0 100':((index+1)*20)+' 100')
  }
}
function show(){
  $('#method').hidden=true
  text('#submitStatus','')
  $('#quiz').hidden=false
  const p=profiles[turn],q=deck[at],box=$('#answers')
  box.replaceChildren()
  text('#turn',handoff?'Person 2':solo?'Solo':'Person '+(turn+1))
  text('#step',handoff?'':(at+1)+' / '+deck.length)
  $('#back').hidden=handoff
  text('#back',at?'← Back':'Exit')
  const progress=$('.progress i')
  const prev=progress.style.transform||'scaleX(0)'
  progress.style.transform='scaleX('+(handoff?1:(at+1)/deck.length)+')'
  animate(progress,[{transform:prev},{transform:progress.style.transform}],360)
  $('#unknown').hidden=handoff||!q.unknown
  box.className=''
  const share=!handoff&&!solo&&at===deck.length-1
  $('#consent').hidden=!share
  if(share)text('#consent',room?'Answers lock on submit. You’ll both see them when you finish.':'You’ll both see every answer after the second turn.')
  if(handoff){
    text('#question','Pass the phone.')
    text('#instruction','Their answers stay hidden until you finish.')
    text('#next','I’m ready →')
    $('#next').disabled=false
  }else{
    text('#question',q.title)
    text('#instruction','')
    text('#next',at<deck.length-1?'Next →':solo?'See results →':room?'Agree and submit →':turn?'Reveal answers →':'Agree and pass →')
    text('#unknown',q.id==='seen4'?'They haven’t said':'I don’t know yet')
    if(q.type==='dial'){
      box.className='drum'
      box.innerHTML='<svg aria-hidden="true" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" opacity=".45"/><circle cx="50" cy="50" r="46" pathLength="100"/></svg><output></output><input type="range" min="0" max="4" step="1" aria-labelledby="question">'

      box.insertAdjacentHTML('beforeend','<div class="ends"><span>Weekly</span><span>All day</span></div>')
      const input=box.querySelector('input')
      input.oninput=()=>choose(+input.value)
      input.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(+input.value)}}
      input.onclick=()=>choose(+input.value)
      input.onpointerup=()=>choose(+input.value)
      input.ontouchend=()=>choose(+input.value)
      animate(box.querySelector('circle:last-child'),[{strokeDashoffset:100},{strokeDashoffset:0}],850)
    }else{
      box.className=q.type
      q.options.forEach((value,i)=>{
        const b=document.createElement('button')
        if(q.name==='Conflict'){
          box.classList.add('timeline')
          b.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13" opacity=".36"/><circle cx="16" cy="16" r="13" pathLength="100" stroke-dasharray="'+((i+1)*20)+' 100" transform="rotate(-90 16 16)"/><path d="M16 7v9l6 3"/></svg>'
        }
        if(q.type==='two')b.innerHTML='<svg viewBox="0 0 32 32" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[i]+'</svg>'
        b.append(document.createTextNode(value))
        b.onclick=()=>{choose(i);if(b.querySelector('svg'))animate(b.querySelector('svg'),[{transform:'scale(.72)'},{transform:'scale(1.13)'},{transform:'scale(1)'}],310)}
        box.append(b)
        enter(b,24*i)
      })
    }
    mark()
  }
  enter($('#question'))
  move('#quiz','#question')
}
$('#unknown').onclick=()=>{
  const q=deck[at],p=profiles[turn]
  if(p[q.id]?.length===0)p[q.id]=undefined
  else p[q.id]=[]
  mark()
}
$('#back').onclick=()=>{if(at===0){if(room)showRoom();else reset()}else{at--;show()}}
$('#next').onclick=()=>{
  if(handoff){turn=1;at=0;handoff=false;show();return}
  if(!valid(deck[at],profiles[turn][deck[at].id]))return
  if(at<deck.length-1){at++;show();return}
  if(room){submitRemote();return}
  if(!solo&&!turn){handoff=true;show();return}
  report()
}
const icons=[
 '<rect x="4" y="6" width="24" height="22" rx="5"/><path d="M4 13h24M10 3v6M22 3v6M12 20l3 3 6-6"/>',
 '<rect x="3" y="11" width="26" height="6" rx="2"/><path d="M6 17v11h20V17M16 11v17M16 11C0 11 8 -4 16 11C24 -4 32 11 16 11Z"/>',
 '<path d="M16 28C-9 12 9 -3 16 10C23 -3 41 12 16 28Z"/>',
 '<path d="M5 25l2-5C-3 5 26 -2 28 13C30 22 20 26 12 23Z M11 11v5h3v-4h-3M18 11v5h3v-4h-3"/>',
 '<path d="M13 3L16 13L26 16L16 19L13 29L10 19L1 16L10 13ZM25 2v8M21 6h8"/>',
 '<circle cx="16" cy="16" r="13"/><path d="M9 14q2-4 4 0M19 14q2-4 4 0M10 19q6 10 12 0Z"/>'
]
let currentTopic=0
function promptFor(i){
  currentTopic=i
  const row=result.rows[i]
  $('#tip').open=false
  text('#talkLabel',row.name)
  text('#ask',row.ask)
  text('#try',Parallel.suggestion(row))
  text('#copyStatus','')
  enter($('#ask'))
}
$('#another').onclick=()=>promptFor((currentTopic+1)%5)
$('#copy').onclick=async()=>{
  const question=$('#ask').textContent
  try{
    await navigator.clipboard.writeText(question)
    if($('#ask').textContent===question)text('#copyStatus','Question copied')
  }catch{
    text('#copyStatus','Select the question above to copy it.')
  }
}
function report(){
  $('#method').hidden=false
  result=evaluate(profiles[0],solo?undefined:profiles[1])
  result.sim=Parallel.simulate(result)
  const {aligned,known,partial,different,rows,lead}=result
  $('#quiz').hidden=true
  $('#answers').replaceChildren()
  $('#report').hidden=$('#reveal').hidden=$('#duration').hidden=false
  const sim=result.sim
  text('#tally','How it’s scored')
  $('#tally').onclick=()=>{$('#math').open=true}
  text('#clear',room?'Leave session':'Start over')
  $('#roomDetails').hidden=!room
  $('#roomDetails').open=false
  text('#roomStatus',room?sessionLabel():'')
  renderClock()
  text('#mode',solo?'Your perspective':'')
  text('#headline',!known?'Start with what you want.':aligned===5?'Five things in common.':Parallel.title(lead,solo))
  text('#insight',sim?Parallel.explain(lead,solo):'Simulations need three answered topics.')
  text('#summary',[[aligned,'aligned'],[partial,'partial'],[different,'different'],[5-known,'unknown']].filter(([n])=>n).map(([n,label])=>n+' '+label).join(' · '))
  text('#report h2','Your answers')
  promptFor(rows.indexOf(lead))
  const container=$('#rows')
  container.replaceChildren()
  for(const row of rows){
    const details=document.createElement('details')
    const summary=document.createElement('summary')
    summary.className=row.state
    summary.textContent=row.name
    const tag=document.createElement('span')
    tag.textContent=row.state;summary.append(tag);details.append(summary)
    if(row.priority){
      const note=document.createElement('p')
      const names=profiles.map((p,i)=>p.priority?.includes(rows.indexOf(row))?'Person '+(i+1):null).filter(Boolean)
      note.textContent=solo?'Your priority':names.length===2?'Priority for both':names[0]+'’s priority'
      details.append(note)
    }
    row.pairs.forEach((pair,j)=>{
      const labels=solo?['You want',row.name==='Intentions'?'You heard':'You observed']:
        row.name==='Intentions'?['Person 1 wants','Person 2 wants']:['Person '+(j+1)+' wants','Person '+(2-j)+' offers']
      const line=document.createElement('p')
      pair.forEach((v,k)=>{
        const item=document.createElement('span'),label=document.createElement('b')
        label.textContent=labels[k]
        item.append(label,v.length?v.map(i=>row.options[i]).join(' · '):'Unknown')
        line.append(item)
      })
      details.append(line)
    })
    const discuss=document.createElement('button')
    discuss.className='topicPrompt'
    discuss.textContent='See question ↓'
    discuss.onclick=()=>{promptFor(rows.indexOf(row));move('.talk','#ask')}
    details.append(discuss)
    container.append(details)
  }
  $('#edit').hidden=!solo
  move('#reveal','#headline')
  resize()
  reveal()
}
const canvas=$('canvas'), ctx=canvas.getContext('2d')
const lights=Array.from({length:1000},(_,i)=>{
  const angle=i*2.39996323
  return {angle,r:.67+.295*i/1000,size:.65+.47*Math.sin(i*53)**2,opacity:.48+.5*Math.cos(i*31)**2}
})
// Pre-render a luminous point; compositing avoids a blur pass per light.
function sprite(color){
  const el=document.createElement('canvas');el.width=el.height=64
  const c=el.getContext('2d'),g=c.createRadialGradient(32,32,0,32,32,32)
  for(const [p,a] of [[0,'ff'],[.29,'fc'],[.35,'79'],[.58,'28'],[1,'00']]) g.addColorStop(p,color+a)
  c.fillStyle=g;c.fillRect(0,0,64,64);return el
}
const glow=[sprite('#54ffcd'),sprite('#7abaff'),sprite('#efb268')]

let revealProgress=1
function paint(progress){
  revealProgress=progress
  if(!result)return
  const w=canvas.width,h=canvas.height
  const {known,aligned}=result
  const sim=result.sim
  const counting=sim&&progress<.84
  text('.dial strong',sim?counting?String(Math.min(1000,Math.floor(progress*1900))):sim.percent+'%':known?aligned+' / '+known:'?')
  text('.dial span',sim?counting?(progress>=1/1.9?'Simulations completed':'Simulations'):sim.matches.toLocaleString('en-US')+' of 1,000 matched':known?'Topics aligned':'Open topics')
  ctx.clearRect(0,0,w,h)
  for(let i=0;i<1000;i++){
    const point=lights[i],a=point.angle+(1-progress)**2*.52,z=Math.sin(a)
    const r=point.r*(1+(1-progress)**3*.5)
    const x=w*(.5+.48*r*Math.cos(a)*(1+.12*z)),y=h*(.47+.442*r*z)
    const size=Math.max(15,w*.016)*point.size*(1+.33*z)
    const hit=sim?.runs[i]
    const color=hit||!sim?0:1
    ctx.globalAlpha=point.opacity*(i<progress*1900?1:.04)*(hit?1:sim ? .26 : .14)
    ctx.drawImage(glow[color],x-size/2,y-size*.34,size,size*.68)
  }
}
function resize(){
  canvas.width=canvas.clientWidth*2;canvas.height=canvas.clientHeight*2
  paint(revealProgress)
}
new ResizeObserver(resize).observe(canvas)
function reveal(){
  cancelAnimationFrame(frame)
  if(quiet){paint(1);return}
  let start
  function tick(t){
    start??=t
    const p=Math.min(1,(t-start)/2300)
    paint(p)
    if(p<1)frame=requestAnimationFrame(tick)
  }
  frame=requestAnimationFrame(tick)
  enter($('.dial div'),80)
  animate($('#reveal article'),[{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],500,1900)
}
$('#replay').onclick=reveal
const observer=new IntersectionObserver(entries=>{
 for(const {target,intersectionRatio} of entries){
  if(intersectionRatio<.2)continue
  observer.unobserve(target)
  if(target.id==='inside'){enter($('#inside article'));animate($('.device i'),[{backgroundPosition:'100% 50%'},{backgroundPosition:'0% 50%'}],1800)}
  if(target.id==='method')enter($('#method h2'))
  if(target.id==='report')all('#rows details').forEach((el,i)=>enter(el,60*i))
 }
},{threshold:.2})
setMotion(quiet)
enter($('#home article'))
const orbit=$('.orbit')
for(let i=0;i<165;i++){
  const t=i*Math.PI*2/165
  const dot=document.createElementNS('http://www.w3.org/2000/svg','circle')
  dot.setAttribute('cx',140+116*Math.cos(t))
  dot.setAttribute('cy',42+28*Math.sin(2*t))
  dot.setAttribute('r',1+.87*(1+Math.cos(3*t))*.5)
  dot.setAttribute('fill',i%3?'#ffe5ab':'#e2ab63')
  orbit.append(dot)
  animate(dot,[{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],540,i*6)
}
let sample=0,otherSide=false
function preview(){
  const topic=Parallel.topics[sample]
  text('#sampleTopic',otherSide?(topic.give?'What you give':'What you’ve heard'):'What you want')
  text('#deviceText span','0'+(sample+1)+' / 05')
  text('#deviceText b',topic.name)
  text('#sample h2',otherSide?(topic.give||topic.seen):topic.want)
  text('#flip',otherSide?'Flip back':'Flip question')
  enter($('#sample'))
  animate($('#deviceText b'),[{opacity:0},{opacity:1}],410)
}
$('#flip').onclick=()=>{otherSide=!otherSide;preview()}
$('#nextTopic').onclick=()=>{sample=(sample+1)%5;otherSide=false;preview()}
preview()
for(const id of ['#inside','#method','#report'])observer.observe($(id))
