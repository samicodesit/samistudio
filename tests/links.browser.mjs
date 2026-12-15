import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { createSignupHandler } from '../api/growth-signup.mjs';

const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const html=await readFile(new URL('../dist/links/index.html',import.meta.url));
assert.deepEqual(html,await readFile(new URL('../links/index.html',import.meta.url)));
const origin='https://samistudio.nl',url=origin+'/links/';
const browser=await chromium.launch({channel:'chrome'});
const requests=[],errors=[];
let reply=200;
const signup=createSignupHandler({key:'fixture',segment:'guide',topic:'newsletter',
  fetch:async(_,init)=>new Response(null,{status:init.method==='GET'?404:200})});

async function page(width,height,options={}){
  const touch=width<=860;
  const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce',...options});
  p.setDefaultTimeout(4000);
  p.on('pageerror',e=>errors.push(String(e)));
  // Intercept the entire origin, including every provider and checkout request.
  await p.route('**/*',async r=>{
    const req=r.request();
    if(req.url()===url&&req.method()==='GET')return r.fulfill({contentType:'text/html',body:html});
    if(req.url()===origin+'/api/growth-signup'&&req.method()==='POST'){
      requests.push(req.postDataJSON());
      if(reply!==200)return r.fulfill({status:reply});
      const result=await signup(new Request(req.url(),{method:'POST',headers:req.headers(),body:req.postData()}));
      return r.fulfill({status:result.status,contentType:'application/json',body:await result.text()});
    }
    errors.push(req.url());return r.abort();
  });
  return p;
}
const load=async p=>{await p.goto(url);await p.evaluate(()=>document.fonts.ready)};
try{
  for(const [w,h] of [[320,568],[375,667],[380,720],[381,720],[390,844],[400,844],[430,932],[568,320],[844,390],[860,850],[861,850],[1024,768],[1440,900],[1920,1080]]){
    const p=await page(w,h); await load(p);
    assert.deepEqual(await p.evaluate(()=>[innerWidth,innerHeight]),[w,h]);
    const triggers=p.locator('button.trigger');assert.equal(await triggers.count(),6);
    const geometry=()=>p.evaluate(()=>[scrollY,document.documentElement.scrollHeight,document.querySelector('footer').getBoundingClientRect().top]);
    const baseline=await geometry();
    const start=await p.locator('h1').evaluate(el=>el.offsetTop);
    const glyphs=await p.locator('.glyph').evaluateAll(nodes=>nodes.map(c=>c.toDataURL()));
    assert.equal(new Set(glyphs).size,6);
    assert(glyphs.every(data=>data.length>500));
    for(let i=0;i<6;i++){
      const b=triggers.nth(i);
      if(w<=860)await b.tap();else await b.click();
      assert.equal(await b.getAttribute('aria-expanded'),'true');
      assert.equal(await p.locator('article.active').count(),1);
      assert.equal(await p.locator('h1').evaluate(el=>el.offsetTop),start);
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      assert(await p.locator('.active .fold').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'drawer overflow at '+w+' row '+i);
      const position=await geometry();
      assert(position.every((n,i)=>Math.abs(n-baseline[i])<1),'layout moved at '+w+' row '+i+': '+baseline+' -> '+position);
      assert(await p.locator('.active .fold').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight+1),'clipped at '+w+' row '+i);
      assert(!await p.evaluate(()=>document.activeElement.tagName==='INPUT'));
    }
    const slider=p.getByRole('slider');
    const icons=new Set();
    for(const [i,n] of [5,10,25,100].entries()){
      if(i)await slider.press('ArrowRight');
      const dest=new URL(await p.locator('#checkout').getAttribute('href'));
      assert.equal(dest.origin,'https://buy.stripe.com');
      assert.equal(dest.searchParams.get('prefilled_amount'),String(n*100));
      assert.equal((await p.locator('#checkout span').textContent()).trim(),'Tip €'+n);
      assert(await p.getByRole('button',{name:'Buy me '+['a coffee','lunch','dinner','a Claude subscription'][i]}).isVisible());
      assert(await p.locator('.tip-title').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
      icons.add(await p.locator('#coffee .glyph').evaluate(el=>el.toDataURL()));
    }
    assert.equal(icons.size,4);
    await p.keyboard.press('Escape');
    assert.equal(await p.locator('article.active').count(),0);
    await p.close();console.log('PASS',w,h);
  }
  for(const [w,h] of [[320,568],[390,844],[1280,800]]){
    const view=await page(w,h);
    await view.goto(url+'#collabs');
    await view.evaluate(()=>document.fonts.ready);
    const panel=view.locator('#collabs');
    assert.equal(await panel.locator('.trigger').getAttribute('aria-expanded'),'true');
    assert.equal(await view.evaluate(()=>scrollY),0);
    assert.match(await panel.locator('.demo-link').getAttribute('href'),/^https:\/\/x\.com\/TheXSami\/status\/\d+$/);
    assert.match(await panel.locator('.quiet').getAttribute('href'),/^mailto:hello@samistudio\.nl/);
    await view.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>window.copied=text}}));
    await view.locator('footer .copy').click();
    assert.equal(await view.evaluate(()=>window.copied),url+'#collabs');
    await panel.locator('.trigger').focus();
    await view.keyboard.press('Tab');
    assert(await panel.locator('.demo-link:focus-visible').count());
    await view.keyboard.press('Escape');
    assert(await panel.locator('.trigger:focus-visible').count());
    assert.equal(await view.locator('article.active').count(),0);
    await view.close();
  }
  const p=await page(390,844);await load(p);
  await p.locator('#growth .trigger').tap();
  const email=p.locator('#email'),send=p.locator('form button'),status=p.locator('#status');
  await email.fill('a@b');await send.tap();
  assert.equal(await email.getAttribute('aria-invalid'),'true');
  assert.match(await status.textContent(),/address/);assert.equal(requests.length,0);
  await email.fill('example@example.com');
  for(const [code,expected] of [[400,/address/],[429,/wait/],[503,/try again/],[200,/on the list/]]){
    reply=code;await send.tap();await p.waitForFunction(()=>!document.querySelector('form button').disabled);
    assert.match(await status.textContent(),expected);
    assert.equal(await email.inputValue(),code===200?'':'example@example.com');
  }
  await email.fill('new@example.com');await p.locator('.opt input').check();await send.tap();
  await p.waitForFunction(()=>!document.querySelector('form button').disabled);
  assert.deepEqual(requests.map(r=>r.newsletter),[false,false,false,false,true]);
  assert.match(await status.textContent(),/on the list/);
  await p.close();
  for(const js of [true,false]){
    const f=await page(375,667,{javaScriptEnabled:js});
    if(js)await f.addInitScript(()=>HTMLCanvasElement.prototype.getContext=()=>null);
    await load(f);
    for(const [k,selector] of [['search','.quiet'],['build','a[href^="mailto:"]'],['stream','.primary'],['coffee','#checkout']]){
      if(js)await f.locator('#'+k+' .trigger').tap();
      assert(await f.locator('#'+k+' '+selector).isVisible(),k+' fallback');
    }
    await f.close();
  }
  assert.deepEqual(errors,[]);
  console.log('PASS mocked signup, consent, retry, no-canvas and no-script links');
}finally{await browser.close()}
