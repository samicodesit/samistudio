'use strict'
// A session ID locates the room. The per-room HttpOnly cookie authorizes access.
let room=null, pollTimer, epoch=0, screen='home', clockTimer, until, taps=0, skew=0
let inFlight=false
const roomPattern=/^[a-f0-9]{32}$/
const hosted=location.protocol!=='file:'
const formatExpiry=t=>new Date(t).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'})
const localOnly=location.hostname==='127.0.0.1'||location.hostname==='localhost'
function remembered(){
  try{
    const last=JSON.parse(localStorage.getItem('lives.last'))
    if(last?.expires>Date.now()&&roomPattern.test(last.id))return last.id
    localStorage.removeItem('lives.last')
  }catch{}
}
function remember(){
  try{localStorage.setItem('lives.last',JSON.stringify({id:room.id,expires:room.expires}))}catch{}
}
function forget(id){
  try{if(remembered()===id)localStorage.removeItem('lives.last')}catch{}
}
function goHome(){
  epoch++
  clearTimeout(pollTimer)
  inFlight=false
  room=null
  skew=0
  screen='home'
  if(hosted)history.replaceState(null,'',location.pathname)
  $('#pairActions').replaceChildren()
  $('#resume').hidden=!hosted||!remembered()
  reset()
  $('#both').focus({preventScroll:true})
}
function panel(mode,title,info,note='',back=goHome,backLabel='Back'){
  view(true)
  $('#quiz').hidden=$('#report').hidden=$('#reveal').hidden=$('#duration').hidden=true
  $('#pairing').hidden=false
  text('#pairMode',mode)
  text('#pairTitle',title)
  text('#pairInfo',info)
  $('#pairMore').open=false
  $('#pairMore').hidden=!note
  $('#manage').replaceChildren()
  text('#pairNote',note)
  text('#pairStatus','')
  text('#pairBack',backLabel)
  $('#pairBack').onclick=back
  $('#pairActions').replaceChildren()
  enter($('#pairing article'))
  all('.signals i').forEach((el,i)=>animate(el,[{transform:'rotate('+(i?276:0)+'deg)'},{transform:'rotate('+(i?228:48)+'deg)'}],950))
  move('#pairing','#pairTitle')
}
function action(id,label,fn,style='line'){
  const b=document.createElement('button')
  b.id=id
  b.className=style
  b.textContent=label
  b.onclick=fn
  $('#pairActions').append(b)
  return b
}
function pairOptions(){
  panel('','Together or apart?','10 questions each. You’ll both see the answers.')
  action('linkMode','Send a link',()=>{
    if(!hosted){
      text('#pairStatus','Open the online version to invite someone.')
      return
    }
    openRoom('new')
  },'cta')
  action('pass','Pass the phone',()=>{$('#pairing').hidden=true;start(false)})
}
async function call(action,id,body={}){
  const res=await fetch('/api/pair-quiz',{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,id,...body}),
    signal:AbortSignal.timeout(12000),cache:'no-store'
  })
  if(!res.headers.get('content-type')?.includes('application/json'))throw Error('The session service isn’t available. Please retry.')
  const data=await res.json()
  if(!res.ok)throw Object.assign(Error(data.error),{status:res.status})
  return data
}
function describeError(e){
  return e.status?e.message:'Couldn’t reach the session service. Check your connection and try again.'
}
function invalidRoom(e,id){
  forget(id)
  goHome()
  panel('','Session unavailable',e.message,'',goHome,'Go home')
}
async function openRoom(action,id,code){
  const stamp=++epoch
  text('#pairStatus','Connecting…')
  $('#pairActions').inert=true
  $('#pairBack').disabled=true
  try{
    const data=await call(action,id,{code})
    if(epoch!==stamp)return
    room=data
    skew=room.now-Date.now()
    history.replaceState(null,'',location.pathname+'?room='+room.id)
    remember()
    profiles=[{},{}]
    solo=false
    turn=room.role
    at=0
    deck=prompts(false)
    handoff=false
    showRoom()
    schedule()
  }catch(e){
    if(stamp!==epoch)return
    if([403,410].includes(e.status))invalidRoom(e,id)
    else {
      text('#pairStatus',describeError(e))
      if(action==='status')actionRetry(id)
    }
  }finally{
    $('#pairActions').inert=false
    $('#pairBack').disabled=false
  }
}
function actionRetry(id){
  if(!$('#retry'))action('retry','Try again',()=>openRoom('status',id))
}
function sessionLabel(){
  return 'Person '+(room.role+1)+' · Reopen here until '+formatExpiry(room.expires)+'.'
}
function showRoom(){
  const mine=room.submitted[room.role]
  if(room.answers){
    screen='result'
    profiles=room.answers
    $('#pairing').hidden=true
    view(true)
    report()
    return
  }
  screen='lobby'
  const title=mine?'Your answers are in.':room.invite?'Invite someone.':'You’re connected.'
  const info=room.invite?'Share privately. Only one person can join.':mine?'Results appear here when they finish.':''
  panel('',title,info,sessionLabel(),goHome,'Leave session')
  if(room.invite){
    action('shareLink',navigator.share?'Share link':'Copy link',share,'cta')
    if(navigator.share)action('copyLink','Copy link',copyInvite)
    if(localOnly)text('#pairStatus','Local preview · This computer only')
  }
  if(!mine)action('beginRemote',at?'Continue quiz':'Start my quiz →',()=>{
    screen='quiz'
    $('#pairing').hidden=true
    show()
  },room.invite?'line':'cta')
  $('#manage').append(action('cancelRoom','Delete for both',confirmDelete,'plain'))
}
function inviteURL(){return location.origin+'/1000-lives/?room='+room.id+'#join='+room.invite}
async function copyInvite(){
  const link=inviteURL()
  try{
    await navigator.clipboard.writeText(link)
    text('#pairStatus',localOnly?'Copied · This computer only':'Private link copied.')
  }catch{
    if(!room?.invite)return
    text('#pairStatus','Select and copy your private link. '+link)
  }
}
async function share(){
  if(!navigator.share)return copyInvite()
  try{await navigator.share({title:'1,000 Lives',text:'Would it still be us? Take this quiz with me.',url:inviteURL()})}
  catch(e){if(e.name!=='AbortError'&&room?.invite)await copyInvite()}
}
function confirmDelete(){
  screen='delete'
  clearInterval(clockTimer)
  panel('','Delete for both?','The link, answers and result will be gone for good.','',showRoom,'Keep session')
  action('deleteNow','Delete session',()=>update('delete'),'cta')
}
function schedule(){
  clearTimeout(pollTimer)
  if(!room || document.hidden)return
  const delay=screen==='result'&&room.until?60000:screen==='quiz'?30000:3500
  pollTimer=setTimeout(()=>update('status'),delay)
}
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden&&room)update('status')
})
window.addEventListener('pageshow',event=>{if(event.persisted&&room)location.reload()})
function submitRemote(){
  update('submit',{answers:profiles[room.role],consent:true})
}
async function update(action,body){
  if(!room)return
  if(action==='status'&&(inFlight||document.hidden)){schedule();return}
  if(inFlight&&inFlight!=='status')return
  const stamp=++epoch
  clearTimeout(pollTimer)
  inFlight=action
  const busy=action==='submit'?'#quiz':action==='delete'?'#pairActions':null
  if(busy)$(busy).inert=true
  if(action==='delete')$('#pairBack').disabled=true
  if(action==='submit')text('#submitStatus','Saving…')
  if(action==='request')text('#clockStatus','Requesting…')
  const old=room
  try{
    const data=await call(action,old.id,body)
    if(stamp!==epoch)return
    if(data.deleted){forget(old.id);goHome();return}
    room=data
    skew=data.now-Date.now()
    remember()
    if(action==='submit')text('#submitStatus','')
    if(screen==='result'){
      if(action==='request'||$('#clockStatus').dataset.offline){text('#clockStatus','');delete $('#clockStatus').dataset.offline}
      if(room.requests.join()!==old.requests.join())renderClock()
      if(room.expires!==old.expires)text('#roomStatus',sessionLabel())
    }else if(screen!=='delete'&&(room.answers||room.submitted[room.role]!==old.submitted[old.role]||
        (screen==='lobby'&&room.joined!==old.joined)))showRoom()
    else if(action==='status'&&$('#submitStatus').dataset.offline){
      text('#submitStatus','')
      delete $('#submitStatus').dataset.offline
    }else if(action==='status'&&$('#pairStatus').dataset.offline){
      text('#pairStatus','')
      delete $('#pairStatus').dataset.offline
    }
  }catch(e){
    if(stamp!==epoch)return
    if([410,403].includes(e.status)){invalidRoom(e,old.id);return}
    const target=screen==='quiz'?'#submitStatus':screen==='result'?'#clockStatus':'#pairStatus'
    if(action==='status')$(target).dataset.offline='1'
    text(target,action==='status'?'Connection lost. Reconnecting…':describeError(e))
  }finally{
    if(busy)$(busy).inert=false
    if(action==='delete')$('#pairBack').disabled=false
    if(stamp===epoch){inFlight=false;schedule()}
  }
}
$('#resume').onclick=()=>restore(remembered())
function restore(id){
  panel('','Reconnecting…','')
  openRoom('status',id)
}
$('#clear').onclick=()=>room?goHome():reset()
$('#endRoom').onclick=confirmDelete
function init(){
  if(!hosted)return
  $('#resume').hidden=!remembered()
  const id=new URLSearchParams(location.search).get('room')
  if(!roomPattern.test(id))return
  const code=location.hash.match(/^#join=([a-f0-9]{64})$/)?.[1]
  if(code){
    panel('Private invitation','Join the quiz?','10 questions each. You’ll see all answers once you both finish.',
      'Only accept if you know the sender. Encrypted answers expire from storage 48 hours after the last update.',goHome,'Decline')
    action('accept','Accept invitation',()=>openRoom('join',id,code),'cta')
  }else restore(id)
}

function clearClock(){
  clearInterval(clockTimer)
  until=0
  taps=0
  text('#clockStatus','')
  text('#clockValue','')
  text('#clockUnit','')
}
function renderClock(){
  clearInterval(clockTimer)
  const face=$('#clockFace')
  const waiting=room?.requests[room.role]
  const other=room?.requests[1-room.role]
  if(room)until=room.until
  face.disabled=!!(waiting||until)
  face.className=until?'revealed':waiting?'pending':''
  text('#openClock',until?'View timer ↓':waiting?'Request sent ↓':'Reveal time ↓')
  if(!until){
    text('#clockValue',waiting?'Requested':other||taps||solo?'Tap to reveal':'Tap to request')
    text('#clockUnit','')
    text('#clockTitle',waiting?'Waiting for their tap':other?'They’ve tapped':taps?'Your turn, Person 2':'Duration')
    text('#clockHelp',waiting?'':solo?'Tap to start your conversation timer.':
      room?'The timer starts when you both tap.':taps?'Tap to start the timer.':'Person 1, tap first. Then pass the phone.')
    return
  }
  const end=until
  const opened=Date.now()
  const fresh=end-opened-skew>43190000
  function tick(){
    const remaining=Math.max(0,Math.ceil((end-Date.now()-skew)/1000))
    const [hours,minutes,seconds]=[Math.floor(remaining/3600),Math.floor(remaining/60)%60,remaining%60]
    const intro=fresh&&Date.now()-opened<2600
    const digits=[hours,minutes,seconds].map(v=>String(v).padStart(2,'0')).join(' : ')
    text('#clockValue',intro?'12':digits)
    text('#clockUnit',intro?'Hours':remaining?'Remaining':'Complete')
    face.classList.toggle('intro',intro)
    face.querySelector('circle:nth-child(2)').style.strokeDasharray=(remaining/432)+' 100'
    if(!remaining){
      clearInterval(clockTimer)
      text('#clockTitle','Time’s up.')
      text('#clockHelp','Your results are still here.')
    }
  }
  text('#clockTitle','Conversation timer')
  text('#clockHelp','')
  clockTimer=setInterval(tick,500)
  tick()
  animate(face,[{transform:'scale(.96)',filter:'brightness(1.7)'},{transform:'scale(1)',filter:'brightness(1)'}],850)
}
$('#clockFace').onclick=()=>{
  if(room)return update('request')
  taps++
  if(solo||taps===2)until=Date.now()+43200000
  renderClock()
}
init()
