// Answer IDs are shared across the three phrasings of each prompt.
(function(root){
'use strict'
const topics=[
 {name:'Affection',type:'two',
  want:'What makes you feel wanted?',
  give:'How do you let them know you’re into them?',
  seen:'How do they show you they care?',
  options:['Planning a date','Little surprises','A kiss or a hug','Words of affection','Remembering details','Inside jokes'],
  ask:'What’s one little thing I do that makes you feel wanted?'},
 {name:'Contact',type:'dial',
  want:'How often do you like to hear from them when you’re apart?',
  give:'How often do you usually reach out when you’re apart?',
  seen:'How often do they reach out when you’re apart?',
  options:['Once a week or less','Every few days','Once a day','A few times a day','On and off all day'],
  ask:'How much contact feels good to you on a busy day?'},
 {name:'Comfort',type:'single',
  want:'On a rough day, what helps you most?',
  give:'What’s your first instinct when they’ve had a rough day?',
  seen:'What do they usually offer on your rough days?',
  options:['A listening ear','Help fixing it','A long hug','A distraction','Space to breathe'],
  ask:'On a hard day, what’s the first thing you’d like me to do?'},
 {name:'Conflict',type:'single',
  want:'After an argument, when do you want to talk?',
  give:'When do you usually try to talk things through?',
  seen:'When do they usually come back to talk?',
  options:['Right away','After a short break','Later that day','The next day','After a few days'],
  ask:'If one of us needs a break, when should we check in again?'},
 {name:'Intentions',type:'single',
  want:'What do you want this to be?',
  seen:'What have they actually said they want?',
  options:['Friendship','Something casual','Dating and seeing where it goes','An exclusive relationship','Building a life together'],
  ask:'What would you like this to be, in your own words?'}
]
const priority={name:'Your priority',type:'single',options:topics.map(t=>t.name)}
function prompts(solo){
 const make=(i,key)=>({...topics[i],id:key+i,title:topics[i][key],unknown:key==='seen'||i===4})
 return [0,1,2,3,4].map(i=>make(i,'want')).concat(
   (solo?[2,0,3,1,4]:[2,0,3,1]).map(i=>make(i,solo?'seen':'give')),
   [{...priority,title:'What do you most want to talk about?',id:'priority'}])
}
function valid(q,v){
 return Array.isArray(v)&&((!v.length&&q.unknown)||
  ((v.length===(q.type==='two'?2:1)||(q.id==='seen0'&&v.length===1))&&new Set(v).size===v.length&&v.every(i=>Number.isInteger(i)&&i>=0&&i<q.options.length)))
}
function evaluate(a,b){
 const solo=b===undefined
 for(const profile of solo?[a]:[a,b]){
  if(!profile||!prompts(solo).every(q=>valid(q,profile[q.id])))throw Error('Finish every question before comparing answers.')
 }
 const rows=topics.map((topic,i)=>{
  const pairs=solo?[[a['want'+i],a['seen'+i]]]:i===4?[[a.want4,b.want4]]:
    [[a['want'+i],b['give'+i]],[b['want'+i],a['give'+i]]]
  const available=pairs.every(pair=>pair.every(v=>v.length))
  const hits=pairs.reduce((sum,[want,give])=>sum+want.filter(x=>give.includes(x)).length,0)
  const total=pairs.length*(topic.type==='two'?2:1)
  const state=!available?'Unknown':hits===total?'Aligned':hits?'Partial':'Different'
  return {...topic,pairs,state,hits,total,priority:a.priority.includes(i)||(!solo&&b.priority.includes(i))}
 })
 const count=state=>rows.filter(r=>r.state===state).length
 const important=rows.filter(r=>r.priority)
 const lead=important.find(r=>r.state==='Different')||important.find(r=>r.state!=='Aligned')||important[0]
 return {rows,lead,solo,known:5-count('Unknown'),aligned:count('Aligned'),partial:count('Partial'),different:count('Different')}
}
// Explain one comparison directly. Missing information is never imputed.
function explain(row,solo){
 const index=row.pairs.findIndex(([want,other])=>!want.length||want.some(n=>!other.includes(n)))
 const [wanted,other]=row.pairs[Math.max(0,index)]
 const who=solo?'You':index===1?'Person 2':'Person 1'
 const them=solo?'they':index===1?'Person 1':'Person 2'
 const subject=solo?'You':who
 const want=solo?'want':'wants'
 const label=n=>row.options[n][0].toLowerCase()+row.options[n].slice(1)
 const a=labelSafe(wanted),b=labelSafe(other)
 function labelSafe(v){return v.length?label(v[0]):''}
 if(row.state==='Unknown'){
   if(!wanted.length)return solo?'You’re still figuring out what you want. It’s fine to start there.':'At least one of you left this open. Talk about what feels right for now.'
   if(row.name==='Intentions')return solo?'You want '+a+'. You haven’t heard a clear answer from them yet.':who+' wants '+a+'. The other answer is still open.'
   return 'You haven’t seen enough to compare this yet. Start with what you know you like.'
 }
 if(row.name==='Affection'){
   const same=wanted.filter(n=>other.includes(n)).map(label)
   const missing=wanted.filter(n=>!other.includes(n)).map(label)
   if(row.state==='Aligned')return solo?'You picked '+same.join(' and ')+'. You’ve noticed both.':'Both of you give the two gestures the other person picked.'
   return (same.length?(solo?'You’ve noticed ':'One shared choice is ')+same[0]+'. ':'')+(solo?(same.length?'You also picked ':'You picked '):who+' picked ')+missing.join(' and ')+(solo?', which you didn’t mark as something you’ve seen.':'. '+them+' chose other ways of showing affection.')
 }
 if(row.name==='Intentions')return row.state==='Aligned'?(solo?'You want '+a+', and that’s what you recall them saying too.':'You both chose '+a+'. Ask what that means in practice.'):
   subject+' '+want+' '+a+'. '+(solo?'You heard them say ':them+' chose ')+b+'.'
 if(row.state==='Aligned'){
   if(!solo)return 'What each of you wants matches what the other says they offer.'
   return ['','You like hearing from them '+a+', which is how often you say they reach out.','You want '+a+' on rough days. That’s what you’ve noticed them offering.','You prefer to talk '+a+', and that’s when you say they come back to talk.'][topics.findIndex(t=>t.name===row.name)]
 }
 if(row.name==='Contact')return subject+' '+(solo?'like':'likes')+' to hear from '+them+' '+a+'. '+(solo?'You say they reach out ':them+' reaches out ')+b+'.'
 if(row.name==='Comfort')return subject+' '+want+' '+a+'. '+(solo?'You usually notice them offering ':them+' usually offers ')+b+'.'
 return subject+' '+(solo?'prefer':'prefers')+' to talk '+a+'. '+(solo?'You’ve seen them reach out ':them+' usually reaches out ')+b+'.'
}
function title(row,solo){
 if(row.state==='Unknown')return row.name==='Intentions'?'Where is this going?':'Still an open question.'
 const [a,b]=row.pairs[0]
 if(row.state==='Aligned')return {
  Affection:'The little things land.',Contact:'The same rhythm.',Comfort:'Comfort that fits.',
  Conflict:'The timing lines up.',Intentions:'The same words for it.'
 }[row.name]
 if(solo&&row.name==='Conflict')return a[0]<b[0]?'You’d talk sooner.':'You’d take more time.'
 if(solo&&row.name==='Contact')return a[0]<b[0]?'You prefer fewer check-ins.':'You’d like more check-ins.'
 return {Affection:row.hits?'Some gestures land.':'Different ways of showing it.',
 Contact:'Different rhythms.',Comfort:'What helps, what’s offered.',Conflict:'When to talk again.',Intentions:'Different labels.'}[row.name]
}
function suggestion(row){
 if(row.state==='Unknown')return 'Ask the question without guessing the answer first. Leave room for “I’m still figuring it out.”'
 return {
 Affection:'Each choose one gesture you’d enjoy this week. Be specific enough that the other person knows what to do.',
 Contact:'Agree on what to expect on a busy day, including when a late reply is perfectly fine.',
 Conflict:'Choose a way to ask for a break and a time to come back to the conversation.',
 Comfort:'Try asking “What would feel good right now?” before offering your usual kind of help.',
 Intentions:'Describe what your choice means in everyday life. Start with what each of you expects from dating other people.'
 }[row.name]
}
// Bootstrap five topic scores with replacement. Fixed draws make replay and
// comparisons between devices reproducible. These are not predictions.
function simulate(result) {
 const topics=result.rows.filter(row=>row.state!=='Unknown')
 if(topics.length<3)return null
 let seed=365012
 function random(){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return seed/4294967296
 }
 const runs=Array.from({length:1000},()=>{
  let total=0
  for(let n=0;n<5;n++){
   const topic=topics[Math.floor(random()*topics.length)]
   // Every requested choice within the topic has equal weight.
   if(random()<topic.hits/topic.total)total++
  }
  return total>=3
 })
 const matches=runs.filter(Boolean).length
 return {runs,matches,percent:(matches/10).toFixed(1)}
}
const api={simulate,topics,prompts,evaluate,valid,explain,title,suggestion}
if(typeof module!=='undefined')module.exports=api
else root.Parallel=api
})(globalThis)
