import {mountAmbient} from './ambient.mjs';
import {harbor} from './harbor.mjs';
import {sprite} from './sprites.mjs';
import {searches} from './queries.mjs';

const $=q=>document.querySelector(q);
const rows=[...document.querySelectorAll('article')];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let selected=0;
let paused=reduced.matches,open=null,peek=null,timer,field;
try{paused ||=sessionStorage.getItem('sami-still')==='1'}catch{}
const keyboard=()=>document.documentElement.dataset.input==='keys';
document.addEventListener('keydown',()=>document.documentElement.dataset.input='keys',true);
document.addEventListener('pointermove',e=>{
  if(e.pointerType==='mouse'&&keyboard()&&(e.movementX||e.movementY)){
    document.documentElement.dataset.input='pointer';
    preview(e.target.closest('article'));
  }
},true);
document.addEventListener('pointerdown',()=>document.documentElement.dataset.input='pointer',true);

function scene(){
  const target=peek||open;
  field?.show(!target?'':target.id==='coffee'?'coffee'+selected:target.id);
}
function display(){
  scene();
  rows.forEach(r=>r.classList.toggle('preview',r===peek));
  (peek||open)?.querySelector('.glyph')?.shine();
}
function preview(r){
  clearTimeout(timer);
  timer=setTimeout(()=>{peek=r===open?null:r;display()},r?(open?220:135):96);
}
function toggle(row){
  clearTimeout(timer);peek=null;
  open=open===row?null:row;
  for(const r of rows){
    const show=open===r;
    r.classList.toggle('active',show);
    r.querySelector('.trigger').setAttribute('aria-expanded',String(show));
    r.querySelector('.fold').inert=!show;
  }
  display();
  // Only scroll if the newly opened controls would fall outside the viewport.
  if(open)requestAnimationFrame(()=>{
    if(row!==open)return;
    const bottom=row.querySelector('h2').getBoundingClientRect().bottom+row.querySelector('.content').offsetHeight-rows.slice(0,rows.indexOf(row)).reduce((sum,r)=>sum+r.querySelector('.fold').offsetHeight,0);
    if(bottom>innerHeight-12){
      const offset=Math.min(bottom-innerHeight+18,row.getBoundingClientRect().top-10);
      if(offset>0)window.scrollBy({top:offset,behavior:reduced.matches?'instant':'smooth'});
    }
  });
}
for(const r of rows){
  const heading=r.querySelector('h2'),b=document.createElement('button'),title=r.id==='coffee'?heading.firstElementChild:document.createElement('span');
  if(r.id!=='coffee')title.textContent=heading.textContent;
  b.className='trigger';b.setAttribute('aria-expanded','false');
  const glyph=sprite(r.id,()=>paused);
  if(glyph)b.append(glyph);
  b.append(title,$('#plus').content.cloneNode(true));
  heading.replaceChildren(b);
  const panel=r.querySelector('.fold');
  panel.inert=true;panel.id=r.id+'-panel';b.setAttribute('aria-controls',panel.id);
  b.addEventListener('click',()=>toggle(r));
  r.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&!keyboard())preview(r)});
  r.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')preview(null)});
  b.addEventListener('focus',()=>{if(keyboard())preview(r)});
  b.addEventListener('blur',()=>{if(keyboard())preview(null)});
}
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&open&&!$('dialog').open){
    const origin=open.querySelector('.trigger');
    if(open.contains(document.activeElement))origin.focus({preventScroll:true});
    toggle(open);
  }
});
document.documentElement.classList.add('enhanced');
function measure(){
  const height=$('header').offsetHeight+parseFloat(getComputedStyle($('header')).marginBottom)+$('footer').offsetHeight+7+
    rows.reduce((v,r)=>v+r.querySelector('h2').offsetHeight,0);
  $('.page').style.setProperty('--rest',height+'px');
}
const observer=new ResizeObserver(measure);
for(const el of document.querySelectorAll('header,article h2,footer'))observer.observe(el);
measure();
let lights;
try{
  field=harbor($('#field'),document.documentElement.hasAttribute('data-poster'));
  if(field)lights=mountAmbient($('.ambient-light'),reduced);
}catch{field?.pause(true);field=null}
document.documentElement.classList.toggle('no-art',!field);
function updateMotion(){
  const b=$('#motion');
  b.classList.toggle('off',paused);b.title=paused?'Play motion':'Pause motion';b.setAttribute('aria-label',b.title);
  document.documentElement.toggleAttribute("data-paused",paused);
  field?.pause(paused);lights?.setPaused(paused);
}
$('#motion').onclick=()=>{
  paused=!paused;updateMotion();
  try{sessionStorage.setItem('sami-still',paused?'1':'0')}catch{}
};
reduced.addEventListener('change',()=>{if(reduced.matches){paused=true;updateMotion()}});
updateMotion();


function query(phrase){
  const since=new Date();since.setUTCDate(since.getUTCDate()-6);
  const url=new URL('https://x.com/search');
  url.searchParams.set('q',phrase+' since:'+since.toISOString().slice(0,10)+' -filter:replies');
  url.searchParams.set('src','typed_query');url.searchParams.set('f','live');
  return url.href;
}
const library=Object.values(searches).flat();
for(const [id,title] of [['rocket','Founders'],['layout','Designers'],['browser','Web devs']]){
  const item=library.find(a=>a[3]===id);
  const link=document.createElement('a');link.textContent=title;link.href=query(item[2]);
  link.setAttribute('aria-label','Find '+item[0]+' on X');link.append($('#arrow').content.cloneNode(true));$('#presets').append(link);
}
$('#search .quiet').firstChild.nodeValue='Browse all '+library.length+' searches ';
$('#threads').href=query('("what are you building" OR "show me what you are building")');
// Keep the full set of links in the tab sequence in touch WebKit.
for(const anchor of document.querySelectorAll('a[href]'))anchor.tabIndex=0;
const form=$('form'),status=$('#status'),email=$('#email');
function feedback(text,invalid=false){
  status.textContent=text;
  status.toggleAttribute('data-error',!!text);
  if(invalid)email.setAttribute('aria-invalid','true');
  else email.removeAttribute('aria-invalid');
}
form.addEventListener('submit',async e=>{
  e.preventDefault();
  const b=form.querySelector('button');if(b.disabled)return;
  const address=email.value.trim();
  if(!address||!email.validity.valid||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)){
    feedback(address?'Check the address, including the part after @.':'Enter your email address.',true);
    return;
  }
  if(!['https://samistudio.nl','https://www.samistudio.nl'].includes(location.origin)){
    feedback('');status.textContent='Local preview only. Nothing was sent or saved.';return;
  }
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),10000);
  feedback('');b.disabled=true;email.readOnly=true;
  const newsletter=form.elements.newsletter;
  newsletter.disabled=true;status.textContent='Saving…';
  try{
    const response=await fetch('/api/growth-signup',{method:'POST',signal:controller.signal,headers:{'content-type':'application/json'},body:JSON.stringify({email:address,newsletter:newsletter.checked})});
    if(response.status===400){feedback('Check your email address and try again.',true);return}
    if(response.status===429){feedback('Too many requests. Please wait a minute and try again.');return}
    if(!response.ok||!(await response.json()).ok)throw Error();
    status.textContent='You’re on the list. I’ll email you when it’s ready.';form.reset();
  }catch{feedback('Couldn’t save your request. Please try again.')}
  finally{clearTimeout(timeout);b.disabled=false;email.readOnly=false;newsletter.disabled=false}
});
form.oninput=()=>feedback('');
const slider=$('.tip-range'),row=$('#coffee'),checkout=$('#checkout');
const amounts=[5,10,25,100],names=['coffee','lunch','dinner','Claude subscription'];
const stops=[...row.querySelectorAll('.tip-step')],titles=[...row.querySelectorAll('.tip-title span')];
function select(){
  const index=slider.valueAsNumber,amount=amounts[index];
  row.style.setProperty('--tip-position',index);
  slider.setAttribute('aria-valuetext','€'+amount+', '+names[index]);
  const url=new URL(checkout.href);
  url.searchParams.set('prefilled_amount',amount*100);
  checkout.href=url.href;
  checkout.querySelector('span').textContent='Tip €'+amount;
  stops.forEach((s,i)=>s.toggleAttribute('data-current',i===index));
  titles.forEach((s,i)=>{
    s.setAttribute('aria-hidden',String(i!==index));s.toggleAttribute('data-before',i<index);
  });
  if(index!==selected){
    row.querySelector('.glyph')?.morph(index);
  }
  selected=index;scene();
}
slider.addEventListener('input',select);window.addEventListener('pageshow',select);select();
const modal=$('dialog');
const share=$('#share'),manual=$('#manual'),modalCopy=modal.querySelector('.copy');
let returnTo=share;
function showShare(origin,fallback=false){
  manual.hidden=!fallback;modalCopy.hidden=fallback;
  if(!modal.open){returnTo=origin;modal.showModal()}
  else if(fallback)$('#share-title').focus({preventScroll:true});
  $('#share-status').textContent=fallback?'Select the link to copy it.':'';
}
share.onclick=()=>showShare(share);
$('.close').onclick=()=>modal.close();
modal.addEventListener('click',e=>{
  if(e.target!==modal)return;
  const r=modal.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close();
});
modal.addEventListener('close',()=>returnTo.focus({preventScroll:true}));
for(const b of document.querySelectorAll('.copy')){
  const label=b.querySelector('span'),initial=label.textContent;
  const message=b===modalCopy?$('#share-status'):$('#notice');
  let reset;
  function restore(){
    b.removeAttribute('data-copied');
    label.textContent=initial;message.textContent='';
  }
  b.onclick=async()=>{
    clearTimeout(reset);restore();
    try{
      await navigator.clipboard.writeText('https://samistudio.nl/links/');
      label.textContent='Copied';b.setAttribute('data-copied','');message.textContent='Link copied';
      reset=setTimeout(restore,1700);
    }catch{showShare(b,true)}
  };
  if(b===modalCopy)modal.addEventListener('close',()=>{clearTimeout(reset);restore()});
}
