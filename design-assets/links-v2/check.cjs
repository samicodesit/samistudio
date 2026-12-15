const out=process.env.QA_DIR||require('fs').mkdtempSync(require('path').join(require('os').tmpdir(),'sami-links-')); console.log(out);
const {chromium,webkit}=require('playwright-core');
const assert=require('node:assert/strict');
const html=require('node:fs').readFileSync(process.argv[2]||require('node:path').resolve(__dirname,'../../links/index.html'));
const url='https://studio.invalid/links/';
const photos=new Map(['x-analytics.jpg','x-audience.jpg'].map(name=>[url+name,require('node:path').resolve(__dirname,'../../links',name)]));
async function load(p){
 await p.route('**/*',r=>{
   const src=r.request().url();
   if(src===url)return r.fulfill({contentType:'text/html',body:html});
   if(photos.has(src))return r.fulfill({path:photos.get(src)});
   return r.abort();
 });
 await p.goto(url);
}
async function test(browser,width,height,id,reduce){
 const touch=width<860;
 const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:reduce?'reduce':'no-preference',deviceScaleFactor:touch?2:1});
 p.setDefaultTimeout(4000);
 const errors=[];
 p.on('pageerror',e=>errors.push(String(e)));p.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
 p.on('request',req=>{if(req.url().startsWith('https:')&&req.url()!==url&&!photos.has(req.url()))errors.push(req.url())});
 const hit=async l=>touch?l.tap():l.click();
 const active=()=>p.evaluate(()=>[document.activeElement.id,document.activeElement.tagName,document.activeElement.className,getComputedStyle(document.activeElement).outlineStyle]);
 try{
 await load(p);await p.waitForSelector('.art.ready');await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(300);
 assert.equal(await p.evaluate(()=>document.fonts.check('625 80px Inter')&&document.fonts.size>0),true);
 assert.equal(await p.evaluate(()=>innerWidth),width);
 assert.equal(await p.locator('#motion').getAttribute('aria-label'),reduce?'Play motion':'Pause motion');
 await p.screenshot({path:out+'/test-'+id+'.png',fullPage:true});
 const size=()=>p.evaluate(()=>[document.documentElement.scrollWidth,innerWidth,document.documentElement.scrollHeight,scrollY]);
 console.log(id,await size(),await p.evaluate(()=>!!document.querySelector('#field').getContext('2d')));
 const names=['search','growth','build','collabs','stream','coffee'];
 for(const key of names){
   const b=p.locator('#'+key+' .trigger');await hit(b);await p.waitForTimeout(reduce?90:550);
   assert.equal(await b.getAttribute('aria-expanded'),'true');
   assert.equal(await p.locator('article.active').count(),1);
   const [sw,w]=await size(); assert(sw<=w,key+' overflow '+sw);
   assert.notEqual((await active())[1],'INPUT');
   if((await active())[3]!=='none')errors.push(key+' pointer outline '+JSON.stringify(await active()));
   if(key==='stream'){
     assert.equal(await b.innerText(),'Watch me on Kick');
     assert.equal(await p.locator('#stream a').getAttribute('href'),'https://kick.com/thexsami');
   }
   if(key==='search')assert.equal(await p.locator('#presets a[href^="https://x.com/search"]').count(),3);
   if(key==='growth'){
     await p.locator('#email').fill('qa@example.com');await hit(p.locator('form button'));
     assert.match(await p.locator('#status').textContent(),/Nothing was sent/);
   }
   if(key==='build')assert.equal(await p.locator('.work img').evaluateAll(imgs=>imgs.every(x=>x.complete&&x.naturalWidth>0)),true);
   if(key==='collabs'){
     const viewer=p.locator('#reports');
     for(const link of await p.locator('.reports a').all()){
       await hit(link);
       assert.equal((await active())[0],'report-title');
       await hit(viewer.getByRole('button',{name:'Audience'}));
       await viewer.locator('img').evaluate(i=>i.decode());
       assert.equal((await active())[3],'none');
       await hit(viewer.getByLabel('Close screenshots'));
       assert.equal((await active())[3],'none');
       assert.equal((await size())[3],0);
     }
   }
   if(key==='coffee'){
     const slider=p.getByRole('slider',{name:'Tip amount'});
     const values=[5,10,25,100],tips=['coffee','lunch','dinner','Claude subscription'];
     const state=async i=>{
        const title=await slider.getAttribute('aria-valuetext');
        assert.equal(title,'€'+values[i]+', '+tips[i]);
        assert.equal(await p.locator('#checkout span').textContent(),'Tip €'+values[i]);
        assert.equal(new URL(await p.locator('#checkout').getAttribute('href')).searchParams.get('prefilled_amount'),String(values[i]*100));
        assert.equal(await p.locator('.tip-title span[aria-hidden=false]').textContent(),['a coffee','lunch','dinner','a Claude subscription'][i]);
        assert.equal(await p.locator('.tip-step[data-current]').textContent(),'€'+values[i]);
     };
     await slider.scrollIntoViewIfNeeded();
     await state(0);
     const bounds=await slider.boundingBox();
     for(const i of [1,2,3,2,1,3,0]){
       const position={x:bounds.width*(i+.5)/4,y:bounds.height/2};
       if(touch)await slider.tap({position});else await slider.click({position});
       await state(i);
       assert.equal(await p.locator('.tip-selector').evaluate(s=>getComputedStyle(s).outlineStyle),'none');
     }
     await slider.press('Home');
     for(let i=1;i<=3;i++){await slider.press('ArrowRight');await state(i)}
     assert.equal(await p.locator('.tip-selector').evaluate(s=>getComputedStyle(s).outlineStyle),'solid');
     await slider.press('Home');await state(0);
     const y=bounds.y+bounds.height/2;
     await p.mouse.move(bounds.x+bounds.width/8,y);await p.mouse.down();
     for(const i of [1,2,3,1,0]){
        await p.mouse.move(bounds.x+bounds.width*(i+.5)/4,y,{steps:4});
        await state(i);
     }
     await p.mouse.up();
     if(touch&&id.startsWith('chrome')){
        const session=await p.context().newCDPSession(p);
        for(const [index,i] of [0,1,2,3,2,0].entries()){
           await session.send('Input.dispatchTouchEvent',{type:index?'touchMove':'touchStart',touchPoints:[{x:bounds.x+bounds.width*(i+.5)/4,y}]});
           await p.waitForTimeout(70);await state(i);
        }
        await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
     }
     await p.waitForTimeout(500);
     await state(0);
     assert.equal(await p.locator('.tip-title').evaluate(s=>s.scrollWidth<=s.clientWidth+1),true);
     assert.equal(await p.locator('.tip-label').evaluate(s=>s.scrollWidth<=s.clientWidth+1),true);
   }
   await hit(b);await p.waitForTimeout(reduce?35:395);assert.equal(await p.locator('article.active').count(),0);
 }
 await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async url=>window.copied=url},configurable:true}));
 const copy=p.locator('footer .copy');
 await hit(copy);
 assert.equal(await p.evaluate(()=>window.copied),'https://samistudio.nl/links/');
 assert(await copy.locator('.lucide-check').isVisible());
 await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:undefined}));
 await hit(copy);
 assert(await p.locator('#manual').isVisible());assert.equal((await active())[0],'share-title');
 await hit(p.locator('dialog .close'));await p.waitForTimeout(90);
 assert(await copy.evaluate(el=>document.activeElement===el));assert.equal((await active())[3],'none');
 const qr=p.locator('#share');for(let i=0;i<2;i++){
   await hit(qr);await p.waitForTimeout(90);assert(await p.locator('#manual').isHidden());console.log(id,'open',await active());
   assert.equal((await active())[0],'share-title');
   await p.screenshot({path:out+'/qr-'+id+'.png'});
   await hit(p.locator('dialog .close'));await p.waitForTimeout(70);
   assert.equal((await active())[0],'share');assert.equal((await active())[3],'none');
 }
 await p.keyboard.press('Enter');await p.waitForTimeout(80);assert.equal((await active())[0],'share-title');
 await p.keyboard.press('Tab');console.log(id,'keyboard',await active());
 await p.keyboard.press('Tab');await p.keyboard.press('Tab');
 assert(await p.evaluate(()=>document.querySelector('dialog').contains(document.activeElement)||document.activeElement===document.body));
 await p.keyboard.press('Escape');await p.waitForTimeout(70);
 assert.equal((await active())[0],'share');
 await hit(p.locator('#motion'));assert.equal(await p.locator('#motion').getAttribute('aria-label'),reduce?'Pause motion':'Play motion');
 await p.locator('#search .trigger').focus();await p.keyboard.press('Enter');await p.waitForTimeout(450);await p.keyboard.press('Tab');
 assert((await active())[1]==='A');await p.keyboard.press('Escape');assert.equal((await active())[2],'trigger');
 assert.deepEqual(errors,[]);console.log('PASS',id);
 }catch(e){console.log('FAIL',id,e.message,errors,await active());await p.screenshot({path:out+'/fail-'+id+'.png',fullPage:true});process.exitCode=1}
 finally{await p.close()}
}
(async()=>{for(const [kind,browser,views] of [['chrome',chromium,[[320,568,true],[1440,900,false],[390,844,false]]],['webkit',webkit,[[390,844,false],[375,667,true]]]]){
 let b=await browser.launch(kind==='chrome'?{channel:'chrome'}:{});
 try{await Promise.all(views.map(([w,h,r])=>test(b,w,h,kind+w,r)))}finally{await b.close()}
}})()
